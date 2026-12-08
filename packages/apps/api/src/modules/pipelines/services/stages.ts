import { Stage, StageId } from '@science/contracts/pipelines/domain';

export type StagePosition = StageId | 'complete';

const ORDER: StageId[] = ['survey', 'gap', 'plan', 'run', 'write', 'critique', 'review'];

export const FIRST_STAGE: StageId = 'survey';

export const stagesAt = (position: StagePosition): Stage[] => {
    const index = position === 'complete' ? ORDER.length : ORDER.indexOf(position);

    return ORDER.map((id, place) => ({
        id,
        state: place < index ? 'done' : place === index ? 'active' : 'next'
    }));
};

export const isBefore = (position: StagePosition, stage: StageId): boolean => position !== 'complete' && ORDER.indexOf(position) < ORDER.indexOf(stage);

export const stageAfter = (stage: StageId): StagePosition => ORDER[ORDER.indexOf(stage) + 1] ?? 'complete';
