import { RunState } from '@/modules/fleet/contracts/states';
import { BaseModel, Fk, JsonColumn } from '@pollium/readable/database/models';
import { Limits } from '@science/contracts/pipelines/domain';
import { Column, Entity, Index } from 'typeorm';

@Entity()
export default class FleetRun extends BaseModel{
    @Index({ unique: true })
    @Fk('Pipeline', { onDelete: 'CASCADE' })
    pipelineId!: string;

    @Column({ type: 'uuid' })
    labId!: string;

    @Column({ type: 'varchar' })
    state!: RunState;

    @Column({ type: 'varchar', nullable: true })
    claimedBy!: string | null;

    @JsonColumn()
    firstLimits!: Limits;

    @Column({ type: 'boolean', default: false })
    isNudged!: boolean;

    @Column({ type: 'boolean', default: false })
    resumesAfterMove!: boolean;
}
