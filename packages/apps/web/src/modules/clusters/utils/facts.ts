import { Gpu, MachineFacts } from '@science/contracts/clusters/domain';

export const gpuList = (gpus: Gpu[]): string => gpus.map((gpu) => `${gpu.count}× ${gpu.model}`).join(', ');

export const factsLine = (facts: MachineFacts): string => [
    facts.osVersion,
    `${facts.cores} cores`,
    `${facts.memoryGb} GB`,
    facts.gpus.length === 0 ? 'no GPU' : gpuList(facts.gpus),
    facts.runtime
].join(' · ');
