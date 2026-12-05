import { BaseModel, Fk } from '@pollium/readable/database/models';
import { Column, Entity, Index } from 'typeorm';

@Entity()
@Index(['labId'], { unique: true })
export default class LabSettings extends BaseModel{
    @Fk('Lab', { onDelete: 'CASCADE' })
    labId!: string;

    @Column()
    blocksProse!: boolean;

    @Column()
    blocksFigures!: boolean;

    @Column()
    signsBundle!: boolean;

    @Column({ type: 'varchar', nullable: true })
    defaultTemplateId!: string | null;
}
