import { BaseModel, Fk, JsonColumn } from '@pollium/readable/database/models';
import { Claim, ReviewKind, ReviewState } from '@science/contracts/reviews/domain';
import { Column, Entity } from 'typeorm';

@Entity()
export default class ReviewItem extends BaseModel{
    @Fk('Pipeline', { onDelete: 'CASCADE' })
    pipelineId!: string;

    @Column({ type: 'uuid' })
    agentId!: string;

    @Column({ type: 'varchar' })
    kind!: ReviewKind;

    @Column({ type: 'text' })
    title!: string;

    @Column({ type: 'text' })
    summary!: string;

    @Column({ type: 'varchar' })
    state!: ReviewState;

    @JsonColumn()
    claims!: Claim[];

    @Column({ type: 'text', nullable: true })
    figure!: string | null;

    @Column({ type: 'text' })
    note!: string;

    @Column()
    requestedAt!: Date;
}
