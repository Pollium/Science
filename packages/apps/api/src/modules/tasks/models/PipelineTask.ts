import { BaseModel, Fk } from '@pollium/readable/database/models';
import { TaskState } from '@science/contracts/tasks/domain';
import { Column, Entity } from 'typeorm';

@Entity()
export default class PipelineTask extends BaseModel{
    @Fk('Pipeline', { onDelete: 'CASCADE' })
    pipelineId!: string;

    @Column({ type: 'text' })
    title!: string;

    @Column({ type: 'varchar' })
    state!: TaskState;

    @Column({ type: 'varchar', nullable: true })
    ownerId!: string | null;

    @Column({ type: 'varchar' })
    addedById!: string;

    @Column()
    addedAt!: Date;

    @Column({ type: 'text' })
    note!: string;

    @Column({ type: 'integer' })
    position!: number;
}
