import { BaseModel } from '@pollium/readable/database/models';
import { Column, Entity, Index } from 'typeorm';

@Entity()
export default class Researcher extends BaseModel{
    @Index()
    @Column()
    email!: string;

    @Column()
    name!: string;
}
