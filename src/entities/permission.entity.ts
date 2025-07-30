import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm';

@Entity('permissions')
export class Permission {
    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    role: string; // 'super_admin', 'site_admin', 'editor'

    @Column()
    resource: string; // e.g., 'sites', 'pages', 'users'

    @Column()
    action: string; // e.g., 'create', 'read', 'update', 'delete'

    @Column()
    siteId: number;
}