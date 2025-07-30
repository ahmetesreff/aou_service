import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm';

@Entity('users')
export class User {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ unique: true})
    email: string;

    @Column()
    password: string;

    @Column()
    role: string; // 'super_admin', 'site_admin', 'editor'

    @Column({ nullable: true })
    siteId: number;
}