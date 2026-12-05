import { signIn } from '@/modules/clusters/tests/support';
import { sampleId } from '@/modules/sample/services/sample-id';
import { seedMachines } from '@/modules/sample/services/seeds/machines';
import { seedTerminals } from '@/modules/sample/services/seeds/terminals';
import { useApp } from '@tests/app';
import { request } from '@pollium/readable/testing/request';
import { terminalRoutes } from '@science/contracts/terminals/routes';
import { describe, expect, it } from 'vitest';

describe('the sample terminals', () => {
    const ctx = useApp();

    it('seeds the agents\' terminals under their sample keys, with their output', async () => {
        const ada = await signIn(ctx.app, 'ada@lab.test');
        await seedMachines(ada.labId);
        await seedTerminals(ada.labId);
        const listed = (await request(ctx.app, terminalRoutes.list, { headers: ada.headers, params: { id: sampleId(ada.labId, 'pipeline:ptm-thermal') } })).data();
        const failed = listed.find((terminal) => terminal.id === sampleId(ada.labId, 'terminal:ptm-lammps-095'));

        expect(listed).toHaveLength(8);
        expect(listed.filter((terminal) => terminal.state === 'running' || terminal.state === 'idle')).toHaveLength(4);
        expect(failed?.agentId).toBe(sampleId(ada.labId, 'agent:ptm-thermal:exp-2'));
        expect(failed?.lines.at(-3)).toEqual({ text: 'ERROR: Lost atoms: original 64000 current 63991 (src/thermo.cpp:488)', tone: 'error' });
        expect(failed?.lines.at(-1)?.text).toBe('Process exited with code 1 after 1h 04m');
    });
});
