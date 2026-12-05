import { MachineFacts } from '@science/contracts/clusters/domain';

export const FACTS: MachineFacts = {
    host: 'lab-laptop',
    os: 'linux',
    osVersion: 'Ubuntu 24.04',
    cores: 16,
    memoryGb: 32,
    diskGb: 1_000,
    gpus: [],
    runtime: 'Docker 29.5'
};
