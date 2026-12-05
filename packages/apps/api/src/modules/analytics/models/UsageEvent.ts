import { BaseModel, Fk } from '@pollium/readable/database/models';
import { UsageMetric } from '@science/contracts/analytics/domain';
import { Column, Entity, Index } from 'typeorm';

@Entity()
@Index(['labId', 'metric', 'at'])
export default class UsageEvent extends BaseModel{
    @Fk('Lab', { onDelete: 'CASCADE' })
    labId!: string;

    @Column({ type: 'uuid', nullable: true })
    pipelineId!: string | null;

    @Column({ type: 'uuid', nullable: true })
    gatewayId!: string | null;

    @Column({ type: 'varchar' })
    metric!: UsageMetric;

    @Column({ type: 'double precision' })
    amount!: number;

    @Column()
    at!: Date;
}
