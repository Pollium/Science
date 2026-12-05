import { request } from '@pollium/readable/testing/request';
import { PROJECT_FIELD, projectRoutes } from '@science/contracts/projects/routes';
import { FastifyInstance } from 'fastify';
import { ZipOptions, Zippable, zipSync } from 'fflate';

const UNIX = 3;
const MODE_SHIFT = 16;

export const SYMLINK = 0o120777;
export const FIFO = 0o010644;

export const REVTEX_MAIN = '\\documentclass[aps,prb,reprint]{revtex4-2}\n\\usepackage{graphicx}\n\\graphicspath{{../figures/}}\n\\begin{document}\n\\input{sections/results}\n\\bibliography{references}\n\\end{document}\n';

export const text = (value: string): Uint8Array => new TextEncoder().encode(value);

export const zipOf = (files: Zippable): Uint8Array => zipSync(files);

export const special = (mode: number, bytes: Uint8Array): [Uint8Array, ZipOptions] => [bytes, { os: UNIX, attrs: mode << MODE_SHIFT }];

export const uploaded = (app: FastifyInstance, as: string | undefined, archive: Uint8Array, filename: string) => {
    const form = new FormData();
    form.append(PROJECT_FIELD, new Blob([new Uint8Array(archive)]), filename);

    return request(app, projectRoutes.upload, { as, body: form });
};
