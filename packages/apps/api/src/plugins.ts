import multipart from '@fastify/multipart';
import { ARCHIVE_BYTES } from '@science/contracts/projects/limits';
import { FastifyInstance } from 'fastify';

export const plugins = async (app: FastifyInstance) => {
    await app.register(multipart, { limits: { fileSize: ARCHIVE_BYTES } });
};
