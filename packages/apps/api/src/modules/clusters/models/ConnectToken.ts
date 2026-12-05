import { BaseModel, Fk, Hidden } from '@pollium/readable/database/models';
import { Column, Entity, Index } from 'typeorm';

@Entity()
export default class ConnectToken extends BaseModel{
    @Fk('Lab', { onDelete: 'CASCADE' })
    labId!: string;

    @Hidden()
    @Index({ unique: true })
    @Column()
    tokenHash!: string;

    @Column()
    expiresAt!: Date;

    @Column()
    isUsed!: boolean;

    @Fk('Cluster', { onDelete: 'SET NULL', nullable: true })
    clusterId!: string | null;
}
