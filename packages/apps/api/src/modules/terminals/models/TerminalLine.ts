import { BaseModel, Fk } from '@pollium/readable/database/models';
import { LineTone } from '@science/contracts/terminals/domain';
import { Column, Entity, Index } from 'typeorm';

@Entity()
@Index(['terminalId', 'seq'], { unique: true })
export default class TerminalLine extends BaseModel{
    @Fk('Terminal', { onDelete: 'CASCADE' })
    terminalId!: string;

    @Column()
    seq!: number;

    @Column({ type: 'text' })
    text!: string;

    @Column({ type: 'varchar' })
    tone!: LineTone;
}
