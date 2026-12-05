import { eventBus } from '@pollium/readable/events/EventBus';
import { LabFrames, LiveFrames, PipelineFrames } from '@science/contracts/pipelines/live';

export interface RoomFrame{
    room: string;
    type: keyof LiveFrames;
    data: LiveFrames[keyof LiveFrames];
}

declare global{
    interface EventMap{
        'live.frame': RoomFrame;
    }
}

export const labRoom = (labId: string): string => `lab:${labId}`;

export const pipelineRoom = (pipelineId: string): string => `pipeline:${pipelineId}`;

export const toLab = <Type extends keyof LabFrames>(labId: string, type: Type, data: LabFrames[Type]): void => {
    eventBus.emit('live.frame', { room: labRoom(labId), type, data });
};

export const toPipeline = <Type extends keyof PipelineFrames>(pipelineId: string, type: Type, data: PipelineFrames[Type]): void => {
    eventBus.emit('live.frame', { room: pipelineRoom(pipelineId), type, data });
};
