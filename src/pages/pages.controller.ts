import { Controller, Get, Post, Patch, Delete, Param, Body, Query, UseGuards, Request, ParseIntPipe, BadRequestException, ValidationPipe } from '@nestjs/common';
import { PagesService } from './pages.service';
import { CreatePageDto } from './dto/create-page.dto';
import { UpdatePageDto } from './dto/update-page.dto';
import { AuthGuard } from '@nestjs/passport';
import { Permissions, PermissionGuard } from '../permission/permission.guard';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiBody, ApiParam } from '@nestjs/swagger';
import { EnhancedPage } from '../types/enhanced-page';
import { ResponseDto } from '../common/dto/response.dto';

@ApiTags('Pages')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), PermissionGuard)
@Controller('pages')
export class PagesController {
  constructor(private pagesService: PagesService) {}

  @Post()
  @Permissions('pages', 'create')
  @ApiOperation({ summary: 'Yeni sayfa oluştur' })
  @ApiBody({ type: CreatePageDto })
  @ApiResponse({
    status: 201,
    description: 'Sayfa oluşturuldu',
    type: ResponseDto,
  })
  async create(@Body() dto: CreatePageDto, @Request() req): Promise<EnhancedPage> {
    return await this.pagesService.create(dto, req.user);
  }

  @Get()
  @Permissions('pages', 'read')
  @ApiOperation({ summary: 'Tüm sitelerin parent sayfalarını listele (SUPER_ADMIN)' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Sayfa numarası', example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Sayfa başına öğe sayısı', example: 50 })
  @ApiResponse({
    status: 200,
    description: 'Sayfa listesi',
    type: ResponseDto,
  })
  async findAll(
    @Query('page', new ParseIntPipe({ optional: true })) page: number = 1,
    @Query('limit', new ParseIntPipe({ optional: true })) limit: number = 50,
    @Request() req,
  ): Promise<EnhancedPage[]> {
    return await this.pagesService.findAll(req.user, page, limit);
  }

  @Get(':id')
  @Permissions('pages', 'read')
  @ApiOperation({ summary: 'Tek sayfanın detaylarını getirir' })
  @ApiResponse({
    status: 200,
    description: 'Sayfa detayları',
    type: ResponseDto,
  })
  async findOne(
    @Param('id', ParseIntPipe) id: number,
    @Request() req,
  ): Promise<EnhancedPage> {
    return await this.pagesService.findOne(id, req.user);
  }

  @Get('site/:siteId')
  @Permissions('pages', 'read')
  @ApiOperation({ summary: 'Belirli bir siteye ait parent sayfaları listele' })
  @ApiResponse({
    status: 200,
    description: 'Siteye ait sayfalar',
    type: ResponseDto,
  })
  async findAllBySite(@Param('siteId', ParseIntPipe) siteId: number, @Request() req): Promise<EnhancedPage[]> {
    return await this.pagesService.findAllBySite(siteId, req.user);
  }

  @Get(':pageId/children')
  @Permissions('pages', 'read')
  @ApiOperation({ summary: 'Sayfanın alt sayfalarını listele' })
  @ApiResponse({
    status: 200,
    description: 'Alt sayfalar',
    type: ResponseDto,
  })
  async findChildrenByPage(@Param('pageId', ParseIntPipe) pageId: number, @Request() req): Promise<EnhancedPage[]> {
    return await this.pagesService.findChildrenByPage(pageId, req.user);
  }

  @Get(':siteId/:slug/children')
  @Permissions('pages', 'read')
  @ApiOperation({ summary: 'Sayfanın alt sayfalarını slug ile listele' })
  @ApiParam({ name: 'siteId', type: Number, description: 'Site ID', required: true })
  @ApiParam({ name: 'slug', type: String, description: 'Sayfa slug', required: true })
  @ApiQuery({ name: 'lang', type: String, description: 'Dil kodu', required: false, example: 'tr' })
  @ApiResponse({
    status: 200,
    description: 'Alt sayfalar',
    type: ResponseDto,
  })
  async findChildrenBySlug(
    @Param('siteId', ParseIntPipe) siteId: number,
    @Param('slug') slug: string,
    @Query('lang') lang: string = 'tr',
    @Request() req,
  ): Promise<EnhancedPage[]> {
    return await this.pagesService.findChildrenBySlug(slug, siteId, req.user, lang);
  }

  @Post('children')
  @Permissions('pages', 'read')
  @ApiOperation({ summary: 'Birden fazla sayfanın alt sayfalarını toplu getir' })
  @ApiBody({ type: Object, schema: { properties: { ids: { type: 'array', items: { type: 'number' } } } } })
  @ApiResponse({
    status: 200,
    description: 'Alt sayfalar',
    type: ResponseDto,
  })
  async getMultipleChildren(
    @Body(new ValidationPipe({ transform: true })) body: { ids: number[] },
    @Request() req,
  ): Promise<{ pageId: number; children: EnhancedPage[] }[]> {
    const pageIds = body.ids.filter((id) => !isNaN(id));
    if (!pageIds.length) {
      throw new BadRequestException('Geçerli sayfa ID’leri sağlanmadı');
    }
    return await this.pagesService.getMultipleChildren(pageIds, req.user);
  }

  @Get(':siteId/:slug')
  @Permissions('pages', 'read')
  @ApiOperation({ summary: 'Slug ile sayfa getirir' })
  @ApiQuery({ name: 'lang', required: false, type: String, description: 'Dil kodu (örn. tr, en)', example: 'en' })
  @ApiQuery({ name: 'childPage', required: false, type: Number, description: 'Alt sayfalar için sayfa numarası', example: 1 })
  @ApiQuery({ name: 'childLimit', required: false, type: Number, description: 'Alt sayfalar için sayfa başına limit', example: 6 })
  @ApiResponse({
    status: 200,
    description: 'Sayfa detayları',
    type: ResponseDto,
  })
  async findBySlug(
    @Param('siteId', ParseIntPipe) siteId: number,
    @Param('slug') slug: string,
    @Query('lang') lang: string = 'tr',
    @Query('childPage') childPage: number = 1,
    @Query('childLimit') childLimit: number = 6,
    @Request() req,
  ): Promise<EnhancedPage> {
    console.log('findBySlug çağrıldı:', { siteId, slug, lang, childPage, childLimit });
    return await this.pagesService.findBySlug(slug, siteId, req.user, lang, childPage, childLimit);
  }

  @Patch(':id')
  @Permissions('pages', 'update')
  @ApiOperation({ summary: 'Sayfayı güncelle' })
  @ApiBody({ type: UpdatePageDto })
  @ApiResponse({
    status: 200,
    description: 'Sayfa güncellendi',
    type: ResponseDto,
  })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePageDto,
    @Request() req,
  ): Promise<EnhancedPage> {
    return await this.pagesService.update(id, dto, req.user);
  }

  @Delete(':id')
  @Permissions('pages', 'delete')
  @ApiOperation({ summary: 'Sayfayı sil' })
  @ApiResponse({
    status: 200,
    description: 'Sayfa silindi',
    type: ResponseDto,
  })
  async remove(@Param('id', ParseIntPipe) id: number, @Request() req): Promise<{ message: string }> {
    await this.pagesService.remove(id, req.user);
    return { message: 'Sayfa silindi' };
  }

  @Post(':siteId/config/initialize')
  @Permissions('pages', 'create')
  @ApiOperation({ summary: 'Config sayfasını başlat' })
  @ApiResponse({
    status: 201,
    description: 'Config sayfası oluşturuldu',
    type: ResponseDto,
  })
  async initializeConfigPage(@Param('siteId', ParseIntPipe) siteId: number, @Request() req): Promise<EnhancedPage> {
    return await this.pagesService.initializeConfigPage(siteId, req.user);
  }

  @Get(':siteId/config')
  @Permissions('pages', 'read')
  @ApiOperation({ summary: 'Config sayfasını getir' })
  @ApiQuery({ name: 'lang', required: false, type: String, description: 'Dil kodu', example: 'tr' })
  @ApiResponse({
    status: 200,
    description: 'Config sayfası detayları',
    type: ResponseDto,
  })
  async getConfigPage(
    @Param('siteId', ParseIntPipe) siteId: number,
    @Query('lang') lang: string = 'tr',
    @Request() req,
  ): Promise<EnhancedPage> {
    return await this.pagesService.findOneByType(siteId, 'siteconfig', req.user, lang);
  }

  @Patch(':id/config')
  @Permissions('pages', 'update')
  @ApiOperation({ summary: 'Config sayfasını güncelle' })
  @ApiBody({ type: UpdatePageDto })
  @ApiResponse({
    status: 200,
    description: 'Config sayfası güncellendi',
    type: ResponseDto,
  })
  async updateConfigPage(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePageDto,
    @Request() req,
  ): Promise<EnhancedPage> {
    return await this.pagesService.updateConfigPage(id, dto, req.user);
  }

  @Post(':siteId/config/sync')
  @Permissions('pages', 'update')
  @ApiOperation({ summary: 'Config sayfasını senkronize et' })
  @ApiResponse({
    status: 200,
    description: 'Config sayfası senkronize edildi',
    type: ResponseDto,
  })
  async syncConfigPage(@Param('siteId', ParseIntPipe) siteId: number, @Request() req): Promise<EnhancedPage> {
    return await this.pagesService.syncConfigPage(siteId, req.user);
  }

  @Get(':siteId/:type')
  @Permissions('pages', 'read')
  @ApiOperation({ summary: 'Belirli bir siteye ait belirli tipe sahip sayfaları listele' })
  @ApiResponse({
    status: 200,
    description: 'Tipe göre sayfa listesi',
    type: ResponseDto,
  })
  async findAllByType(
    @Param('siteId', ParseIntPipe) siteId: number,
    @Param('type') type: string,
    @Request() req,
  ): Promise<EnhancedPage[]> {
    return await this.pagesService.findAllByType(siteId, type, req.user);
  }
}