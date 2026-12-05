import ProjectImport from '@/modules/projects/models/ProjectImport';
import { IsNull, LessThan } from 'typeorm';

export const UNLAUNCHED_KEPT_MS = 24 * 60 * 60 * 1000;

export const sweep = async () => {
    await ProjectImport.delete({ pipelineId: IsNull(), createdAt: LessThan(new Date(Date.now() - UNLAUNCHED_KEPT_MS)) });
};
