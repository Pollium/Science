import { gpusOf, osVersionOf } from '@/facts';
import { runtimeLabel } from '@/runtime';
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
});
