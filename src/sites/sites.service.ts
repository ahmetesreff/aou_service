import {
  Injectable,
  BadRequestException,
  ForbiddenException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Site } from '../entities/site.entity';
import { CreateSiteDto } from './dto/create-site.dto';
import { UpdateSiteDto } from './dto/update-site.dto';
import { UsersService } from '../users/users.service';
import { ConfigService } from '@nestjs/config';
import { UserRole } from '../common/enums/user-role.enum';

@Injectable()
export class SitesService {
  constructor(
    @InjectRepository(Site)
    private siteRepository: Repository<Site>,
    private usersService: UsersService,
    private configService: ConfigService,
    private dataSource: DataSource,
  ) {}

  async createSite(dto: CreateSiteDto, requestingUser: any) {
    if (requestingUser.role !== UserRole.SUPER_ADMIN) {
      throw new ForbiddenException('Yalnızca süper admin site oluşturabilir');
    }
    const { name, domain } = dto;

    const existing = await this.siteRepository.findOne({ where: { domain } });
    if (existing) {
      throw new BadRequestException('Bu domain zaten kullanılıyor');
    }

    return await this.dataSource.transaction(async manager => {
      const site = manager.create(Site, { name, domain });
      const savedSite = await manager.save(site);

      const defaultPass = this.configService.get<string>('DEFAULT_SITE_ADMIN_PASSWORD');
      if (!defaultPass) {
        throw new InternalServerErrorException('DEFAULT_SITE_ADMIN_PASSWORD env değişkeni tanımlı olmalı');
      }
      const adminDto = {
        email: `admin@${domain}`,
        password: defaultPass,
        role: UserRole.SITE_ADMIN,
        siteId: savedSite.id,
      };
      try {
        await this.usersService.createUser(adminDto, requestingUser);
      } catch (err) {
        throw new InternalServerErrorException('Site oluşturuldu ancak admin kullanıcı eklenemedi');
      }

      return savedSite;
    });
  }

  async getSites(requestingUser: any) {
    if (requestingUser.role === UserRole.SUPER_ADMIN) {
      return this.siteRepository.find();
    }
    return this.siteRepository.find({ where: { id: requestingUser.siteId } });
  }

  // async getSite(siteId, requestingUser: any) {
  //   if (requestingUser.role === UserRole.SUPER_ADMIN) {
  //     return this.siteRepository.find({ where: { id:  siteId} } );
  //   }
  //   return this.siteRepository.find({ where: { id: requestingUser.siteId } });
  // }

  async updateSite(id: number, dto: UpdateSiteDto, requestingUser: any) {
    const site = await this.siteRepository.findOne({ where: { id } });
    if (!site) {
      throw new BadRequestException('Site bulunamadı');
    }
    if (
      requestingUser.role !== UserRole.SUPER_ADMIN &&
      requestingUser.siteId !== id
    ) {
      throw new ForbiddenException('Yalnızca kendi sitenizi güncelleyebilirsiniz');
    }

    if (dto.domain && dto.domain !== site.domain) {
      const conflict = await this.siteRepository.findOne({ where: { domain: dto.domain } });
      if (conflict) {
        throw new BadRequestException('Bu domain zaten kullanılıyor');
      }
    }

    Object.assign(site, dto);
    return this.siteRepository.save(site);
  }

  async deleteSite(id: number, requestingUser: any) {
    const site = await this.siteRepository.findOne({ where: { id } });
    if (!site) {
      throw new BadRequestException('Site bulunamadı');
    }
    if (requestingUser.role !== UserRole.SUPER_ADMIN) {
      throw new ForbiddenException('Yalnızca süper admin site silebilir');
    }

    await this.siteRepository.delete(id);
    return { message: 'Site silindi' };
  }
}