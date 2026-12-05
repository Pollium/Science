import { SampleSeed } from '@/modules/sample/services/seed';
import { seedAgents } from '@/modules/sample/services/seeds/pipelines/agents';
import { seedComments } from '@/modules/sample/services/seeds/pipelines/comments';
import { seedDrafts } from '@/modules/sample/services/seeds/pipelines/drafts';
import { seedLiterature } from '@/modules/sample/services/seeds/pipelines/literature';
import { seedMessages } from '@/modules/sample/services/seeds/pipelines/messages';
import { seedReviews } from '@/modules/sample/services/seeds/pipelines/reviews';
import { seedRuns } from '@/modules/sample/services/seeds/pipelines/runs';
import { seedTasks } from '@/modules/sample/services/seeds/pipelines/tasks';

export const seedPipelines: SampleSeed = async (labId) => {
    const now = new Date();
    await seedRuns(labId, now);
    await seedAgents(labId);
    await seedLiterature(labId);
    await seedMessages(labId, now);
    await seedTasks(labId, now);
    await seedReviews(labId, now);
    await seedComments(labId);
    await seedDrafts(labId);
};
