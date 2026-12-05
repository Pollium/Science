import { BaseModel, Fk } from '@pollium/readable/database/models';
import { Column, Entity, Index } from 'typeorm';

@Entity()
export default class ProjectImport extends BaseModel{
    @Fk('Lab', { onDelete: 'CASCADE' })
    labId!: string;

    @Index({ unique: true })
    @Fk('Pipeline', { onDelete: 'CASCADE', nullable: true })
    pipelineId!: string | null;

    @Column({ type: 'text' })
    name!: string;

    @Column({ type: 'text' })
    mainFile!: string;

    @Column({ type: 'varchar', nullable: true })
    templateId!: string | null;
}
