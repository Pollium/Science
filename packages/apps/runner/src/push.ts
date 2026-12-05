import { RunnerMessages } from '@science/contracts/runner/domain';

export type Push = <T extends keyof RunnerMessages>(type: T, frame: RunnerMessages[T]) => void;
