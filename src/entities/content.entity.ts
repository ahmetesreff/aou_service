import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Site } from './site.entity';
import { Page } from './page.entity';

@Entity('contents')
export class Content {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  title: string;

  @Column({ type: 'jsonb' })
  content: Record<string, any>;

  @Column()
  siteId: number;

  @Column({ nullable: true })
  pageId: number;

  @Column({ default: true })
  isActive: boolean;

  @Column({ default: true })
  display: boolean;

  @Column({ default: 0 })
  order: number;

  @ManyToOne(() => Site, site => site.contents, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'siteId' })
  site: Site;

  @ManyToOne(() => Page, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'pageId' })
  page: Page;
}