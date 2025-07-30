import {
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  Request,
  ParseIntPipe,
} from '@nestjs/common';
import { PermissionService } from './permission.service';
import { AuthGuard } from '@nestjs/passport';
import { Permissions, PermissionGuard } from './permission.guard';
import { CreatePermissionDto } from './dto/create-permission.dto';
import { UpdatePermissionDto } from './dto/update-permission.dto';
import {
  ApiOperation,
  ApiTags,
  ApiBearerAuth,
  ApiResponse,
} from '@nestjs/swagger';

@ApiTags('Permissions')
@ApiBearerAuth('JWT-auth')
@Controller('permissions')
@UseGuards(AuthGuard('jwt'))
export class PermissionController {
  constructor(private permissionService: PermissionService) {}

  @Post()
  @ApiOperation({ summary: 'Yeni izin oluşturur' })
  @ApiResponse({ status: 201, description: 'İzin başarıyla oluşturuldu' })
  @Permissions('permissions', 'create')
  @UseGuards(PermissionGuard)
  async createPermission(@Body() dto: CreatePermissionDto, @Request() req) {
    return this.permissionService.createPermission(dto, req.user);
  }

  @Get()
  @ApiOperation({ summary: 'Tüm izinleri listeler' })
  @ApiResponse({ status: 200, description: 'İzinler başarıyla alındı' })
  @Permissions('permissions', 'read')
  @UseGuards(PermissionGuard)
  async getPermissions() {
    return this.permissionService.getPermissions();
  }

  @Patch(':id')
  @ApiOperation({ summary: 'İzin günceller' })
  @ApiResponse({ status: 200, description: 'İzin başarıyla güncellendi' })
  @Permissions('permissions', 'update')
  @UseGuards(PermissionGuard)
  async updatePermission(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePermissionDto,
    @Request() req,
  ) {
    return this.permissionService.updatePermission(id, dto, req.user);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'İzin siler' })
  @ApiResponse({ status: 200, description: 'İzin başarıyla silindi' })
  @Permissions('permissions', 'delete')
  @UseGuards(PermissionGuard)
  async deletePermission(
    @Param('id', ParseIntPipe) id: number,
    @Request() req,
  ) {
    return this.permissionService.deletePermission(id, req.user);
  }
}