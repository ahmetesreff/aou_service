import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  UseGuards,
  Request,
  ParseIntPipe,
  UseInterceptors,
  UploadedFile,
  UploadedFiles,
  Query,
  BadRequestException,
  Body,
} from '@nestjs/common';
import { FilesService } from './files.service';
import { AuthGuard } from '@nestjs/passport';
import { Permissions, PermissionGuard } from 'src/permission/permission.guard';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiConsumes, ApiQuery } from '@nestjs/swagger';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';

@ApiTags('Files')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), PermissionGuard)
@Controller('files')
export class FilesController {
  constructor(private filesService: FilesService) {}

  @Post('upload/:siteId')
  @Permissions('files', 'create')
  @ApiConsumes('multipart/form-data')
  @ApiQuery({ name: 'pageId', required: false, type: Number })
  @UseInterceptors(FileInterceptor('file', {
    limits: {
      fileSize: 10 * 1024 * 1024,
    },
    fileFilter: (req, file, cb) => {
      const allowedTypes = ['image/', 'application/pdf'];
      if (!allowedTypes.some(type => file.mimetype.startsWith(type))) {
        return cb(new Error('Yalnızca görsel veya PDF dosyalar yüklenebilir'), false);
      }
      cb(null, true);
    },
  }))
  async uploadFile(
    @UploadedFile() file: Express.Multer.File,
    @Param('siteId', ParseIntPipe) siteId: number,
    @Query('pageId') pageId: string,
    @Request() req,
  ) {
    const parsedPageId = pageId === 'null' || pageId === undefined ? null : parseInt(pageId);
    if (parsedPageId !== null && isNaN(parsedPageId)) {
      throw new BadRequestException('Geçersiz sayfa ID’si');
    }
    return this.filesService.uploadFile(file, siteId, req.user, parsedPageId);
  }

  @Post('upload/bulk/:siteId')
  @Permissions('files', 'create')
  @ApiConsumes('multipart/form-data')
  @ApiQuery({ name: 'pageId', required: false, type: Number })
  @UseInterceptors(FilesInterceptor('files', 10, {
    limits: {
      fileSize: 10 * 1024 * 1024, // Max 10MB
    },
    fileFilter: (req, file, cb) => {
      const allowedTypes = ['image/', 'application/pdf'];
      if (!allowedTypes.some(type => file.mimetype.startsWith(type))) {
        return cb(new Error('Yalnızca görsel veya PDF dosyalar yüklenebilir'), false);
      }
      cb(null, true);
    },
  }))
  async uploadFiles(
    @UploadedFiles() files: Array<Express.Multer.File>,
    @Param('siteId', ParseIntPipe) siteId: number,
    @Query('pageId') pageId: string,
    @Request() req,
  ) {
    console.log('uploadFiles: Gelen dosyalar:', files.map((f) => f.originalname));
    if (!files || !files.length) {
      throw new BadRequestException('Dosya yüklenmedi');
    }
    const parsedPageId = pageId === 'null' || pageId === undefined ? null : parseInt(pageId);
    if (parsedPageId !== null && isNaN(parsedPageId)) {
      throw new BadRequestException('Geçersiz sayfa ID’si');
    }
    return Promise.all(files.map((file) => this.filesService.uploadFile(file, siteId, req.user, parsedPageId)));
  }

  @Get('site/:siteId')
  @Permissions('files', 'read')
  @ApiQuery({ name: 'pageId', required: false, type: Number })
  @ApiQuery({ name: 'type', required: false, type: String })
  async getFilesBySite(
    @Param('siteId', ParseIntPipe) siteId: number,
    @Query('pageId') pageId: string,
    @Request() req,
    @Query('type') type?: string,
  ) {
    const parsedPageId = pageId === 'null' || pageId === undefined ? null : parseInt(pageId);
    console.log(parsedPageId);
    if (parsedPageId !== null && isNaN(parsedPageId)) {
      throw new BadRequestException('Geçersiz sayfa ID’si');
    }
    return this.filesService.getFilesBySite(siteId, req.user, parsedPageId, type);
  }

  @Delete(':id')
  @Permissions('files', 'delete')
  @ApiOperation({ summary: 'Dosyayı sil' })
  async deleteFile(@Param('id', ParseIntPipe) id: number, @Request() req) {
    await this.filesService.deleteFile(id, req.user);
    return { message: 'Dosya silindi' };
  }

  @UseGuards(PermissionGuard)
  @Permissions('files', 'create')
  @Post('crop/:fileId')
  async cropFile(
    @Param('fileId', ParseIntPipe) fileId: number,
    @Body() cropData: { x: number; y: number; width: number; height: number },
    @Request() req,
  ) {
    return this.filesService.cropFile(fileId, cropData, req.user);
  }
}