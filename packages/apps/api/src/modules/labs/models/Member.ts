import { BaseModel, Fk } from '@pollium/readable/database/models';
import { Column, Entity, Index } from 'typeorm';

export type MemberRole = 'owner' | 'researcher';

@Entity()
@Index(['labId', 'researcherId'], { unique: true })
export default class Member extends BaseModel{
    @Fk('Lab', { onDelete: 'CASCADE' })
    labId!: string;

    @Fk('Researcher', { onDelete: 'CASCADE' })
    researcherId!: string;

    @Column({ type: 'varchar' })
    role!: MemberRole;
}
