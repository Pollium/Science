import { BaseModel, Fk, JsonColumn } from '@pollium/readable/database/models';
import { ChatFile, ChatIntent, ChatRole, TurnState, WorkStep } from '@science/contracts/chats/domain';
import { Column, Entity, Index } from 'typeorm';

@Entity()
@Index(['chatId', 'position'], { unique: true })
export default class ChatTurn extends BaseModel{
    @Fk('Chat', { onDelete: 'CASCADE' })
    chatId!: string;

    @Column({ type: 'int' })
    position!: number;

    @Column({ type: 'varchar' })
    role!: ChatRole;

    @Column({ type: 'text' })
    text!: string;

    @JsonColumn()
    files!: ChatFile[];

    @Column({ type: 'varchar', nullable: true })
    intent!: ChatIntent | null;

    @JsonColumn()
    work!: WorkStep[];

    @Column({ type: 'varchar' })
    state!: TurnState;
}
