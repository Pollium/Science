import { seedSample } from '@/modules/sample/services/sample';

export const LAB_NAME = 'Research lab';

export const seedOpenedLab = async (labId: string): Promise<void> => {
    if(process.env.SCIENCE_SAMPLE === 'true') await seedSample(labId);
};
