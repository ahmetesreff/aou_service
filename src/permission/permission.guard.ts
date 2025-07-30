import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  BadRequestException,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PermissionService } from './permission.service';
import { UserRole } from '../common/enums/user-role.enum';

const PERMISSION_KEY = 'permissions';

export const Permissions = (resource: string, action: string) =>
  SetMetadata(PERMISSION_KEY, { resource, action });

@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(
    private permissionService: PermissionService,
    private reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const meta = this.reflector.get<{ resource: string; action: string }>(
      PERMISSION_KEY,
      context.getHandler(),
    );
    if (!meta) throw new Error('Permission metadata required');

    const { resource, action } = meta;
    const request = context.switchToHttp().getRequest();
    const user = request.user;
    if (!user || !user.role) {
      throw new UnauthorizedException('Token geçersiz veya user bilgisi eksik');
    }

    let siteId: number | undefined;
    // Param, body, query’den siteId al
    if (request.params.siteId) siteId = Number(request.params.siteId);
    else if (request.body?.siteId) siteId = Number(request.body.siteId);
    else if (typeof user.siteId === 'number') siteId = user.siteId;

    if (siteId !== undefined && !Number.isInteger(siteId)) {
      throw new BadRequestException('Geçersiz siteId');
    }

    return this.permissionService.checkPermission(
      user,
      resource,
      action,
      siteId,
    );
  }
}
