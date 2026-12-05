import { BaseModel, Fk } from '@pollium/readable/database/models';
import { AgentRole, AgentStatus } from '@science/contracts/agents/domain';
import { Column, Entity } from 'typeorm';

@Entity()
export default class Agent extends BaseModel{
    @Fk('Pipeline', { onDelete: 'CASCADE' })
    pipelineId!: string;

    @Column({ type: 'varchar' })
    role!: AgentRole;

    @Column({ type: 'varchar' })
    name!: string;

    @Column({ type: 'varchar' })
    model!: string;

    @Column({ type: 'varchar' })
    status!: AgentStatus;

    @Column({ type: 'text' })
    task!: string;

    @Column({ type: 'integer', default: 0 })
    tokens!: number;

    @Column({ type: 'integer' })
    lane!: number;

    @Column({ type: 'integer' })
    row!: number;
}
