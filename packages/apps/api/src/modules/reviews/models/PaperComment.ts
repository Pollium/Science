import { BaseModel, Fk } from '@pollium/readable/database/models';
import { CommentAuthor, CommentDecision } from '@science/contracts/reviews/domain';
import { Column, Entity } from 'typeorm';

@Entity()
export default class PaperComment extends BaseModel{
    @Fk('Pipeline', { onDelete: 'CASCADE' })
    pipelineId!: string;

    @Column({ type: 'varchar' })
    author!: CommentAuthor;

    @Column({ type: 'varchar' })
    file!: string;

    @Column({ type: 'integer' })
    from!: number;

    @Column({ type: 'integer' })
    to!: number;

    @Column({ type: 'text' })
    body!: string;

    @Column({ type: 'text' })
    proposal!: string;

    @Column({ type: 'boolean' })
    isRewrite!: boolean;

    @Column({ type: 'varchar' })
    decision!: CommentDecision;

    @Column({ type: 'integer' })
    position!: number;
}
