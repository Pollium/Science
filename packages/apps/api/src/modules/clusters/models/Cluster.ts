import { BaseModel, Fk, Hidden, JsonColumn } from '@pollium/readable/database/models';
import { ClusterOs, Gpu } from '@science/contracts/clusters/domain';
import { Column, Entity, Index } from 'typeorm';

@Entity()
export default class Cluster extends BaseModel{
    @Fk('Lab', { onDelete: 'CASCADE' })
    labId!: string;

    @Column()
    name!: string;

    @Column()
    host!: string;

    @Column({ type: 'varchar' })
    os!: ClusterOs;

    @Column()
    osVersion!: string;

    @Column()
    cores!: number;

    @Column()
    memoryGb!: number;

    @Column()
    diskGb!: number;

    @JsonColumn()
    gpus!: Gpu[];

    @Column()
    runtime!: string;

    @Column({ type: 'real' })
    load!: number;

    @Column({ type: 'real', nullable: true })
    memoryUsedGb!: number | null;

    @Column({ type: 'real', nullable: true })
    swapGb!: number | null;

    @Column({ type: 'real', nullable: true })
    swapUsedGb!: number | null;

    @Column({ type: 'real', nullable: true })
    diskUsedGb!: number | null;

    @Column()
    isConnected!: boolean;

    @Column()
    connectedAt!: Date;

    @Column()
    lastSeenAt!: Date;

    @Hidden()
    @Index()
    @Column({ type: 'varchar', nullable: true })
    credentialHash!: string | null;
}
