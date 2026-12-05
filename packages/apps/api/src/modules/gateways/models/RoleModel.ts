import { BaseModel, Fk } from '@pollium/readable/database/models';
import { AgentRole } from '@science/contracts/agents/domain';
import { Column, Entity, Index } from 'typeorm';

@Entity()
@Index(['labId', 'role'], { unique: true })
export default class RoleModel extends BaseModel{
    @Fk('Lab', { onDelete: 'CASCADE' })
    labId!: string;

    @Column({ type: 'varchar' })
    role!: AgentRole;

    @Column()
    model!: string;
}
