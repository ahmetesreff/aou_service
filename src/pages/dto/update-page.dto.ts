import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsString, IsInt, IsOptional } from 'class-validator';
import { CreatePageDto } from './create-page.dto';

export class UpdatePageDto extends PartialType(CreatePageDto) {
  // @ApiProperty({ example: 'anasayfa', description: 'Sayfanın benzersiz slug’ı', nullable: true })
  // @IsString()
  // @IsOptional()
  // slug?: string;

  @ApiProperty({ example: 'anasayfa-tr'})
  @IsString()
  slugTR: string;

  @ApiProperty({ example: 'homepage', required: false })
  @IsString()
  @IsOptional()
  slugEN?: string;

  @ApiProperty({ example: 'Ana Sayfa', description: 'Sayfa başlığı', nullable: true })
  @IsString()
  @IsOptional()
  title?: string;

  @ApiProperty({
    example: {
      type: "config",
      content: '<p>Hoş geldiniz</p>',
      metaTags: {
        title: 'AOU Grup - Ana Sayfa',
        description: 'Yenilikçi çözümler sunuyoruz.',
        keywords: 'aou grup, teknoloji',
      },
      customData: {
        url: 'https://example.com',
        'ld+json': {
          '@context': 'http://schema.org',
          '@type': 'LocalBusiness',
          name: 'AOU Grup',
          image: 'https://example.com/image.jpg',
          telephone: '123456789',
          email: 'info@example.com',
          address: {
            '@type': 'PostalAddress',
            streetAddress: '123 Sokak',
            addressLocality: 'İstanbul',
            addressRegion: 'Marmara',
            addressCountry: 'TR',
            postalCode: '34000'
          },
          openingHoursSpecification: {
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: {
              '@type': 'DayOfWeek',
              name: 'Pazartesi'
            }
          },
          url: 'https://example.com'
        },
      },
      seoImageId: 1,
      pageImageId: 1,
      slider: [3, 4],
      category: 'home',
      translations: {
        en: {
          title: 'Homepage',
          content: '<p>English content</p>',
          metaTags: { title: 'English Meta', description: 'Description', keywords: 'keywords' },
        },
      },
    },
    description: 'Sayfa verileri',
    nullable: true,
  })
  @IsOptional()
  data?: {
    type: string;
    content: string;
    metaTags: {
      title: string;
      description: string;
      keywords?: string;
    };
    customData?: {};
    dates?: {};
    seoImageId?: number | null;
    pageImageId?: number | null;
    category?: string;
    translations?: {
      [lang: string]: {
        title: string;
        title2: string;
        content: string;
        metaTags: { title: string; description: string; keywords?: string };
      };
    };
  };

  @ApiProperty({ example: [], description: 'Sayfa bölümleri', nullable: true })
  @IsOptional()
  sections?: { contentId: number; order: number }[];

  @ApiProperty({ example: 1, description: 'Site ID’si', nullable: true })
  @IsInt()
  @IsOptional()
  siteId?: number;

  @ApiProperty({ example: null, description: 'Üst sayfa ID’si', nullable: true })
  @IsInt()
  @IsOptional()
  parentId?: number;
}