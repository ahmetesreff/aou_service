import {
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  Request,
  UseGuards,
  ParseIntPipe,
} from '@nestjs/common';
import { ContentsService } from './contents.service';
import { AuthGuard } from '@nestjs/passport';
import { Permissions, PermissionGuard } from '../permission/permission.guard';
import { CreateContentDto } from './dto/create-content.dto';
import { UpdateContentDto } from './dto/update-content.dto';
import { JwtUser } from '../types/jwt-user';
import { ApiOperation, ApiTags, ApiBearerAuth, ApiResponse, ApiQuery } from '@nestjs/swagger';

@ApiTags('Contents')
@ApiBearerAuth('JWT-auth')
@UseGuards(AuthGuard('jwt'), PermissionGuard)
@Controller('contents')
export class ContentsController {
  constructor(private readonly contentsService: ContentsService) {}

  @Post()
  @Permissions('contents', 'create')
  @ApiOperation({ summary: 'Yeni içerik oluşturur (section, navbar, footer, vb.)' })
  @ApiResponse({ status: 200, description: 'İçerik başarıyla oluşturuldu' })
  async create(@Body() dto: CreateContentDto, @Request() req: Request & { user: JwtUser }) {
    const content = await this.contentsService.create(dto, req.user);
    return { status: 'success', data: content, message: null, error: null, meta: {} };
  }

  @Patch(':id')
  @Permissions('contents', 'update')
  @ApiOperation({ summary: 'İçeriği günceller' })
  @ApiResponse({ status: 200, description: 'İçerik başarıyla güncellendi' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateContentDto,
    @Request() req: Request & { user: JwtUser },
  ) {
    const content = await this.contentsService.update(id, dto, req.user);
    return { status: 'success', data: content, message: null, error: null, meta: {} };
  }

  @Get()
  @Permissions('contents', 'read')
  @ApiOperation({ summary: 'Tüm içerikleri listeler (filtreli)' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Sayfa numarası', example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Sayfa başına öğe sayısı', example: 10 })
  @ApiQuery({ name: 'type', required: false, type: String, description: 'İçerik türü', example: 'navbar' })
  @ApiQuery({ name: 'siteId', required: false, type: Number, description: 'Site ID', example: 3 })
  @ApiQuery({ name: 'pageId', required: false, type: Number, description: 'Sayfa ID', example: 1 })
  @ApiQuery({ name: 'isActive', required: false, type: Boolean, description: 'Aktif durum', example: true })
  @ApiQuery({ name: 'display', required: false, type: Boolean, description: 'Panelde görünürlük', example: true })
  async findAll(
    @Query('page', new ParseIntPipe({ optional: true })) page: number = 1,
    @Query('limit', new ParseIntPipe({ optional: true })) limit: number = 10,
    @Query('type') type: string,
    @Query('siteId', new ParseIntPipe({ optional: true })) siteId: number,
    @Query('pageId', new ParseIntPipe({ optional: true })) pageId: number,
    @Query('isActive') isActive: boolean,
    @Query('display') display: boolean,
    @Request() req: Request & { user: JwtUser },
  ) {
    const contents = await this.contentsService.findAll(req.user, page, limit, {
      type,
      siteId,
      pageId,
      isActive,
      display,
    });
    return { status: 'success', data: contents, message: null, error: null, meta: { page, limit } };
  }

  @Get(':id')
  @Permissions('contents', 'read')
  @ApiOperation({ summary: 'Tek içeriğin detaylarını getirir' })
  @ApiResponse({ status: 200, description: 'İçerik başarıyla alındı' })
  async findOne(@Param('id', ParseIntPipe) id: number, @Request() req: Request & { user: JwtUser }) {
    const content = await this.contentsService.findOne(id, req.user);
    return { status: 'success', data: content, message: null, error: null, meta: {} };
  }

  @Delete(':id')
  @Permissions('contents', 'delete')
  @ApiOperation({ summary: 'İçeriği siler' })
  @ApiResponse({ status: 200, description: 'İçerik başarıyla silindi' })
  async delete(@Param('id', ParseIntPipe) id: number, @Request() req: Request & { user: JwtUser }) {
    await this.contentsService.delete(id, req.user);
    return { status: 'success', data: null, message: 'İçerik silindi', error: null, meta: {} };
  }

  @Get('site/:siteId')
  @Permissions('contents', 'read')
  @ApiOperation({ summary: 'Siteye ait navbar, footer, section ve sayfaları getir' })
  @ApiResponse({ status: 200, description: 'İçerikler başarıyla alındı' })
  async getSiteContents(@Param('siteId', ParseIntPipe) siteId: number, @Request() req: Request & { user: JwtUser }) {
    const contents = await this.contentsService.getSiteContents(siteId, req.user);
    return { status: 'success', data: contents, message: null, error: null, meta: {} };
  }

  @Get('page/:pageId/sections')
  @Permissions('contents', 'read')
  @ApiOperation({ summary: 'Sayfaya ait section’ları getir' })
  @ApiResponse({ status: 200, description: 'Section’lar alındı' })
  async getPageSections(@Param('pageId', ParseIntPipe) pageId: number, @Request() req: Request & { user: JwtUser }) {
    const sections = await this.contentsService.getPageSections(pageId, req.user);
    return { status: 'success', data: sections, message: null, error: null, meta: {} };
  }

  @Patch('page/:pageId/sections/order')
  @Permissions('contents', 'update')
  @ApiOperation({ summary: 'Sayfadaki section sıralamasını güncelle' })
  @ApiResponse({ status: 200, description: 'Sıralama güncellendi' })
  async updateSectionOrder(
    @Param('pageId', ParseIntPipe) pageId: number,
    @Body() body: { sections: { contentId: number; order: number }[] },
    @Request() req: Request & { user: JwtUser },
  ) {
    const page = await this.contentsService.updateSectionOrder(pageId, body.sections, req.user);
    return { status: 'success', data: page, message: null, error: null, meta: {} };
  }
}