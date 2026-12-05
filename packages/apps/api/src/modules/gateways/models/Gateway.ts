import { BaseModel, Fk, Hidden, JsonColumn } from '@pollium/readable/database/models';
import { GatewayEndpoint } from '@science/contracts/gateways/domain';
import { Column, Entity, Index } from 'typeorm';

@Entity()
@Index(['labId', 'isDefault'])
export default class Gateway extends BaseModel{
    @Fk('Lab', { onDelete: 'CASCADE' })
    labId!: string;

    @Column()
    name!: string;

    @Column()
    baseUrl!: string;

    @Hidden()
    @Column({ type: 'text', nullable: true })
    encryptedKey!: string | null;

    @Column()
    keyHint!: string;

    @Column({ default: false })
    isDefault!: boolean;

    @JsonColumn()
    endpoints!: GatewayEndpoint[];

    @JsonColumn()
    models!: string[];
}
