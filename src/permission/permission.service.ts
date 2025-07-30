import {
  Injectable,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Permission } from '../entities/permission.entity';
import { CreatePermissionDto } from './dto/create-permission.dto';
import { UpdatePermissionDto } from './dto/update-permission.dto';
import { UserRole } from '../common/enums/user-role.enum';

@Injectable()
export class PermissionService {
  constructor(
    @InjectRepository(Permission)
    private permissionRepository: Repository<Permission>,
  ) {}

  /**
   * Kullanıcının belirli kaynak ve işlem üzerinde iznini kontrol eder.
   */
  async checkPermission(
    user: { id: number; email: string; role: UserRole; siteId?: number },
    resource: string,
    action: string,
    siteId?: number,
  ): Promise<boolean> {
    // Süper admin her şeye erişebilir
    if (user.role === UserRole.SUPER_ADMIN) {
      return true;
    }

    // site_admin için site izolasyonu
    const targetSite = siteId ?? user.siteId;
    if (user.role === UserRole.SITE_ADMIN && targetSite !== user.siteId) {
      throw new ForbiddenException('Yalnızca kendi sitenize erişebilirsiniz');
    }

    // İzin tablosunda var mı kontrol et
    const findOptions: any = { role: user.role, resource, action };
    if (targetSite !== undefined) {
      findOptions.siteId = targetSite;
    }
    const permission = await this.permissionRepository.findOne({ where: findOptions });
    if (!permission) {
      throw new ForbiddenException(`Kullanıcının ${resource} üzerinde ${action} izni yok`);
    }
    return true;
  }

  async createPermission(
    dto: CreatePermissionDto,
    requestingUser: { role: UserRole },
  ): Promise<Permission> {
    // Sadece süper admin
    if (requestingUser.role !== UserRole.SUPER_ADMIN) {
      throw new ForbiddenException('Yalnızca süper admin izin oluşturabilir');
    }
    const exists = await this.permissionRepository.findOne({
      where: { role: dto.role, resource: dto.resource, action: dto.action, siteId: dto.siteId },
    });
    if (exists) {
      throw new BadRequestException('Bu izin zaten mevcut');
    }
    const perm = this.permissionRepository.create(dto);
    return this.permissionRepository.save(perm);
  }

  async getPermissions(): Promise<Permission[]> {
    return this.permissionRepository.find();
  }

  async updatePermission(
    id: number,
    dto: UpdatePermissionDto,
    requestingUser: { role: UserRole },
  ): Promise<Permission> {
    if (requestingUser.role !== UserRole.SUPER_ADMIN) {
      throw new ForbiddenException('Yalnızca süper admin izin güncelleyebilir');
    }
    const perm = await this.permissionRepository.findOne({ where: { id } });
    if (!perm) {
      throw new NotFoundException('İzin bulunamadı');
    }
    Object.assign(perm, dto);
    return this.permissionRepository.save(perm);
  }

  async deletePermission(
    id: number,
    requestingUser: { role: UserRole },
  ): Promise<{ message: string }> {
    if (requestingUser.role !== UserRole.SUPER_ADMIN) {
      throw new ForbiddenException('Yalnızca süper admin izin silebilir');
    }
    const perm = await this.permissionRepository.findOne({ where: { id } });
    if (!perm) {
      throw new NotFoundException('İzin bulunamadı');
    }
    await this.permissionRepository.delete(id);
    return { message: 'İzin silindi' };
  }
}