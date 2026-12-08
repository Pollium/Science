import { BaseModel, Fk, JsonColumn } from '@pollium/readable/database/models';
import { InstalledTool } from '@science/contracts/workspaces/domain';
import { Column, Entity, Index } from 'typeorm';

@Entity()
export default class Workspace extends BaseModel{
    @Fk('Lab', { onDelete: 'CASCADE' })
    labId!: string;

    @Index()
    @Column({ type: 'uuid' })
    pipelineId!: string;

    @Fk('Cluster', { onDelete: 'RESTRICT' })
    clusterId!: string;

    @Column()
    image!: string;

    @Column()
    path!: string;

    @Column()
    editorUrl!: string;

    @Column()
    cpuLimit!: number;

    @Column()
    memoryGb!: number;

    @Column({ type: 'real', nullable: true })
    memoryUsedGb!: number | null;

    @JsonColumn()
    tools!: InstalledTool[];
}
