import Cluster from '@/modules/clusters/models/Cluster';
import { hashOf } from '@/modules/clusters/services/secrets';
import { sampleId } from '@/modules/sample/services/sample-id';
import { seedMachines } from '@/modules/sample/services/seeds/machines';
import { seedPipelines } from '@/modules/sample/services/seeds/pipelines';
import { signIn } from '@/modules/clusters/tests/support';
import Workspace from '@/modules/workspaces/models/Workspace';
import { useApp } from '@tests/app';
import { request } from '@pollium/readable/testing/request';
import { clusterRoutes } from '@science/contracts/clusters/routes';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

describe('the sample machines', () => {
    const ctx = useApp();

    afterEach(() => {
        vi.unstubAllEnvs();
    });

    it('seeds the sample clusters and workspaces under their sample keys', async () => {
        const ada = await signIn(ctx.app, 'ada@lab.test');
        await seedMachines(ada.labId);
        await seedPipelines(ada.labId);
        const listed = (await request(ctx.app, clusterRoutes.list, { headers: ada.headers })).data();
        const office = listed.find((cluster) => cluster.id === sampleId(ada.labId, 'cluster:ws-office'));
        const ptm = await Workspace.findOneByOrFail({ id: sampleId(ada.labId, 'workspace:ws-ptm') });

        expect(listed.map((cluster) => cluster.name).toSorted()).toEqual(['Analysis PC', 'Lab server', 'MacBook Pro', 'Office workstation']);
        expect(office?.workloads.map((workload) => workload.workspaceId).toSorted()).toEqual([sampleId(ada.labId, 'workspace:ws-ptm'), sampleId(ada.labId, 'workspace:ws-wre')].toSorted());
        expect(ptm.pipelineId).toBe(sampleId(ada.labId, 'pipeline:ptm-thermal'));
        expect(ptm.image).toBe('science-workspace:dev');
        expect(existsSync(join(ptm.path, 'paper/main.tex'))).toBe(true);
        expect(await Workspace.countBy({ labId: ada.labId })).toBe(5);
    });

    it('lets the local runner in with the dev credential, and no other cluster', async () => {
        vi.stubEnv('RUNNER_CREDENTIAL', 'scr_dev-credential');
        const ada = await signIn(ctx.app, 'ada@lab.test');
        await seedMachines(ada.labId);
        const holders = await Cluster.findBy({ credentialHash: hashOf('scr_dev-credential') });

        expect(holders.map((cluster) => cluster.id)).toEqual([sampleId(ada.labId, 'cluster:ws-office')]);
    });
});
