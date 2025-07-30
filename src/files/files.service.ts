import { Injectable, ForbiddenException, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { File } from 'src/entities/file.entity';
import { Page } from 'src/entities/page.entity';
import { JwtUser } from 'src/types/jwt-user';
import { UserRole } from 'src/common/enums/user-role.enum';
import * as fs from 'fs';
import * as path from 'path';
import * as sharp from 'sharp';
import { IsNull, In, Like } from 'typeorm';

@Injectable()
export class FilesService {
  private readonly uploadBasePath = process.env.UPLOAD_BASE_PATH || path.join(__dirname, '..', '..', 'uploads');
  private readonly uploadPrefix = '/uploads';
  private readonly getSiteUploadPath = (siteId: number) => `${this.uploadPrefix}/site-${siteId}`;

  constructor(
    @InjectRepository(File)
    private fileRepo: Repository<File>,
    @InjectRepository(Page)
    private pageRepo: Repository<Page>,
  ) {}

  async uploadFile(file: Express.Multer.File, siteId: number, user: JwtUser, pageId?: number | null): Promise<File> {
    if (user.role !== UserRole.SUPER_ADMIN && user.siteId !== siteId) {
      throw new ForbiddenException('Yalnızca kendi sitenizin dosyalarını yükleyebilirsiniz');
    }
    if (!file) throw new BadRequestException('Dosya yüklenmedi');
    const allowedTypes = ['image/', 'application/pdf'];
    if (!allowedTypes.some(type => file.mimetype.startsWith(type))) {
      throw new BadRequestException('Yalnızca görsel veya PDF dosyalar yüklenebilir');
    }

    if (pageId) {
      const page = await this.pageRepo.findOne({ where: { id: pageId, siteId } });
      if (!page) throw new BadRequestException('Geçersiz sayfa ID’si');
    }

    const fileName = `${Date.now()}-${file.originalname}`;
    const uploadDir = path.join(this.uploadBasePath, `site-${siteId}`);
    const filePath = path.join(uploadDir, fileName);
    fs.mkdirSync(uploadDir, { recursive: true });
    fs.writeFileSync(filePath, file.buffer);

    const fileEntity = this.fileRepo.create({
      siteId,
      pageId,
      fileName: file.originalname,
      fileType: file.mimetype,
      fileUrl: fileName,
      fileSize: file.size,
      uploadedBy: user.userId,
    });

    const savedFile = await this.fileRepo.save(fileEntity);
    savedFile.fileUrl = `${this.getSiteUploadPath(siteId)}/${savedFile.fileUrl}`;
    return savedFile;
  }

  async getFilesBySite(siteId: number, user: JwtUser, pageId?: number | null, type?: string): Promise<File[]> {
    if (user.role !== UserRole.SUPER_ADMIN && user.siteId !== siteId) {
      throw new ForbiddenException('Yalnızca kendi sitenizin dosyalarını görüntüleyebilirsiniz');
    }
    const where: any = { siteId };
    if (pageId !== undefined && pageId !== null) { // typeof kontrolü kaldırdık, parse edilmiş
      where.pageId = pageId;
    }
    if (type) {
      if (type === 'img') {
        where.fileType = Like('image/%');
      } else if (type === 'pdf') {
        where.fileType = 'application/pdf';
      } // Diğer tipler için genişletilebilir, yoksa ignore
    }
    const files = await this.fileRepo.find({ where });
    return files.map((file) => ({
      ...file,
      fileUrl: `${this.getSiteUploadPath(siteId)}/${file.fileUrl}`,
    }));
  }

  async getFilesByIds(siteId: number, user: JwtUser, fileIds: number[]): Promise<File[]> {

    if (user.role !== UserRole.SUPER_ADMIN && user.siteId !== siteId) {
      throw new ForbiddenException('Yalnızca kendi sitenizin dosyalarını görüntüleyebilirsiniz');
    }

    if (!fileIds.length) {
      return [];
    }

    const files = await this.fileRepo.find({ where: { siteId, id: In(fileIds) } });

    const transformedFiles = files.map(file => ({
      ...file,
      fileUrl: `${this.getSiteUploadPath(siteId)}/${file.fileUrl}`,
    }));

    return transformedFiles;
  }

  async getGalleryFiles(siteId: number, user: JwtUser): Promise<File[]> {
    if (user.role !== UserRole.SUPER_ADMIN && user.siteId !== siteId) {
      throw new ForbiddenException('Yalnızca kendi sitenizin dosyalarını görüntüleyebilirsiniz');
    }
    const files = await this.fileRepo.find({ where: { siteId, pageId: IsNull() } });
    return files.map(file => ({
      ...file,
      fileUrl: `${this.getSiteUploadPath(siteId)}/${file.fileUrl}`,
    }));
  }

  async deleteFile(id: number, user: JwtUser): Promise<void> {
    const file = await this.fileRepo.findOne({ where: { id } });
    if (!file) throw new BadRequestException('Dosya bulunamadı');
    if (user.role !== UserRole.SUPER_ADMIN && user.siteId !== file.siteId) {
      throw new ForbiddenException('Yalnızca kendi sitenizin dosyalarını silebilirsiniz');
    }

    const filePath = path.join(this.uploadBasePath, `site-${file.siteId}`, file.fileUrl);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    await this.fileRepo.delete(id);
  }

  async cropFile(
    fileId: number,
    cropData: { x: number; y: number; width: number; height: number },
    user: JwtUser,
  ): Promise<File> {
    const file = await this.fileRepo.findOne({ where: { id: fileId } });
    if (!file) throw new NotFoundException('Dosya bulunamadı');
    if (!file.fileType.startsWith('image/')) {
      throw new BadRequestException('Yalnızca görsel dosyalar kırpılabilir');
    }
    const siteId = file.siteId;
    if (user.role !== UserRole.SUPER_ADMIN && user.siteId !== siteId) {
      throw new ForbiddenException('Yalnızca kendi sitenizin dosyalarını croplayabilirsiniz.');
    }

    const numX = Number(cropData.x);
    const numY = Number(cropData.y);
    const numWidth = Number(cropData.width);
    const numHeight = Number(cropData.height);

    if (isNaN(numX) || isNaN(numY) || isNaN(numWidth) || isNaN(numHeight)) {
      throw new BadRequestException('Crop koordinatları sayı olmalı');
    }

    // Mevcut dosya yolu
    const originalPath = path.join(this.uploadBasePath, `site-${siteId}`, file.fileUrl?.split('/')?.pop() || '');

    if (!fs.existsSync(originalPath)) {
      throw new NotFoundException('Orijinal dosya yolu bulunamadı');
    }

    let croppedBuffer: Buffer;
    try {
      const image = sharp(originalPath);
      const metadata = await image.metadata();
      if (numX < 0 || numY < 0 || numWidth <= 0 || numHeight <= 0 ||
          numX + numWidth > (metadata.width || 0) ||
          numY + numHeight > (metadata.height || 0)) {
        throw new BadRequestException(
          `Geçersiz kırpma koordinatları: x=${numX}, y=${numY}, width=${numWidth}, height=${numHeight}, image=${metadata.width}x${metadata.height}`
        );
      }
      croppedBuffer = await image
        .extract({ left: Math.floor(numX), top: Math.floor(numY), width: Math.floor(numWidth), height: Math.floor(numHeight) })
        .toBuffer();
    } catch (error) {
      throw new BadRequestException('Kırpma işlemi başarısız: ' + error.message);
    }

    const ext = path.extname(file.fileName);
    const baseName = path.basename(file.fileName, ext);
    const newFileName = `${Date.now()}-cropped-${baseName}${ext}`;
    const uploadDir = path.join(this.uploadBasePath, `site-${siteId}`);
    const newFilePath = path.join(uploadDir, newFileName);
    fs.mkdirSync(uploadDir, { recursive: true });
    fs.writeFileSync(newFilePath, croppedBuffer);

    // Yeni veritabanı kaydı
    const newFileEntity = this.fileRepo.create({
      siteId,
      pageId: file.pageId,
      fileName: newFileName,
      fileType: file.fileType,
      fileUrl: newFileName,
      fileSize: croppedBuffer.length,
      uploadedBy: user.userId,
    });

    const savedFile = await this.fileRepo.save(newFileEntity);
    savedFile.fileUrl = `${this.getSiteUploadPath(siteId)}/${savedFile.fileUrl}`;
    return savedFile;
  }
}