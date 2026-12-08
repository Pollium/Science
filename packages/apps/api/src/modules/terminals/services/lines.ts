import { ExecStream } from '@science/contracts/runner/domain';
import { LineTone, TerminalLine } from '@science/contracts/terminals/domain';

const MAX_LINE_CHARS = 4_000;
// oxlint-disable-next-line no-control-regex -- terminal output carries ANSI escape sequences, which start with the ESC control character
const ANSI = /\x1b\[[0-?]*[ -/]*[@-~]|\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)|\x1b[@-Z\\-_]/g;
const ERROR = /^(?:error|fatal|traceback)\b|error:|^failed\b/i;
const WARN = /^warn(?:ing)?\b|warning:/i;
const OK = /\b(?:passed|succeeded|up-to-date)\b/i;

export const toneOf = (text: string, stream: ExecStream): LineTone => {
    if(ERROR.test(text)) return 'error';
    if(WARN.test(text)) return 'warn';
    if(OK.test(text)) return 'ok';

    return stream === 'stderr' ? 'muted' : 'plain';
};

// oxlint-disable-next-line no-control-regex -- binary output carries NUL and other control bytes, which Postgres refuses to store as text
const CONTROL = /[\x00-\x08\x0b-\x1f\x7f]/g;

const visibleOf = (raw: string): string => (raw.replace(ANSI, '').replace(/\r+$/, '').split('\r').at(-1) ?? '').replace(CONTROL, '');

const lineOf = (raw: string, stream: ExecStream): TerminalLine => {
    const text = visibleOf(raw).slice(0, MAX_LINE_CHARS);

    return { text, tone: toneOf(text, stream) };
};

export class LineReader{
    #stream: ExecStream;
    #decoder = new TextDecoder();
    #partial = '';

    constructor(stream: ExecStream){
        this.#stream = stream;
    }

    read(bytes: Uint8Array): TerminalLine[]{
        const pieces = `${this.#partial}${this.#decoder.decode(bytes, { stream: true })}`.split('\n');
        this.#partial = pieces.pop() ?? '';
        if(this.#partial.length > MAX_LINE_CHARS){
            pieces.push(this.#partial);
            this.#partial = '';
        }

        return pieces.map((piece) => lineOf(piece, this.#stream));
    }

    end(): TerminalLine[]{
        const rest = `${this.#partial}${this.#decoder.decode()}`;
        this.#partial = '';

        return rest === '' ? [] : [lineOf(rest, this.#stream)];
    }
}
