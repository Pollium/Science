import { BaseModel, Fk } from '@pollium/readable/database/models';
import { MessageKind } from '@science/contracts/agents/domain';
import { Column, Entity } from 'typeorm';

@Entity()
export default class AgentMessage extends BaseModel{
    @Fk('Pipeline', { onDelete: 'CASCADE' })
    pipelineId!: string;

    @Column({ type: 'varchar' })
    fromId!: string;

    @Column({ type: 'varchar' })
    toId!: string;

    @Column({ type: 'varchar' })
    kind!: MessageKind;

    @Column({ type: 'text' })
    body!: string;

    @Column()
    at!: Date;
}
