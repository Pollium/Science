import { BaseModel, Fk, JsonColumn } from '@pollium/readable/database/models';
import { PipelineDraft } from '@science/contracts/chats/domain';
import { Column, Entity, Index } from 'typeorm';

@Entity()
@Index(['labId', 'researcherId'])
export default class Chat extends BaseModel{
    @Fk('Lab', { onDelete: 'CASCADE' })
    labId!: string;

    @Fk('Researcher', { onDelete: 'CASCADE' })
    researcherId!: string;

    @Column()
    title!: string;

    @Column()
    model!: string;

    @JsonColumn({ nullable: true })
    draft!: PipelineDraft | null;
}
