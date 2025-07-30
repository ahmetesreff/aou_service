import { ApiProperty } from '@nestjs/swagger';

export class EnhancedPageResponse {
  @ApiProperty({ type: Number, example: 26 })
  id: number;

  @ApiProperty({ type: String, example: 'slug-tr-tr' })
  slug: string;

  @ApiProperty({ type: String, example: 'config-tr' })
  title: string;

  @ApiProperty({
    type: 'object',
    properties: {
      type: { type: 'string', example: 'siteconfig' },
      content: { type: 'string', example: '<p><strong>selam ckeeditor</strong></p>' },
      metaTags: {
        type: 'object',
        additionalProperties: true,
        example: { title: 'AOU Grup', description: 'Yenilikçi çözümler' },
      },
      category: { type: 'string', example: 'home', nullable: true },
      seoImageId: { type: 'number', example: 123, nullable: true },
      pageImageId: { type: 'number', example: 124, nullable: true },
      seoImage: {
        type: 'object',
        nullable: true,
        properties: {
          url: { type: 'string', example: '/Uploads/site-1/123.jpg' },
          alt: { type: 'string', example: 'seo.jpg' },
        },
      },
      pageImage: {
        type: 'object',
        nullable: true,
        properties: {
          url: { type: 'string', example: '/Uploads/site-1/124.jpg' },
          alt: { type: 'string', example: 'page.jpg' },
        },
      },
      slider: {
        type: 'array',
        items: { type: 'number' },
        example: [125, 126],
      },
      sliderDetails: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            id: { type: 'number', example: 125 },
            url: { type: 'string', example: '/Uploads/site-1/125.jpg' },
            alt: { type: 'string', example: 'slide1.jpg' },
          },
        },
      },
      slugTR: { type: 'string', example: 'slug-tr-tr', nullable: true },
      translations: {
        type: 'object',
        additionalProperties: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            slug: { type: 'string' },
            content: { type: 'string' },
            metaTags: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                description: { type: 'string' },
                keywords: { type: 'string', nullable: true },
              },
            },
          },
        },
      },
      customData: {
        type: 'object',
        nullable: true,
        additionalProperties: true,
        example: {
          'ld+json': { '@context': 'https://schema.org', '@type': 'Organization' },
          contact: { phone: '+90 123 456 7890' },
        },
      },
    },
  })
  data: {
    type: string;
    content: string;
    metaTags: Record<string, any>;
    category?: string;
    seoImageId?: number | null;
    pageImageId?: number | null;
    seoImage?: { url: string; alt: string } | null;
    pageImage?: { url: string; alt: string } | null;
    slider?: number[];
    sliderDetails?: { id: number; url: string; alt: string }[];
    slugTR?: string;
    translations?: Record<string, any>;
    customData?: Record<string, any>;
  };

  @ApiProperty({
    type: 'array',
    items: {
      type: 'object',
      properties: {
        contentId: { type: 'number' },
        order: { type: 'number' },
      },
    },
  })
  sections: { contentId?: number; order: number }[];

  @ApiProperty({ type: Number, example: 1 })
  siteId: number;

  @ApiProperty({ type: Number, nullable: true, example: null })
  parentId: number | null;
}

export class DeleteResponse {
  @ApiProperty({ type: String, example: 'Sayfa silindi' })
  message: string;
}

export class MultipleChildrenResponse {
  @ApiProperty({ type: Number, example: 1 })
  pageId: number;

  @ApiProperty({ type: () => [EnhancedPageResponse], description: 'Children' })
  children: EnhancedPageResponse[];
}