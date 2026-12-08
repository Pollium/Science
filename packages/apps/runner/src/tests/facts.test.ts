import { gpusOf, osVersionOf } from '@/facts';
import { runtimeLabel } from '@/runtime';
import { bytesOf, workspaceUsageOf } from '@/usage';
import { describe, expect, it } from 'vitest';

describe('machine facts', () => {
    it('names the distribution and its version from os-release', () => {
        expect(osVersionOf('PRETTY_NAME="Ubuntu 24.04.1 LTS"\nNAME="Ubuntu"\nVERSION_ID="24.04"\n')).toBe('Ubuntu 24.04');
        expect(osVersionOf('NAME="Rocky Linux"\nVERSION="9.4 (Blue Onyx)"\nVERSION_ID="9.4"\n')).toBe('Rocky Linux 9.4');
    });

    it('counts identical GPUs together from nvidia-smi', () => {
        const csv = 'NVIDIA A100-SXM4-80GB, 81920\nNVIDIA A100-SXM4-80GB, 81920\nNVIDIA RTX 4090, 24564\n';

        expect(gpusOf(csv)).toEqual([
            { model: 'NVIDIA A100-SXM4-80GB', memoryGb: 80, count: 2 },
            { model: 'NVIDIA RTX 4090', memoryGb: 24, count: 1 }
        ]);
        expect(gpusOf('')).toEqual([]);
    });

    it('names the container runtime with its version', () => {
        expect(runtimeLabel('Docker version 29.5.3, build d1c06ef\n')).toBe('Docker 29.5');
        expect(runtimeLabel('podman version 5.2.1\n')).toBe('Podman 5.2');
        expect(runtimeLabel('something else 1.0')).toBeNull();
    });

    it('reads the memory each workspace container uses from the runtime', () => {
        const stats = [
            'science-1b0e4c1e-8f2a-4d7b-9c1e-2a3b4c5d6e7f\t171.3GiB / 192GiB',
            'science-1b0e4c1e-8f2a-4d7b-9c1e-2a3b4c5d6e7f-latexmk-ab12\t300MiB / 192GiB',
            'postgres\t1.2GiB / 31GiB',
            'science-2c1f5d2f-9a3b-4e8c-8d2f-3b4c5d6e7f80\t512MB / 64GB'
        ].join('\n');

        expect(workspaceUsageOf(stats, 'science-')).toEqual([
            { workspaceId: '1b0e4c1e-8f2a-4d7b-9c1e-2a3b4c5d6e7f', memoryGb: 171.3 },
            { workspaceId: '2c1f5d2f-9a3b-4e8c-8d2f-3b4c5d6e7f80', memoryGb: 0.5 }
        ]);
        expect(bytesOf('12kB')).toBe(12_000);
        expect(bytesOf('nonsense')).toBeNull();
    });
});
