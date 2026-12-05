import { BaseModel, Fk } from '@pollium/readable/database/models';
import { PaperRelation } from '@science/contracts/literature/domain';
import { Column, Entity, Index } from 'typeorm';

@Entity()
@Index(['pipelineId', 'identifier'], { unique: true })
export default class Paper extends BaseModel{
    @Fk('Pipeline', { onDelete: 'CASCADE' })
    pipelineId!: string;

    @Column({ type: 'text' })
    title!: string;

    @Column({ type: 'text' })
    authors!: string;

    @Column({ type: 'text' })
    venue!: string;

    @Column({ type: 'integer', nullable: true })
    year!: number | null;

    @Column({ type: 'varchar' })
    identifier!: string;

    @Column({ type: 'varchar' })
    relation!: PaperRelation;

    @Column({ type: 'text' })
    note!: string;

    @Column({ type: 'integer' })
    position!: number;
}
