import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsInt, IsOptional, IsDateString } from 'class-validator';

export class CreatePageDto {
  @ApiProperty({ example: 'Ana Sayfa' })
  @IsString()
  title: string;

  @ApiProperty({ example: 'anasayfa-tr'})
  @IsString()
  slugTR: string;

  @ApiProperty({
    example: {
      type: "config",
      content: '<p>Hoş geldiniz</p>',
      metaTags: { title: 'AOU Grup', description: 'Yenilikçi çözümler', keywords: 'aou grup' },
      customData: {},
      date1: '2025-07-09',
      date2: '2025-07-10',
      category: 'home',
      seoImageId: 1,
      pageImageId: 1,
      slider: [3, 4],
      translations: {
        en: {
          title: 'Homepage',
          content: '<p>English content</p>',
          metaTags: { title: 'English Meta', description: 'Description', keywords: 'keywords' },
        },
      },
    },
  })
  data: {
    type?: string;
    content?: string;
    metaTags: { title: string; description: string; keywords?: string };
    customData?: {};
    dates?: {};
    category?: string;
    seoImageId?: number | null;
    pageImageId?: number | null;
    translations?: {
      [lang: string]: {
        title: string;
        content: string;
        metaTags: { title: string; description: string; keywords?: string };
      };
    };
  };

  @ApiProperty({ example: [] })
  sections: { contentId: number; order: number }[];

  @ApiProperty({ example: 1 })
  @IsInt()
  siteId: number;

  @ApiProperty({ example: null, nullable: true })
  @IsInt()
  @IsOptional()
  parentId?: number;
}