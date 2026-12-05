import { LoopState } from '@/modules/fleet/contracts/states';
import { LoopMessage } from '@/modules/gateways/services/llm';
import { BaseModel, Fk, JsonColumn } from '@pollium/readable/database/models';
import { Column, Entity, Index } from 'typeorm';

@Entity()
export default class AgentLoop extends BaseModel{
    @Index({ unique: true })
    @Fk('Agent', { onDelete: 'CASCADE' })
    agentId!: string;

    @Index()
    @Fk('Pipeline', { onDelete: 'CASCADE' })
    pipelineId!: string;

    @Column({ type: 'varchar' })
    state!: LoopState;

    @Column({ type: 'varchar', nullable: true })
    claimedBy!: string | null;

    @JsonColumn()
    history!: LoopMessage[];

    @Column({ type: 'text', default: '' })
    summary!: string;

    @Column({ type: 'integer', default: 0 })
    steps!: number;

    @Column({ type: 'integer', default: 0 })
    searches!: number;

    @Column({ type: 'integer', default: 0 })
    failures!: number;
}
