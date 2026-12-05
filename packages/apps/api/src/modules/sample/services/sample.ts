import { seedChats } from '@/modules/sample/services/seeds/chats';
import { seedConfig } from '@/modules/sample/services/seeds/config';
import { seedMachines } from '@/modules/sample/services/seeds/machines';
import { seedPipelines } from '@/modules/sample/services/seeds/pipelines';
import { seedTerminals } from '@/modules/sample/services/seeds/terminals';

const SEEDS = [seedConfig, seedMachines, seedPipelines, seedTerminals, seedChats];

export const seedSample = async (labId: string): Promise<void> => {
    for(const seed of SEEDS) await seed(labId);
};
