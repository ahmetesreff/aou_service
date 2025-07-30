import { Injectable, BadRequestException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, In, Raw } from 'typeorm';
import { Content } from '../entities/content.entity';
import { Page } from '../entities/page.entity';
import { CreateContentDto } from './dto/create-content.dto';
import { UpdateContentDto } from './dto/update-content.dto';
import { JwtUser } from '../types/jwt-user';
import { UserRole } from '../common/enums/user-role.enum';

@Injectable()
export class ContentsService {
  constructor(
    @InjectRepository(Content)
    private contentRepo: Repository<Content>,
    @InjectRepository(Page)
    private pageRepo: Repository<Page>,
    private dataSource: DataSource,
  ) {}

  private checkSitePermission(user: JwtUser, siteId: number, action: string): void {
    if (user.role !== UserRole.SUPER_ADMIN && user.siteId !== siteId) {
      throw new ForbiddenException(`Yalnızca kendi sitenizin içeriklerini ${action}ebilirsiniz`);
    }
  }

  async create(dto: CreateContentDto, user: JwtUser): Promise<Content> {
    const { pageSiteId, title, content, pageId, order = 0, isActive = true, display = true } = dto;

    // content.type kontrolü
    if (!content?.type) {
      throw new BadRequestException('İçerik türü belirtilmeli');
    }

    this.checkSitePermission(user, pageSiteId, 'yönet');

    return await this.dataSource.transaction(async (manager) => {
      let page: Page | null = null;
      if (pageId) {
        page = await manager.findOne(Page, { where: { id: pageId } });
        if (!page) throw new NotFoundException('Sayfa bulunamadı');
        if (page.siteId !== pageSiteId) {
          throw new BadRequestException('Sayfanın site ID’si ile gönderilen pageSiteId eşleşmiyor');
        }
        this.checkSitePermission(user, page.siteId, 'içerik ekleme');
      }

      const exists = await manager.findOne(Content, {
        where: {
          siteId: pageSiteId,
          title,
          content: Raw(alias => `${alias} ->> 'type' = :type`, { type: content.type }),
        },
      });
      if (exists) throw new BadRequestException('Bu başlıkta ve türde bir içerik zaten mevcut');

      const newContent = manager.create(Content, {
        siteId: pageSiteId,
        title,
        content,
        pageId,
        order,
        isActive,
        display,
      });
      const savedContent = await manager.save(Content, newContent);

      if (page && pageId) {
        const sectionExists = page.sections?.some((section) => section.contentId === savedContent.id);
        if (sectionExists) {
          throw new BadRequestException('Bu section zaten sayfaya eklenmiş');
        }
        page.sections = [...(page.sections || []), { contentId: savedContent.id, order }];
        await manager.save(Page, page);
      }

      return savedContent;
    });
  }

  async update(id: number, dto: UpdateContentDto, user: JwtUser): Promise<Content> {
    const content = await this.contentRepo.findOne({ where: { id } });
    if (!content) throw new NotFoundException('İçerik bulunamadı');
    this.checkSitePermission(user, content.siteId, 'yönet');

    if (dto.pageId) {
      const page = await this.pageRepo.findOne({ where: { id: dto.pageId, siteId: content.siteId } });
      if (!page) throw new NotFoundException('Sayfa bulunamadı');
    }

    // content.type kontrolü (sadece content gönderilirse)
    if (dto.content && !dto.content?.type) {
      throw new BadRequestException('İçerik türü belirtilmeli');
    }

    Object.assign(content, {
      title: dto.title !== undefined ? dto.title : content.title,
      content: dto.content !== undefined ? dto.content : content.content,
      pageId: dto.pageId !== undefined ? dto.pageId : content.pageId,
      order: dto.order !== undefined ? dto.order : content.order,
      isActive: dto.isActive !== undefined ? dto.isActive : content.isActive,
      display: dto.display !== undefined ? dto.display : content.display,
    });
    const updatedContent = await this.contentRepo.save(content);

    if (dto.pageId && dto.order !== undefined) {
      const page = await this.pageRepo.findOne({ where: { id: dto.pageId } });
      if (page) {
        page.sections = page.sections.map((section) =>
          section.contentId === id ? { ...section, order: dto.order !== undefined ? dto.order : section.order } : section,
        );
        await this.pageRepo.save(page);
      }
    }

    return updatedContent;
  }

  async findAll(
    user: JwtUser,
    page: number = 1,
    limit: number = 10,
    filters: { type?: string; siteId?: number; pageId?: number; isActive?: boolean; display?: boolean } = {},
  ): Promise<Content[]> {
    if (user.role !== UserRole.SUPER_ADMIN && filters.siteId && user.siteId !== filters.siteId) {
      throw new ForbiddenException('Yalnızca kendi sitenizin içeriklerini görüntüleyebilirsiniz');
    }
    const where: any = {};
    if (filters.type) {
      where.content = Raw(alias => `${alias} ->> 'type' = :type`, { type: filters.type });
    }
    if (filters.siteId) {
      where.siteId = filters.siteId;
    }
    if (filters.pageId) {
      where.pageId = filters.pageId;
    } else if (user.role === UserRole.SITE_ADMIN) {
      where.siteId = user.siteId;
    }
    if (filters.isActive !== undefined) {
      where.isActive = filters.isActive;
    }
    // Varsayılan olarak display: true (yönetim panelinde gizlenmiş içerikler filtrelensin)
    where.display = filters.display !== undefined ? filters.display : true;
    return this.contentRepo.find({
      where,
      relations: ['page'],
      skip: (page - 1) * limit,
      take: limit,
      order: { order: 'ASC' },
    });
  }

  async findOne(id: number, user: JwtUser): Promise<Content> {
    const content = await this.contentRepo.findOne({ where: { id }, relations: ['page'] });
    if (!content) throw new NotFoundException('İçerik bulunamadı');
    this.checkSitePermission(user, content.siteId, 'görüntü');
    return content;
  }

  async delete(id: number, user: JwtUser): Promise<void> {
    const content = await this.contentRepo.findOne({ where: { id } });
    if (!content) throw new NotFoundException('İçerik bulunamadı');
    this.checkSitePermission(user, content.siteId, 'yönet');

    const pages = await this.pageRepo.find();
    for (const page of pages) {
      if (page.sections?.some((section) => section.contentId === id)) {
        page.sections = page.sections.filter((section) => section.contentId !== id);
        await this.pageRepo.save(page);
      }
    }
    await this.contentRepo.delete(id);
  }

  async getSiteContents(siteId: number, user: JwtUser): Promise<{ navbar: any; footer: any; sections: Content[]; pages: Page[] }> {
    this.checkSitePermission(user, siteId, 'görüntü');
    const contents = await this.contentRepo.find({ where: { siteId, isActive: true }, take: 50 });
    const pages = await this.pageRepo.find({ where: { siteId }, take: 50 });
    return {
      navbar: contents.find((c) => c.content.type === 'navbar')?.content ?? {},
      footer: contents.find((c) => c.content.type === 'footer')?.content ?? {},
      sections: contents.filter((c) => c.content.type !== 'navbar' && c.content.type !== 'footer'),
      pages,
    };
  }

  async getPageSections(pageId: number, user: JwtUser): Promise<Content[]> {
    const page = await this.pageRepo.findOne({ where: { id: pageId } });
    if (!page) throw new NotFoundException('Sayfa bulunamadı');
    this.checkSitePermission(user, page.siteId, 'görüntü');
    const contentIds = page.sections?.map((s) => s.contentId) || [];
    if (!contentIds.length) return [];
    const contents = await this.contentRepo.find({ where: { id: In(contentIds), isActive: true } });
    return page.sections
      .sort((a, b) => a.order - b.order)
      .map((s) => contents.find((c) => c.id === s.contentId))
      .filter((c) => c !== undefined) as Content[];
  }

  async updateSectionOrder(pageId: number, sections: { contentId: number; order: number }[], user: JwtUser): Promise<Page> {
    const page = await this.pageRepo.findOne({ where: { id: pageId } });
    if (!page) throw new NotFoundException('Sayfa bulunamadı');
    this.checkSitePermission(user, page.siteId, 'yönet');
    const contentIds = sections.map((s) => s.contentId);
    const contents = await this.contentRepo.find({ where: { id: In(contentIds) } });
    if (contents.length !== sections.length) {
      throw new BadRequestException('Geçersiz contentId bulundu');
    }
    page.sections = sections;
    return this.pageRepo.save(page);
  }
}