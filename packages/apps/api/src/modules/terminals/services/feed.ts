import { readableConfig } from '@pollium/readable/app/config';
import { broadcast } from '@pollium/readable/events/Broadcast';
import { TerminalFrames } from '@science/contracts/terminals/routes';

type FrameType = keyof TerminalFrames;

export interface TerminalEvent{
    room: string;
    type: FrameType;
    data: TerminalFrames[FrameType];
}

export const terminalTopic = (): string => `${readableConfig().name}:terminals`;

export const roomOf = (labId: string, pipelineId: string): string => `terminals:${labId}:${pipelineId}`;

export const publish = <T extends FrameType>(labId: string, type: T, data: TerminalFrames[T]): Promise<void> => {
    const event: TerminalEvent = { room: roomOf(labId, data.pipelineId), type, data };

    return broadcast.publish(terminalTopic(), event);
};
