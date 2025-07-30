import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn } from 'typeorm';
import { Site } from './site.entity';

@Entity('pages')
export class Page {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true})
  slug: string;

  @Column({ unique: true})
  slugTR: string;
  
  @Column({ unique: true, nullable: true, default: null })
  slugEN?: string;

  @Column()
  title: string;

  @Column('jsonb')
  data: {
    type: string;
    content: string;
    metaTags: Record<string, any>;
    hierarchy?: {};
    customData: {};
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

  @Column({ type: 'jsonb', default: [] })
  sections: { contentId: number; order: number }[];

  @Column()
  siteId: number;

  @ManyToOne(() => Site, site => site.pages, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'siteId' })
  site: Site;

  @Column({ nullable: true })
  parentId: number;

  @ManyToOne(() => Page, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'parentId' })
  parent: Page;

  @CreateDateColumn()
  createdAt: Date;
}