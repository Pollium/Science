import { seedChats } from '@/modules/sample/services/seeds/chats';
import { seedConfig } from '@/modules/sample/services/seeds/config';
import { seedMachines } from '@/modules/sample/services/seeds/machines';
import { seedPipelines } from '@/modules/sample/services/seeds/pipelines';

const SEEDS = [seedConfig, seedMachines, seedPipelines, seedChats];

export const seedSample = async (labId: string): Promise<void> => {
    for(const seed of SEEDS) await seed(labId);
};
