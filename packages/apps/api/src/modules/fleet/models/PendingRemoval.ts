import { BaseModel, Fk } from '@pollium/readable/database/models';
import { Column, Entity } from 'typeorm';

@Entity()
export default class PendingRemoval extends BaseModel{
    @Fk('Cluster', { onDelete: 'CASCADE' })
    clusterId!: string;

    @Column({ type: 'uuid' })
    workspaceId!: string;

    @Column()
    directory!: string;

    @Column()
    image!: string;
}
