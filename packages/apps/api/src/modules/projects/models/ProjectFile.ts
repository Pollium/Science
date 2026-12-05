import { BaseModel, Fk } from '@pollium/readable/database/models';
import { dialectOf } from '@pollium/readable/database/dialect';
import { Column, Entity } from 'typeorm';

const BYTES = dialectOf(process.env.DATABASE_URL) === 'sqlite' ? 'blob' : 'bytea';

@Entity()
export default class ProjectFile extends BaseModel{
    @Fk('ProjectImport', { onDelete: 'CASCADE' })
    importId!: string;

    @Column({ type: 'text' })
    path!: string;

    @Column({ type: BYTES })
    bytes!: Buffer;
}
