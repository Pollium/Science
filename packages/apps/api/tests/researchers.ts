import { request } from '@pollium/readable/testing/request';
import { labRoutes } from '@science/contracts/labs/routes';
import { FastifyInstance } from 'fastify';

export interface SignedIn{
    researcherId: string;
    labId: string;
}

export const signIn = async (app: FastifyInstance, email: string): Promise<SignedIn> => {
    const { token } = (await request(app, labRoutes.signIn, { body: { email, name: email } })).data();
    const me = (await request(app, labRoutes.me, { headers: { authorization: `Bearer ${token}` } })).data();

    return { researcherId: me.researcher.id, labId: me.lab.id };
};
