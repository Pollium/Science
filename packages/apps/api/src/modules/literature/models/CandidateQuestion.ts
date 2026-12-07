import { BaseModel, Fk, JsonColumn } from '@pollium/readable/database/models';
import { NoveltyDossier, QuestionVerdict } from '@science/contracts/literature/domain';
import { Column, Entity } from 'typeorm';

@Entity()
export default class CandidateQuestion extends BaseModel{
    @Fk('Pipeline', { onDelete: 'CASCADE' })
    pipelineId!: string;

    @Column({ type: 'text', default: '' })
    headline!: string;

    @Column({ type: 'text' })
    text!: string;

    @Column({ type: 'varchar' })
    verdict!: QuestionVerdict;

    @Column({ type: 'text' })
    evidence!: string;

    @Column({ type: 'integer' })
    papersRead!: number;

    @Column({ type: 'boolean' })
    isChosen!: boolean;

    @JsonColumn()
    dossier!: NoveltyDossier;

    @Column({ type: 'integer' })
    position!: number;
}
