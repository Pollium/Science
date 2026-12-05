import { BaseModel, Fk } from '@pollium/readable/database/models';
import { Column, Entity, Index } from 'typeorm';

@Entity()
@Index(['agentId', 'isRead'])
export default class AgentNote extends BaseModel{
    @Fk('Agent', { onDelete: 'CASCADE' })
    agentId!: string;

    @Column({ type: 'text' })
    text!: string;

    @Column({ type: 'boolean', default: false })
    isRead!: boolean;
}
