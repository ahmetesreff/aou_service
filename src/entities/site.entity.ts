import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { Page } from './page.entity';
import { Content } from './content.entity';
import { File } from './file.entity';

@Entity('sites')
export class Site {
    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    name: string;

    @Column()
    domain: string;

    @OneToMany(() => Page, page => page.site)
    pages: Page[];

    @OneToMany(() => Content, content => content.site)
    contents: Content[];

    @OneToMany(() => File, file => file.site)
    files: File[];
}