import { BaseModel, Fk, JsonColumn } from '@pollium/readable/database/models';
import { DraftFigure, DraftSection } from '@science/contracts/papers/domain';
import { Column, Entity, Index } from 'typeorm';

@Entity()
export default class PaperDraft extends BaseModel{
    @Index({ unique: true })
    @Fk('Pipeline', { onDelete: 'CASCADE' })
    pipelineId!: string;

    @Column({ type: 'text' })
    title!: string;

    @Column({ type: 'text' })
    authors!: string;

    @Column({ type: 'text' })
    abstract!: string;

    @JsonColumn()
    sections!: DraftSection[];

    @JsonColumn()
    figures!: DraftFigure[];

    @Column({ type: 'integer' })
    words!: number;

    @Column({ type: 'integer' })
    pages!: number;
}
