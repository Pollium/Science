import { BaseModel } from '@pollium/readable/database/models';
import { Column, Entity } from 'typeorm';

@Entity()
export default class Lab extends BaseModel{
    @Column()
    name!: string;
}
