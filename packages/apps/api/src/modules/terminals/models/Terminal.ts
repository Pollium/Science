import { BaseModel, Fk } from '@pollium/readable/database/models';
import { TerminalState } from '@science/contracts/terminals/domain';
import { Column, Entity, Index } from 'typeorm';

@Entity()
@Index(['labId', 'pipelineId'])
export default class Terminal extends BaseModel{
    @Fk('Lab', { onDelete: 'CASCADE' })
    labId!: string;

    @Fk('Workspace', { onDelete: 'CASCADE' })
    workspaceId!: string;

    @Column({ type: 'uuid' })
    pipelineId!: string;

    @Column({ type: 'uuid' })
    agentId!: string;

    @Column()
    title!: string;

    @Column()
    cwd!: string;

    @Column({ type: 'text' })
    command!: string;

    @Column({ type: 'varchar' })
    state!: TerminalState;

    @Column({ type: 'integer', nullable: true })
    exitCode!: number | null;

    @Column({ type: 'boolean', default: false })
    isDetached!: boolean;

    @Column()
    startedAt!: Date;
}
