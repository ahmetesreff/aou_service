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
import { SitesService } from './sites.service';
import { AuthGuard } from '@nestjs/passport';
import { Permissions, PermissionGuard } from '../permission/permission.guard';
import { CreateSiteDto } from './dto/create-site.dto';
import { UpdateSiteDto } from './dto/update-site.dto';
import {
  ApiOperation,
  ApiTags,
  ApiBearerAuth,
  ApiResponse,
} from '@nestjs/swagger';

@ApiTags('Sites')
@ApiBearerAuth('JWT-auth')
@Controller('sites')
@UseGuards(AuthGuard('jwt'))
export class SitesController {
  constructor(private sitesService: SitesService) {}

  @Post()
  @ApiOperation({ summary: 'Yeni site oluşturur' })
  @ApiResponse({ status: 200, description: 'Site başarıyla oluşturuldu', type: CreateSiteDto })
  @ApiResponse({ status: 403, description: 'Yetkisiz erişim' })
  @Permissions('sites', 'create')
  @UseGuards(PermissionGuard)
  async createSite(  
    @Body() body: CreateSiteDto,
    @Request() req,
  ) {
    return this.sitesService.createSite(body, req.user);
  }

  @Get()
  @ApiOperation({ summary: 'Tüm siteleri listeler' })
  @ApiResponse({ status: 200, description: 'Siteler başarıyla alındı' })
  @ApiResponse({ status: 403, description: 'Yetkisiz erişim' })
  @Permissions('sites', 'read')
  @UseGuards(PermissionGuard)
  async getSites(@Request() req) {
    return this.sitesService.getSites(req.user);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Bir siteyi günceller' })
  @ApiResponse({ status: 200, description: 'Site başarıyla güncellendi', type: UpdateSiteDto })
  @ApiResponse({ status: 403, description: 'Yetkisiz erişim' })
  @Permissions('sites', 'update')
  @UseGuards(PermissionGuard)
  async updateSite(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateSiteDto,
    @Request() req,
  ) {
    return this.sitesService.updateSite(id, body, req.user);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Bir siteyi siler' })
  @ApiResponse({ status: 200, description: 'Site başarıyla silindi' })
  @ApiResponse({ status: 403, description: 'Yetkisiz erişim' })
  @Permissions('sites', 'delete')
  @UseGuards(PermissionGuard)
  async deleteSite(
    @Param('id', ParseIntPipe) id: number,
    @Request() req,
  ) {
    return this.sitesService.deleteSite(id, req.user);
  }
}