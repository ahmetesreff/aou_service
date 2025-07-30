import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from "typeorm";
import { Site } from './site.entity';
import { User } from "./user.entity";
import { Page } from './page.entity';

@Entity('files')
export class File {

    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    siteId: number;

    @Column({ nullable: true })
    pageId: number | null;

    @Column()
    fileName: string;

    @Column()
    fileType: string;

    @Column()
    fileUrl: string;

    @Column()
    fileSize: number;

    @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
    uploadedAt: Date;

    @Column({ nullable: true})
    uploadedBy: number;

    @ManyToOne(() => Site, site => site.files, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'siteId' })
    site: Site;

    @ManyToOne(() => Page, { onDelete: 'SET NULL', nullable: true })
    @JoinColumn({ name: 'pageId' })
    page: Page;

    @ManyToOne(() => User, { onDelete: 'SET NULL' })
    @JoinColumn({ name: 'uploadedBy' })
    user: User;
}