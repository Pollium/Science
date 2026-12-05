import { BaseModel } from '@pollium/readable/database/models';
import { Column, Entity, Index } from 'typeorm';

@Entity()
export default class WebhookReceipt extends BaseModel{
    @Index({ unique: true })
    @Column()
    deliveryId!: string;

    @Column()
    type!: string;
}
