import { StagePosition } from '@/modules/pipelines/services/stages';
import { BaseModel, Fk, JsonColumn } from '@pollium/readable/database/models';
import { Checkpoints, ImportedProject, Limits, PipelineKind, PipelineStatus } from '@science/contracts/pipelines/domain';
import { Column, Entity } from 'typeorm';

@Entity()
export default class Pipeline extends BaseModel{
    @Fk('Lab', { onDelete: 'CASCADE' })
    labId!: string;

    @Column({ type: 'varchar' })
    kind!: PipelineKind;

    @Column({ type: 'text' })
    title!: string;

    @Column({ type: 'text', default: '' })
    headline!: string;

    @Column({ type: 'text' })
    question!: string;

    @Column({ type: 'text' })
    area!: string;

    @Column({ type: 'varchar' })
    status!: PipelineStatus;

    @Column({ type: 'varchar', nullable: true })
    pausedFrom!: PipelineStatus | null;

    @Column({ type: 'varchar' })
    stage!: StagePosition;

    @JsonColumn()
    lanes!: string[];

    @Column({ type: 'varchar', nullable: true })
    templateId!: string | null;

    @Column({ type: 'uuid' })
    clusterId!: string;

    @Column({ type: 'uuid' })
    gatewayId!: string;

    @Column({ type: 'uuid', nullable: true })
    movingTo!: string | null;

    @Column({ type: 'uuid', nullable: true })
    workspaceId!: string | null;

    @Column({ type: 'integer', default: 0 })
    tokens!: number;

    @Column({ type: 'float', default: 0 })
    costUsd!: number;

    @Column({ type: 'float', default: 0 })
    computeHours!: number;

    @JsonColumn()
    limits!: Limits;

    @JsonColumn()
    checks!: Checkpoints;

    @Column({ type: 'boolean', default: false })
    autopilot!: boolean;

    @JsonColumn({ nullable: true })
    project!: ImportedProject | null;

    @Fk('Chat', { onDelete: 'SET NULL', nullable: true })
    chatId!: string | null;
}
