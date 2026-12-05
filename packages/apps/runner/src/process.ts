import { isMissing } from '@/missing';
import { execFile } from 'node:child_process';

export interface Outcome{
    isOk: boolean;
    isMissing: boolean;
    stdout: string;
    stderr: string;
}

const MAX_OUTPUT_BYTES = 8_000_000;

export const ran = (command: string, args: string[]): Promise<Outcome> => new Promise((done) => {
    execFile(command, args, { maxBuffer: MAX_OUTPUT_BYTES }, (failure, stdout, stderr) => {
        done({ isOk: failure === null, isMissing: isMissing(failure), stdout, stderr });
    });
});

export const lastLineOf = (text: string, fallback: string): string => text.trim().split('\n').at(-1) || fallback;
