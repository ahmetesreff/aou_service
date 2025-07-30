import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FilesService } from './files.service';
import { FilesController } from './files.controller';
import { File } from '../entities/file.entity';
import { PermissionModule } from 'src/permission/permission.module';
import { PagesModule } from 'src/pages/pages.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([File]),
    PermissionModule,
    forwardRef(() => PagesModule),
  ],
  providers: [FilesService],
  controllers: [FilesController],
  exports: [FilesService, TypeOrmModule],
})
export class FilesModule {}