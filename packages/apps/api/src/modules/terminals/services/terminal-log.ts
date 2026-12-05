import Terminal from '@/modules/terminals/models/Terminal';
import TerminalLine from '@/modules/terminals/models/TerminalLine';
import { publish } from '@/modules/terminals/services/feed';
import { LineReader } from '@/modules/terminals/services/lines';
import { logger } from '@pollium/readable/app/logger';
import { ExecStream } from '@science/contracts/runner/domain';
import { TerminalLine as Line } from '@science/contracts/terminals/domain';
import { LessThan } from 'typeorm';

export const KEPT_LINES = 600;
const PRUNE_SLACK = 600;
const TAIL_LINES = 200;
const FLUSH_MS = 100;

const asError = (cause: unknown): Error => cause instanceof Error ? cause : new Error(String(cause));

export class TerminalLog{
    #terminal: Terminal;
    #readers: Record<ExecStream, LineReader> = { stdout: new LineReader('stdout'), stderr: new LineReader('stderr') };
    #pending: Line[] = [];
    #tail: Line[] = [];
    #nextSeq: number;
    #firstKept: number;
    #timer: NodeJS.Timeout | null = null;
    #writing: Promise<void> = Promise.resolve();
    #failure: Error | null = null;

    constructor(terminal: Terminal, nextSeq: number){
        this.#terminal = terminal;
        this.#nextSeq = nextSeq;
        this.#firstKept = Math.max(0, nextSeq - KEPT_LINES);
    }

    append(stream: ExecStream, bytes: Uint8Array){
        this.#add(this.#readers[stream].read(bytes));
    }

    async close(last: Line[]){
        this.#add([...this.#readers.stdout.end(), ...this.#readers.stderr.end(), ...last]);
        await this.#flush();
        if(this.#failure !== null) throw this.#failure;
    }

    tail(): string{
        return this.#tail.map((line) => line.text).join('\n');
    }

    #add(lines: Line[]){
        if(lines.length === 0) return;
        this.#pending.push(...lines);
        this.#tail = [...this.#tail, ...lines].slice(-TAIL_LINES);
        this.#timer ??= setTimeout(() => void this.#flush(), FLUSH_MS);
    }

    #flush(): Promise<void>{
        if(this.#timer !== null) clearTimeout(this.#timer);
        this.#timer = null;
        const lines = this.#pending.splice(0).slice(-KEPT_LINES);
        if(lines.length === 0) return this.#writing;
        const from = this.#nextSeq;
        this.#nextSeq += lines.length;
        this.#writing = this.#queued(this.#writing, from, lines);

        return this.#writing;
    }

    async #queued(previous: Promise<void>, from: number, lines: Line[]){
        await previous;
        if(this.#failure !== null) return;
        try{
            await this.#write(from, lines);
        }catch(cause: unknown){
            this.#failure = asError(cause);
            logger.error(`Terminal::LinesNotWritten:${this.#terminal.id}`, cause);
        }
    }

    async #write(from: number, lines: Line[]){
        const { id: terminalId, labId, pipelineId } = this.#terminal;
        await publish(labId, 'terminal.lines', { id: terminalId, pipelineId, lines });
        await TerminalLine.insert(lines.map((line, index) => TerminalLine.create({ terminalId, seq: from + index, text: line.text, tone: line.tone })));
        const written = from + lines.length;
        if(written - this.#firstKept <= KEPT_LINES + PRUNE_SLACK) return;
        this.#firstKept = written - KEPT_LINES;
        await TerminalLine.delete({ terminalId, seq: LessThan(this.#firstKept) });
    }
}
