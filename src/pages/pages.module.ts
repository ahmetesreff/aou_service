import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PagesService } from './pages.service';
import { PagesController } from './pages.controller';
import { Page } from '../entities/page.entity';
import { Site } from '../entities/site.entity';
import { Content } from '../entities/content.entity';
import { PermissionModule } from '../permission/permission.module';
import { FilesModule } from '../files/files.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Page, Content, Site]),
    PermissionModule,
    forwardRef(() => FilesModule),
  ],
  controllers: [PagesController],
  providers: [PagesService],
  exports: [PagesService, TypeOrmModule],
})
export class PagesModule {}