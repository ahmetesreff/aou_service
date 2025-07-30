import { Injectable, ForbiddenException, NotFoundException, BadRequestException, InternalServerErrorException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull, In, Not } from 'typeorm';
import { Page } from '../entities/page.entity';
import { FilesService } from '../files/files.service';
import { CreatePageDto } from './dto/create-page.dto';
import { UpdatePageDto } from './dto/update-page.dto';
import { EnhancedPage } from '../types/enhanced-page';
import { Site } from '../entities/site.entity';
import { File } from '../entities/file.entity';

interface PageHierarchy {
  parents?: Record<number, HierarchyItem>;
  childs?: Record<number, HierarchyChildItem> | HierarchyChildItem[];
  pagination?: { 
    currentPage: number;
    totalPages: number;
    totalChilds: number;
    perPage: number;
  };
}

interface HierarchyItem {
  id: number;
  slug: string;
  slugEN?: string;
  title: string;
  titleEN?: string;
  parent: number | null;
}

interface HierarchyChildItem {
  id: number;
  slug: string;
  slugTR: string;
  slugEN?: string;
  title: string;
  titleEN?: string;
  title2: string;
  title2EN?: string;
  content: string;
  contentEN?: string;
  img: number | string | null | undefined;
  extraImg: string | null;
  parent: number | null;
}

@Injectable()
export class PagesService {
  constructor(
    @InjectRepository(Page)
    private pageRepository: Repository<Page>,
    @InjectRepository(Site)
    private siteRepository: Repository<Site>,
    private filesService: FilesService,
  ) {}

  private async validateAccess(user: any, siteId: number): Promise<void> {
    if (user.role === 'super_admin') return;
    if (!user.siteId || user.siteId === 0) {
      throw new ForbiddenException('Geçersiz site ID');
    }
    if (user.siteId !== siteId) {
      throw new ForbiddenException('Bu siteye erişim yetkiniz yok');
    }
  }

  private isValidSlug(slug: string): boolean {
    return /^[a-z0-9-]+$/.test(slug);
  }

  private normalizeTurkishChars(text: string): string {
    const turkishMap: { [key: string]: string } = {
      'ı': 'i',
      'ö': 'o',
      'ğ': 'g',
      'ü': 'u',
      'ş': 's',
      'ç': 'c',
      'İ': 'I',
      'Ö': 'O',
      'Ğ': 'G',
      'Ü': 'U',
      'Ş': 'S',
      'Ç': 'C',
    };
    return text.replace(/[ıöğüşçİÖĞÜŞÇ]/g, (char) => turkishMap[char] || char);
  }

  private generateSlug(title: string): string {
    const slug = this.normalizeTurkishChars(title)
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim();
    if (!this.isValidSlug(slug)) {
      throw new BadRequestException('Geçersiz slug formatı');
    }
    return slug;
  }

  private stripHtmlTags(text: string): string {  
    return text ? text.replace(/<[^>]*>/g, '').trim() : '';  
  }  

  // Hiyerarşik olarak alt sayfaları oluşturur. Her sayfanın alt sayfaları, parent'ının 'children' nesnesine eklenir.
  private buildChildHierarchy(
    parentPage: Page,
    allPages: Page[],
    fileMap: Map<number, File>,
    childsData: any,
    enChildsData: any,  // Değişiklik: EN childs için paralel nesne (önceki translations yerine)
    visited: Set<number> = new Set(),
  ): void {
    // Döngüleri önlemek için kontrol
    if (visited.has(parentPage.id)) {
      return;
    }
    visited.add(parentPage.id);

    // Parent sayfanın alt sayfalarını bul
    const children = allPages.filter((page) => page.parentId === parentPage.id);

    // Her alt sayfa için
    children.forEach((child) => {
      const pageImageId = child.data.pageImageId;
      const imgUrl = pageImageId ? fileMap.get(pageImageId)?.fileUrl || '' : '';
      // childsData için hiyerarşik nesne oluştur
      childsData[child.slug] = {
        name: child.title,
        url: child.slugTR,
        img: imgUrl,
        contentSmall: this.stripHtmlTags(child.data.content || ''),
        children: {}, // Alt sayfalar için yer tut
      };


      // Paralel EN childs yapısını doldur
      enChildsData[child.slug] = {
        name: child.data.translations?.en?.title || '',
        url: child.slugEN || '',
        img: imgUrl,
        contentSmall: this.stripHtmlTags(child.data.translations?.en?.content || ''),
        children: {}, // Alt sayfalar için yer tut
      };

      // Bu alt sayfanın kendi alt sayfalarını recursive olarak işle
      this.buildChildHierarchy(child, allPages, fileMap, childsData[child.slug].children, enChildsData[child.slug].children, visited);  // Değişiklik: EN children'ı paralel geçir
    });
  }

  private resolvers = {
    homepage: this.resolveHomepage.bind(this),
    // Gelecekte ekle: 'blog': this.resolveBlog.bind(this), vb.
  };

  private async resolveCustomData(page: EnhancedPage, lang: string, user: any): Promise<EnhancedPage> {
    const resolver = this.resolvers[page.data.type];
    if (resolver) {
      await resolver(page, lang, user);
    }
    return page;
  }

  private async resolveHomepage(page: EnhancedPage, lang: string, user: any): Promise<void> {
    page.data.customData = page.data.customData ?? {};
    if (typeof page.data.customData?.newsPageId === 'number') {
      try {
        const newsPage = await this.findOne(page.data.customData.newsPageId, user);
        const filteredNewsPage = this.filterByLanguage(newsPage, lang);
        let newsArray = Object.values(filteredNewsPage.data.hierarchy?.childs ?? {}) as unknown as HierarchyChildItem[];
        newsArray = newsArray.sort((a: HierarchyChildItem, b: HierarchyChildItem) => b.id - a.id).slice(0, 6);
        page.data.customData.news = newsArray as any;

        if (lang !== 'tr' && filteredNewsPage.data.customData?.translations?.[lang]?.news) {
          let enNewsArray = Object.values(filteredNewsPage.data.customData.translations[lang].news ?? {}) as unknown as HierarchyChildItem[];
          enNewsArray = enNewsArray.sort((a: HierarchyChildItem, b: HierarchyChildItem) => b.id - a.id).slice(0, 6);
          page.data.customData.news = [...(page.data.customData.news ?? []), ...enNewsArray] as any;
        }
      } catch (err) {
        page.data.customData.news = [];
      }
    }

    if (typeof page.data.customData?.sectorsPageId === 'number') {
      try {
        const sectorsPage = await this.findOne(page.data.customData.sectorsPageId, user);
        const filteredSectorsPage = this.filterByLanguage(sectorsPage, lang);
        let alanlarArray = Object.values(filteredSectorsPage.data.hierarchy?.childs ?? {}) as unknown as HierarchyChildItem[];
        // Alanlar için slice yok, tüm childs'lar alınır ve id'ye göre sıralanır
        alanlarArray = alanlarArray.sort((a: HierarchyChildItem, b: HierarchyChildItem) => b.id - a.id);
        
        // Faaliyet objesini güncelle, yoksa oluştur
        page.data.customData.faaliyet = page.data.customData.faaliyet || {};
        page.data.customData.faaliyet.alanlar = alanlarArray as any;

        if (lang !== 'tr' && filteredSectorsPage.data.customData?.translations?.[lang]?.faaliyet?.alanlar) {
          let enAlanlarArray = Object.values(filteredSectorsPage.data.customData.translations[lang].faaliyet.alanlar ?? {}) as unknown as HierarchyChildItem[];
          enAlanlarArray = enAlanlarArray.sort((a: HierarchyChildItem, b: HierarchyChildItem) => b.id - a.id);
          page.data.customData.faaliyet.alanlar = [...(page.data.customData.faaliyet.alanlar ?? []), ...enAlanlarArray] as any;
        }
      } catch (err) {
        page.data.customData.faaliyet = page.data.customData.faaliyet || {};
        page.data.customData.faaliyet.alanlar = [];
      }
    }

    if (typeof page.data.customData?.sliderPageId === 'number') {
      try {
        const sliderPage = await this.findOne(page.data.customData.sliderPageId, user);
        let sliderArray = Object.values(sliderPage.data.hierarchy?.childs ?? {}) as unknown as HierarchyChildItem[];
        // sliderArray = sliderArray.sort((a: HierarchyChildItem, b: HierarchyChildItem) => b.id - a.id);
        page.data.customData.slider = sliderArray as any;
      } catch (err) {
        page.data.customData.slider = [];
      }
    }

  }

  async generatePagesAndChildsData(
    siteId: number,
    user: any,
  ): Promise<{
    pages: any;
    childs: any;
    translations: any;
  }> {
    const pages = await this.pageRepository.find({ where: { siteId } });

    const pagesData: any = {};
    const childsData: any = {};
    const translations: any = { en: { pages: {}, childs: {} } };

    const mainPages = pages.filter((page) => !page.parentId && page.slug !== 'config');

    mainPages.forEach((page) => {
      pagesData[page.slug] = {
        name: page.title,
        url: page.slugTR,
      };

      translations.en.pages[page.slug] = {
        name: page.data.translations?.en?.title || '',
        url: page.slugEN || '',
      };

      childsData[page.slug] = {};
      const children = pages.filter((p) => p.parentId === page.id);

      children.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

      children.forEach((child) => {
        // Adding child
        childsData[page.slug][child.slug] = {
          name: child.title,
          url: child.slugTR,
        };
      });

      translations.en.childs[page.slug] = {};
      children.forEach((child) => {
        translations.en.childs[page.slug][child.slug] = {
          name: child.data.translations?.en?.title || '',
          url: child.slugEN || '',
        };
      });
    });

    return { pages: pagesData, childs: childsData, translations };
  }

  async findAll(user: any, page: number = 1, limit: number = 50): Promise<EnhancedPage[]> {
    const skip = (page - 1) * limit;
    const where = user.role === 'super_admin' ? { parentId: IsNull() } : { siteId: user.siteId, parentId: IsNull() };

    if (user.role !== 'super_admin') await this.validateAccess(user, user.siteId);

    const pages = await this.pageRepository.find({
      where,
      skip,
      take: limit,
      order: { id: 'ASC' },
    });

    return Promise.all(pages.map((page) => this.enhancePageWithFiles(page, user)));
  }

  async findAllBySite(siteId: number, user: any): Promise<EnhancedPage[]> {
    await this.validateAccess(user, siteId);
    const pages = await this.pageRepository.find({
      where: { siteId, parentId: IsNull() },
      order: { id: 'ASC' },
    });
    return Promise.all(pages.map((page) => this.enhancePageWithFiles(page, user)));
  }

  async findOne(id: number, user: any): Promise<EnhancedPage> {
    const page = await this.pageRepository.findOne({ where: { id } });
    if (!page) throw new NotFoundException('Sayfa bulunamadı');

    await this.validateAccess(user, page.siteId);

    if (page.data.type == 'siteconfig') {
      // Runtime hesaplama ekle
      const { pages, childs, translations } = await this.generatePagesAndChildsData(page.siteId, user);
      page.data.customData = {
        ...page.data.customData,
        pages,
        childs,
        translations,
      };
    } else {
      // Runtime hierarchy hesaplama ekle
      const allPages = await this.pageRepository.find({ where: { siteId: page.siteId } });
      const hierarchy = this.buildPageHierarchy(page, allPages);
      page.data.hierarchy = hierarchy;
    }

    let enhancedPage = await this.enhancePageWithFiles(page, user);
    return enhancedPage;
  }

  async create(dto: CreatePageDto, user: any): Promise<EnhancedPage> {
    if (dto.data?.type !== 'siteconfig' && dto.data?.customData && ('pages' in dto.data.customData || 'childs' in dto.data.customData)) {
      throw new BadRequestException('Config olmayan sayfalar customData içinde pages veya childs içeremez');
    }

    const siteId = user.role === 'super_admin' && dto.siteId ? dto.siteId : user.siteId;
    if (!siteId) {
      throw new BadRequestException('Site seçimi zorunludur');
    }
    await this.validateAccess(user, siteId);

    const slug = this.generateSlug(dto.title);
    const slugTR = this.generateSlug(dto.title); // slugTR özelleştirme gerekirse DTO’ya eklenebilir

    // Benzersizlik kontrolü
    const existingPage = await this.pageRepository.findOne({ where: { siteId, slug } });
    if (existingPage) {
      throw new BadRequestException(`Slug '${slug}' zaten kullanımda`);
    }
    const existingSlugTR = await this.pageRepository.findOne({ where: { siteId, slugTR } });
    if (existingSlugTR) {
      throw new BadRequestException(`slugTR '${slugTR}' zaten kullanımda`);
    }

    // if (dto.data?.seoImageId) {
    //   const seoFiles = await this.filesService.getFilesByIds(siteId, user, [dto.data.seoImageId]);
    //   if (!seoFiles.length) throw new BadRequestException('Geçersiz SEO görsel ID’si');
    // }
    // if (dto.data?.pageImageId) {
    //   const pageFiles = await this.filesService.getFilesByIds(siteId, user, [dto.data.pageImageId]);
    //   if (!pageFiles.length) throw new BadRequestException('Geçersiz sayfa görsel ID’si');
    // }

    const page = this.pageRepository.create({
      ...dto,
      slug,
      slugTR,
      data: {
        ...dto.data,
        type: dto.data?.type ?? 'default',
        seoImageId: dto.data?.seoImageId ?? null,
        pageImageId: dto.data?.pageImageId ?? null,
        translations: dto.data?.translations ?? {},
        customData: dto.data?.customData ?? {},
        hierarchy: { parents: {}, childs: {} },
        dates: {},
      },
      siteId,
    });

    const savedPage = await this.pageRepository.save(page);

    return this.enhancePageWithFiles(savedPage, user);
  }

  async update(id: number, dto: UpdatePageDto, user: any): Promise<EnhancedPage> {
    const page = await this.pageRepository.findOne({ where: { id } });
    if (!page) {
      throw new NotFoundException('Sayfa bulunamadı');
    }

    if (page.data.type !== 'siteconfig' && dto.data?.customData && ('pages' in dto.data.customData || 'childs' in dto.data.customData)) {
      throw new BadRequestException('Config olmayan sayfalar customData içinde pages veya childs içeremez');
    }

    await this.validateAccess(user, page.siteId);

    if (dto.data?.seoImageId !== undefined && dto.data.seoImageId !== null) {
      const seoFiles = await this.filesService.getFilesByIds(page.siteId, user, [dto.data.seoImageId]);
      if (!seoFiles.length) {
        dto.data.seoImageId = null;
      }
    }
    if (dto.data?.pageImageId !== undefined && dto.data.pageImageId !== null) {
      const pageFiles = await this.filesService.getFilesByIds(page.siteId, user, [dto.data.pageImageId]);
      if (!pageFiles.length) {
        dto.data.pageImageId = null;
      }
    }

    let slugTR = page.slugTR;
    let slugEN = page.slugEN;
    if (dto.title) {
      slugTR = dto.slugTR ? (this.isValidSlug(dto.slugTR) ? dto.slugTR : this.generateSlug(dto.title)) : this.generateSlug(dto.title);
    } else if (dto.slugTR) {
      if (!this.isValidSlug(dto.slugTR)) throw new BadRequestException('Geçersiz slugTR formatı');
      slugTR = dto.slugTR;
    }

    const existingSlugTR = await this.pageRepository.findOne({ where: { siteId: page.siteId, slugTR, id: Not(id) } });
      if (existingSlugTR) {
        throw new BadRequestException(`slugTR '${slugTR}' zaten kullanımda`);
      }

      if (slugEN !== null) {  
      const existingSlugEN = await this.pageRepository.findOne({ where: { siteId: page.siteId, slugEN, id: Not(id) } });
      if (existingSlugEN) {
        throw new BadRequestException(`slugEN '${slugEN}' zaten kullanımda`);
      }
    }

    if (dto.slugEN && !this.isValidSlug(dto.slugEN)) {
      throw new BadRequestException('Geçersiz slugEN formatı');
    }

    const oldParentId = page.parentId;

    const updatedData = {
      ...page.data,
      content: dto.data?.content ?? page.data.content,
      metaTags: dto.data?.metaTags ?? page.data.metaTags,
      customData: dto.data?.customData ?? page.data.customData,
      category: dto.data?.category ?? page.data.category,
      translations: { ...page.data.translations, ...(dto.data?.translations ?? {}) },
      seoImageId: dto.data?.seoImageId !== undefined ? dto.data.seoImageId : page.data.seoImageId,
      pageImageId: dto.data?.pageImageId !== undefined ? dto.data.pageImageId : page.data.pageImageId,
      dates: dto.data?.dates,
    };

    Object.assign(page, {
      title: dto.title ?? page.title,
      slug: page.slug, // Sabit
      slugTR,
      slugEN: dto.slugEN !== undefined ? dto.slugEN : page.slugEN,
      parentId: dto.parentId !== undefined ? dto.parentId : page.parentId,
      data: updatedData,
    });

    const savedPage = await this.pageRepository.save(page);

    return this.enhancePageWithFiles(savedPage, user);
  }

  async remove(id: number, user: any): Promise<void> {
    const page = await this.pageRepository.findOne({ where: { id } });
    if (!page) throw new NotFoundException('Sayfa bulunamadı');

    await this.validateAccess(user, page.siteId);
    await this.pageRepository.remove(page);
  }

  async findChildrenByPage(pageId: number, user: any): Promise<EnhancedPage[]> {
    const parent = await this.pageRepository.findOne({ where: { id: pageId } });
    if (!parent) throw new NotFoundException('Üst sayfa bulunamadı');

    await this.validateAccess(user, parent.siteId);
    const children = await this.pageRepository.find({
      where: { parentId: pageId },
      order: { id: 'ASC' },
    });
    return Promise.all(children.map((child) => this.enhancePageWithFiles(child, user)));
  }

  async findChildrenBySlug(slug: string, siteId: number, user: any, lang: string = 'tr'): Promise<EnhancedPage[]> {
    try {

      // Find the parent page by slug and siteId
      const parent = await this.pageRepository.findOne({ where: { slug, siteId } });
      if (!parent) {
        throw new NotFoundException('Üst sayfa bulunamadı');
      }

      await this.validateAccess(user, siteId);

      // Find child pages
      const children = await this.pageRepository.find({
        where: { parentId: parent.id },
        order: { id: 'ASC' },
      });

      // Enhance pages and filter by language
      const enhancedChildren = await Promise.all(
        children.map(async (child) => {
          const enhanced = await this.enhancePageWithFiles(child, user);
          return this.filterByLanguage(enhanced, lang);
        }),
      );

      return enhancedChildren;
    } catch (error) {
      throw error;
    }
  }

  async getMultipleChildren(pageIds: number[], user: any): Promise<{ pageId: number; children: EnhancedPage[] }[]> {
    if (!pageIds.length) {
      throw new BadRequestException('Geçerli sayfa ID’leri sağlanmadı');
    }

    const parents = await this.pageRepository.find({
      where: { id: In(pageIds) },
    });
    if (parents.length !== pageIds.length) {
      throw new NotFoundException('Bazı üst sayfalar bulunamadı');
    }

    for (const parent of parents) {
      await this.validateAccess(user, parent.siteId);
    }

    const children = await this.pageRepository.find({
      where: { parentId: In(pageIds) },
      order: { id: 'ASC' },
    });

    const enhancedChildren = await Promise.all(children.map((child) => this.enhancePageWithFiles(child, user)));

    return pageIds.map((id) => ({
      pageId: id,
      children: enhancedChildren.filter((child) => child.parentId === id),
    }));
  }

  async findBySlug(slug: string, siteId: number, user: any, lang: string = 'tr', childPage: number = 1, childLimit: number = 6): Promise<EnhancedPage> {
    try {
      await this.validateAccess(user, siteId);

      const where = [{ siteId, slugTR: slug }, { siteId, slugEN: slug }, { siteId, slug }];

      const page = await this.pageRepository.findOne({ where });
      if (!page) {
        throw new NotFoundException('Sayfa bulunamadı');
      }

      if (page.data.type !== 'siteconfig') {
        // Runtime hierarchy hesaplama ekle
        const allPages = await this.pageRepository.find({ where: { siteId } });
        const hierarchy = this.buildPageHierarchy(page, allPages);
        page.data.hierarchy = hierarchy;
      } else {
        // Runtime hesaplama ekle
        const { pages, childs, translations } = await this.generatePagesAndChildsData(siteId, user);
        page.data.customData = {
          ...page.data.customData,
          pages,
          childs,
          translations,
        };
      }

      let enhancedPage = await this.enhancePageWithFiles(page, user);
      enhancedPage = this.filterByLanguage(enhancedPage, lang);
      enhancedPage = await this.resolveCustomData(enhancedPage, lang, user);
      enhancedPage = this.paginateChilds(enhancedPage, childPage, childLimit);
      return enhancedPage;
    } catch (error) {
      throw error;
    }
  }

  async findOneByType(siteId: number, type: string, user: any, lang: string = 'tr', childPage: number = 1, childLimit: number = 6): Promise<EnhancedPage> {
    const page = await this.pageRepository.findOne({ where: { siteId, data: { type } } });
    if (!page) throw new NotFoundException('Sayfa bulunamadı');

    await this.validateAccess(user, page.siteId);
    // Runtime hesaplama ekle
    const { pages, childs, translations } = await this.generatePagesAndChildsData(siteId, user);
    page.data.customData = {
      ...page.data.customData,
      pages,
      childs,
      translations,
    };
    let enhancedPage = await this.enhancePageWithFiles(page, user);
    enhancedPage = this.filterByLanguage(enhancedPage, lang);
    enhancedPage = this.paginateChilds(enhancedPage, childPage, childLimit);
    return enhancedPage;
  }

  async enhancePageWithFiles(page: Page, user: any): Promise<EnhancedPage> {
    const fileIds = new Set<number>();
    if (page.data.seoImageId) fileIds.add(page.data.seoImageId);
    if (page.data.pageImageId) fileIds.add(page.data.pageImageId);
    const slider = (page.data as any).slider as number[] | undefined;
    if (slider) slider.forEach((id) => fileIds.add(id));
    if ((page.data.customData as any).extraImageId) fileIds.add((page.data.customData as any).extraImageId);

    // Yeni eklenen: Cropped ID'leri ekle
    const custom = page.data.customData as any;
    if (custom?.croppedSeoImageId) fileIds.add(custom.croppedSeoImageId);
    if (custom?.croppedPageImageId) fileIds.add(custom.croppedPageImageId);
    if (custom?.croppedExtraImageId) fileIds.add(custom.croppedExtraImageId);

    if (page.data.hierarchy && 'childs' in page.data.hierarchy && page.data.hierarchy.childs) {
      const childsArray = Array.isArray(page.data.hierarchy.childs) 
        ? page.data.hierarchy.childs 
        : Object.values(page.data.hierarchy.childs);
      childsArray.forEach((child: HierarchyChildItem) => {
        if (typeof child.img === 'number' && child.img) {
          fileIds.add(child.img);
        }
        if (typeof child.extraImg === 'number' && child.extraImg) {
          fileIds.add(child.extraImg);
        }
      });
    }

    const logos = custom?.logos;
    if (Array.isArray(logos)) {
      logos.forEach((id) => {
        if (typeof id === 'number') fileIds.add(id);
      });
    }

    // Yeni eklenen: Cropped logoları ekle
    const croppedLogos = custom?.croppedLogos;
    if (Array.isArray(croppedLogos)) {
      croppedLogos.forEach((id) => {
        if (typeof id === 'number') fileIds.add(id);
      });
    }

    const files = await this.filesService.getFilesByIds(page.siteId, user, [...fileIds]);
    const fileMap = new Map(files.map((file) => [file.id, file]));

    // Güncellenmiş file atamaları: Cropped öncelikli
    const seoId = custom?.croppedSeoImageId ?? page.data.seoImageId;
    const seoFile = seoId ? fileMap.get(seoId) : null;

    const pageId = custom?.croppedPageImageId ?? page.data.pageImageId;
    const pageFile = pageId ? fileMap.get(pageId) : null;

    const extraId = custom?.croppedExtraImageId ?? custom?.extraImageId;
    const extraFile = extraId ? fileMap.get(extraId) : null;

    const sliderDetails = slider
      ? slider
          .map((id) => {
            const file = fileMap.get(id);
            return file ? { id, url: file.fileUrl, alt: file.fileName } : null;
          })
          .filter((item) => item !== null) as { id: number; url: string; alt: string }[]
      : [];

    let enhancedPage: EnhancedPage = {
      ...page,
      slugTR: page.slugTR || page.slug,
      slugEN: page.slugEN || undefined,
      data: {
        ...page.data,
        seoImage: seoFile ? { url: seoFile.fileUrl, alt: seoFile.fileName } : null,
        pageImage: pageFile ? { url: pageFile.fileUrl, alt: pageFile.fileName } : null,
        slider,
        sliderDetails,
        hierarchy: page.data.hierarchy || { childs: {}, parents: {}, pagination: {} },
      },
    };

    if (enhancedPage.data.hierarchy && 'childs' in enhancedPage.data.hierarchy && enhancedPage.data.hierarchy.childs) {
      const childs = enhancedPage.data.hierarchy.childs;
      const childsToIterate = Array.isArray(childs) ? childs : Object.values(childs);
      childsToIterate.forEach((item: HierarchyChildItem) => {
        if (typeof item.img === 'number' && item.img) {
          item.img = fileMap.get(item.img)?.fileUrl || '';
        } else {
          item.img = '';
        }
        if (typeof item.extraImg === 'number' && item.extraImg) {
          item.extraImg = fileMap.get(item.extraImg)?.fileUrl || '';
        } else {
          item.extraImg = '';
        }
      });
    }

    if (enhancedPage.data.customData && Array.isArray((enhancedPage.data.customData as any).logos)) {
      const custom = enhancedPage.data.customData as any;
      const logoIdsToUse = (custom.croppedLogos && Array.isArray(custom.croppedLogos) && custom.croppedLogos.length > 0)
        ? custom.croppedLogos
        : custom.logos;

      custom.logos = logoIdsToUse.map((id: any) => {
        if (typeof id === 'number') {
          return fileMap.get(id)?.fileUrl || '';
        }
        return id; // Eğer zaten string ise bırak
      });
    }

    if (enhancedPage.data.customData) {
      const custom = enhancedPage.data.customData as any;
      if (typeof custom.extraImageId === 'number' || typeof custom.croppedExtraImageId === 'number') {
        custom.extraImage = extraFile ? { url: extraFile.fileUrl, alt: extraFile.fileName } : null;
      } else if (custom.extraImageId === undefined) {
        custom.extraImage = null;
      }
    }

    return enhancedPage;
  }

  private filterByLanguage(page: EnhancedPage, lang: string): EnhancedPage {
    // Config sayfası için özel mantık
    if (page.data.type === 'siteconfig') {
      let customData = { ...page.data.customData };
      if (lang !== 'tr' && customData.translations?.[lang]) {
        customData = {
          ...customData,
          pages: customData.translations[lang].pages || {},
          childs: customData.translations[lang].childs || {},
        };
      }
      delete customData.translations;

      // Cookie ve formCheck uyarlaması - her dil için genel
      customData.cookie = customData.cookie?.[lang] || customData.cookie?.tr || { txt: '', btn: '' };
      customData.formCheck = customData.formCheck?.[lang] || customData.formCheck?.tr || '';

      const selectedLabels = customData.labels?.[lang] || customData.labels?.tr || {};
      customData.labels = {
        ...customData.labels,
        ...selectedLabels
      };
      if (customData.labels) {
        delete customData.labels.tr;
        delete customData.labels.en;
      }

      const removeTranslations = (obj: any) => {
        if (typeof obj !== 'object' || obj === null) return;
        for (const key in obj) {
          if (key === 'translations') {
            delete obj[key];
          } else {
            removeTranslations(obj[key]);
          }
        }
      };
      removeTranslations(customData.childs);
      removeTranslations(customData.pages);

      return {
        ...page,
        data: { 
          ...page.data,
          customData,
          translations: {},
        },
      };
    }

    // Türkçe için
    if (lang === 'tr' || !page.data?.translations?.[lang]) {
        const customData = { ...page.data.customData };
        if (customData.slider && Array.isArray(customData.slider)) {
            customData.slider = customData.slider.map(item => {
                const { translations, ...rest } = item;
                return rest;
            });
        }
        delete customData.translations;
        return {
            ...page,
            slug: page.slug,
            data: {
                ...page.data,
                customData,
                translations: undefined,
            },
        };
    }

    // Diğer diller için
    const translation = page.data.translations[lang];
    let customData = page.data.customData || {};
    if (customData?.translations?.[lang]) {
      const customTranslation = customData.translations[lang];
      customData = {
        ...customData,
        about: customData.about && customTranslation.about
          ? {
              ...customData.about,
              title: customTranslation.about.title || customData.about.title || '',
              description: customTranslation.about.description || customData.about.description || '',
              sektor: customTranslation.about.sektor && customData.about.sektor
                ? { ...customData.about.sektor, name: customTranslation.about.sektor.name }
                : customData.about.sektor,
              person: customTranslation.about.person && customData.about.person
                ? { ...customData.about.person, name: customTranslation.about.person.name }
                : customData.about.person,
              award: customTranslation.about.award && customData.about.award
                ? { ...customData.about.award, name: customTranslation.about.award.name }
                : customData.about.award,
            }
          : customData.about,
        news: customData.news && customTranslation.news && Array.isArray(customData.news) && Array.isArray(customTranslation.news)
          ? customData.news.map((item, index) => ({
              ...item,
              name: Array.isArray(customTranslation.news) && index < customTranslation.news.length ? customTranslation.news[index]?.name || item.name : item.name,
              content: Array.isArray(customTranslation.news) && index < customTranslation.news.length ? customTranslation.news[index]?.content || item.content : item.content,
            }))
          : customData.news,
        groups: customData.groups && customTranslation.groups
          ? {
              ...customData.groups,
              name: customTranslation.groups.name || customData.groups.name || '',
              content: customTranslation.groups.content || customData.groups.content || '',
            }
          : customData.groups,
        faaliyet: customData.faaliyet && customTranslation.faaliyet
          ? {
              ...customData.faaliyet,
              title: customTranslation.faaliyet.title || customData.faaliyet.title || '',
              description: customTranslation.faaliyet.description || customData.faaliyet.description || '',
              alanlar: customData.faaliyet.alanlar && Array.isArray(customData.faaliyet.alanlar)
                ? customData.faaliyet.alanlar.map((item, index) => {
                    const translatedFaaliyet = customTranslation.faaliyet;
                    const translatedAlanlar = translatedFaaliyet?.alanlar;
                    return {
                      ...item,
                      title: translatedAlanlar && Array.isArray(translatedAlanlar) && index < translatedAlanlar.length ? translatedAlanlar[index]?.title || item.title : item.title,
                    };
                  })
                : [],
            }
          : customData.faaliyet,
        contact: customData.contact && customTranslation.contact
          ? {
              title: customTranslation.contact?.title || customData.contact?.title || '',
              desc: customTranslation.contact?.desc || customData.contact?.desc || '',
            }
          : customData.contact,
        title2: customData.title2 && customTranslation.title2
      };
    }

    // customData.translations'ı kaldır
    delete customData.translations;

    let adaptedPage = {
      ...page,
      title: translation.title,
      slug: page.slug,
      data: {
        ...page.data,
        content: translation.content,
        metaTags: translation.metaTags,
        customData,
        translations: {},
      },
    };

    if (adaptedPage.data.hierarchy) {
      const hierarchy = adaptedPage.data.hierarchy as PageHierarchy;
      const adaptHierarchy = (map: Record<number, any> | undefined, lang: string) => {
        if (!map) return;
        for (const key in map) {
          if (lang !== 'tr') {
            if (map[key].titleEN) {
              map[key].title = map[key].titleEN;
              delete map[key].titleEN;
            }
            if (map[key].title2EN) {
              map[key].title2 = map[key].title2EN;
              delete map[key].title2EN;
            }
            if (map[key].contentEN) {
              map[key].content = map[key].contentEN;
              delete map[key].contentEN;
            }
          }
        }
      };
      if (hierarchy.parents) {
        adaptHierarchy(hierarchy.parents, lang);
      }
      if (hierarchy.childs) {
        const childsMap = Array.isArray(hierarchy.childs) 
          ? Object.fromEntries(hierarchy.childs.map((item, idx) => [idx, item])) 
          : hierarchy.childs;
        adaptHierarchy(childsMap, lang);
      }
    }

    return adaptedPage;
  }

  async syncConfigPage(siteId: number, user: any): Promise<EnhancedPage> {
    await this.validateAccess(user, siteId);

    const configPage = await this.pageRepository.findOne({
      where: { siteId, slug: 'config' },
    });
    if (!configPage) {
      throw new NotFoundException('Config sayfası bulunamadı');
    }

    const site = await this.siteRepository.findOne({ where: { id: siteId } });
    if (!site) throw new NotFoundException('Site bulunamadı');

    configPage.data.customData = {
      ...configPage.data.customData,
      url: site.domain,
      'ld+json': {
        ...configPage.data.customData['ld+json'],
        name: site.name,
      },
    };

    const savedPage = await this.pageRepository.save(configPage);
    return this.enhancePageWithFiles(savedPage, user);
  }

  async updateConfigPage(id: number, dto: UpdatePageDto, user: any): Promise<EnhancedPage> {
    try {
      const page = await this.pageRepository.findOne({ where: { id } });
      if (!page) throw new NotFoundException('Config sayfası bulunamadı');

      await this.validateAccess(user, page.siteId);

      const site = await this.siteRepository.findOne({ where: { id: page.siteId } });
      if (!site) throw new NotFoundException('Site bulunamadı');

      if (dto.data?.seoImageId !== undefined && dto.data.seoImageId !== null) {
        const seoFiles = await this.filesService.getFilesByIds(page.siteId, user, [dto.data.seoImageId]);
        if (!seoFiles.length) throw new BadRequestException('Geçersiz SEO görsel ID’si');
      }
      if (dto.data?.pageImageId !== undefined && dto.data.pageImageId !== null) {
        const pageFiles = await this.filesService.getFilesByIds(page.siteId, user, [dto.data.pageImageId]);
        if (!pageFiles.length) throw new BadRequestException('Geçersiz sayfa görsel ID’si');
      }

      let slugTR = page.slugTR;
      if (dto.title) {
        slugTR = dto.slugTR ? (this.isValidSlug(dto.slugTR) ? dto.slugTR : this.generateSlug(dto.title)) : this.generateSlug(dto.title);
      } else if (dto.slugTR) {
        if (!this.isValidSlug(dto.slugTR)) throw new BadRequestException('Geçersiz slugTR formatı');
        slugTR = dto.slugTR;
      }

      const existingSlugTR = await this.pageRepository.findOne({ where: { siteId: page.siteId, slugTR, id: Not(id) } });
      if (existingSlugTR) {
        throw new BadRequestException(`slugTR '${slugTR}' zaten kullanımda`);
      }

      if (dto.slugEN && !this.isValidSlug(dto.slugEN)) {
        throw new BadRequestException('Geçersiz slugEN formatı');
      }

      const updatedData = {
        ...page.data,
        content: dto.data?.content ?? page.data.content,
        metaTags: dto.data?.metaTags ?? page.data.metaTags,
        customData: dto.data?.customData ?? page.data.customData,
        category: dto.data?.category ?? page.data.category,
        translations: { ...page.data.translations, ...(dto.data?.translations ?? {}) },
        seoImageId: dto.data?.seoImageId !== undefined ? dto.data.seoImageId : page.data.seoImageId,
        pageImageId: dto.data?.pageImageId !== undefined ? dto.data.pageImageId : page.data.pageImageId,
      };

      updatedData.customData = {
        ...updatedData.customData,
        url: site.domain,
        'ld+json': {
          ...updatedData.customData['ld+json'],
          name: site.name,
        },
      };

      Object.assign(page, {
        title: dto.title ?? page.title,
        slug: page.slug, // Sabit
        slugTR,
        slugEN: dto.slugEN !== undefined ? dto.slugEN : page.slugEN,
        data: updatedData,
      });

      const savedPage = await this.pageRepository.save(page);
      return this.enhancePageWithFiles(savedPage, user);
    } catch (error) {
      throw new InternalServerErrorException(`Config sayfası güncellenirken hata oluştu: ${error.message}`);
    }
  }

  async initializeConfigPage(siteId: number, user: any): Promise<EnhancedPage> {
    await this.validateAccess(user, siteId);

    const existingConfig = await this.pageRepository.findOne({
      where: { siteId, data: { type: 'siteconfig' } },
    });
    if (existingConfig) {
      return this.enhancePageWithFiles(existingConfig, user);
    }

    const site = await this.siteRepository.findOne({ where: { id: siteId } });
    if (!site) throw new NotFoundException('Site bulunamadı');

    const { pages, childs, translations } = await this.generatePagesAndChildsData(siteId, user);

    const page = this.pageRepository.create({
      slug: 'config',
      slugTR: 'config',
      title: 'Config',
      siteId,
      data: {
        type: 'siteconfig',
        content: '',
        metaTags: { title: '', description: '', keywords: '' },
        customData: {
          url: site.domain,
          'ld+json': {
            '@context': 'http://schema.org',
            '@type': 'LocalBusiness',
            name: site.name,
            telephone: '',
            email: '',
            image: '',
            address: { '@type': 'PostalAddress', streetAddress: '', addressLocality: '', addressRegion: '', addressCountry: '', postalCode: '' },
            openingHoursSpecification: { '@type': 'OpeningHoursSpecification', dayOfWeek: { '@type': 'DayOfWeek', name: '' } },
            url: site.domain,
          },
          contact: { phone: '', mail: '', address: '', location: '', mapUrl: '' },
          social: { facebook: '', twitter: '', instagram: '' },
          store: { apple: '', android: '' },
          labels: { copyright: '', more: '' },
          pages,
          childs,
          translations,
          cookie: { txt: '', btn: '' },
          meta: { title: '', keywords: '', description: '', share: { title: '', type: '', image: '', site_name: '', description: '' } },
          langs: { tr: 'tr', en: 'en' },
        },
        translations: {},
        hierarchy: { parents: {}, childs: {} },
      },
      sections: [],
    });

    const savedPage = await this.pageRepository.save(page);
    return this.enhancePageWithFiles(savedPage, user);
  }

  async findAllByType(siteId: number, type: string, user: any): Promise<EnhancedPage[]> {
    await this.validateAccess(user, siteId);
    const pages = await this.pageRepository
      .createQueryBuilder('page')
      .where('page.siteId = :siteId', { siteId })
      .andWhere('page.data ->> \'type\' = :type', { type })
      .orderBy('page.id', 'ASC')
      .getMany();
    return Promise.all(pages.map((page) => this.enhancePageWithFiles(page, user)));
  }


  private buildParents(
    page: Page,
    allPages: Page[],
    parentsMap: Record<number, HierarchyItem> = {},
    visited: Set<number> = new Set(),
  ): Record<number, { id: number; slug: string; slugEN?: string; title: string; titleEN?: string; parent: number | null }> {
    if (visited.has(page.id)) {
      return parentsMap;
    }
    visited.add(page.id);

    if (!page.parentId) {
      return parentsMap;
    }

    const parent = allPages.find((p) => p.id === page.parentId);
    if (!parent) {
      return parentsMap;
    }

    parentsMap[parent.id] = {
      id: parent.id,
      slug: parent.slugTR || parent.slug,  // TR slug öncelikli
      slugEN: parent.slugEN || '',  // EN slug ekle
      title: parent.title,
      titleEN: parent.data.translations?.en?.title || '',  // EN title ekle
      parent: parent.parentId,
    };
    return this.buildParents(parent, allPages, parentsMap, visited);
  }

  // Childs map'ini oluşturur
  private buildChilds(  
    page: Page,
    allPages: Page[],
    childsMap: Record<number, HierarchyChildItem> = {},
    visited: Set<number> = new Set(),
  ): void {
    if (visited.has(page.id)) {
      return;  
    }
    visited.add(page.id);

    const children = allPages.filter((p) => p.parentId === page.id);

    children.forEach((child) => {  
      const strippedContent = this.stripHtmlTags(child.data.content || '');
      const strippedContentEN = this.stripHtmlTags(child.data.translations?.en?.content || '');

      childsMap[child.id] = {  
        id: child.id,  
        slug: child.slug,
        slugTR: child.slugTR,
        slugEN: child.slugEN || '',
        title: child.title,  
        titleEN: child.data.translations?.en?.title || '',  
        title2: (child.data.customData as any)?.title2 || '',  
        title2EN: (child.data.customData as any)?.translations?.en?.title2 || '',  
        img: child.data.pageImageId ?? null,
        extraImg: (child.data.customData as any)?.extraImageId || null,
        content: strippedContent.substring(0, 120) + (strippedContent.length > 120 ? '...' : ''),  
        contentEN: strippedContentEN.substring(0, 120) + (strippedContentEN.length > 120 ? '...' : ''),  
        parent: child.parentId,  
      };  
      this.buildChilds(child, allPages, childsMap, visited);  
    });  
  }  

  // Sayfa hiyerarşisini oluşturur
  private buildPageHierarchy(
    page: Page,
    allPages: Page[],
  ): { parents: Record<number, any>; childs: Record<number, any> } {
    const parents = this.buildParents(page, allPages);
    const childs = {};
    this.buildChilds(page, allPages, childs);
    return { parents, childs };
  }

  // İlgili sayfaların hiyerarşilerini günceller
  private async updateRelatedHierarchies(page: Page, allPages: Page[], visited: Set<number> = new Set()): Promise<void> {
    if (visited.has(page.id)) {
      return;
    }
    visited.add(page.id);

    const hierarchy = this.buildPageHierarchy(page, allPages);
    page.data = { ...page.data, hierarchy };
    await this.pageRepository.save(page);

    // Alt sayfaları güncelle
    const children = allPages.filter((p) => p.parentId === page.id);
    for (const child of children) {
      await this.updateRelatedHierarchies(child, allPages, visited);
    }

    // Üst sayfayı güncelle
    if (page.parentId) {
      const parent = allPages.find((p) => p.id === page.parentId);
      if (parent) {
        await this.updateRelatedHierarchies(parent, allPages, visited);
      }
    }
  }

  private paginateChilds(page: EnhancedPage, childPage: number, childLimit: number): EnhancedPage {
    const hierarchy = page.data.hierarchy as PageHierarchy;
    if (!hierarchy || !hierarchy.hasOwnProperty('childs') || Object.keys((hierarchy as any).childs).length === 0) {
      return page;
    }

    if (childPage < 1 || childLimit < 1) {
      throw new BadRequestException('Geçersiz sayfa numarası veya limit değeri');
    }

    const childsObj = (hierarchy as any).childs as Record<number, { id: number; slug: string; title: string; parent: number | null }>;
    let childArray = Object.values(childsObj);

    // Sadece "haberler" slug'lı sayfa için en yeni (yüksek ID) başta olacak şekilde sırala
    if (page.slug === 'haberler' || page.slugTR === 'haberler') {
      childArray = childArray.sort((a, b) => b.id - a.id); // En yüksek ID önce (en güncel)
    } else {
      childArray = childArray.sort((a, b) => a.id - b.id); // Varsayılan: ID artan
    }

    const totalChilds = childArray.length;
    const totalPages = Math.ceil(totalChilds / childLimit);

    if (childPage > totalPages) {
      throw new BadRequestException('İstenen sayfa mevcut değil');
    }

    const startIndex = (childPage - 1) * childLimit;
    const endIndex = startIndex + childLimit;
    const paginatedChilds = childArray.slice(startIndex, endIndex);

    return {
      ...page,
      data: {
        ...page.data,
        hierarchy: {
          ...page.data.hierarchy,
          childs: paginatedChilds,
          pagination: {
            currentPage: childPage,
            totalPages,
            totalChilds,
            perPage: childLimit,
          },
          parents: hierarchy.parents || {},
        },
      },
    };
  }
}