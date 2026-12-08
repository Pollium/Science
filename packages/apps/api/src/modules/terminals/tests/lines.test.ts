import { LineReader, toneOf } from '@/modules/terminals/services/lines';
import { describe, expect, it } from 'vitest';

const bytesOf = (text: string): Uint8Array => new TextEncoder().encode(text);

describe('terminal lines', () => {
    it('keeps a line that arrives in pieces until its newline', () => {
        const reader = new LineReader('stdout');

        expect(reader.read(bytesOf('  690000   1128.4   -22'))).toEqual([]);
        expect(reader.read(bytesOf('0634.1\nStep'))).toEqual([{ text: '  690000   1128.4   -220634.1', tone: 'plain' }]);
        expect(reader.end()).toEqual([{ text: 'Step', tone: 'plain' }]);
        expect(reader.end()).toEqual([]);
    });

    it('decodes a character split between two chunks', () => {
        const reader = new LineReader('stdout');
        const angstrom = bytesOf('z = 199.6 Å\n');

        expect(reader.read(angstrom.subarray(0, angstrom.length - 2))).toEqual([]);
        expect(reader.read(angstrom.subarray(angstrom.length - 2))).toEqual([{ text: 'z = 199.6 Å', tone: 'plain' }]);
    });

    it('drops the NUL and control bytes of binary output, which Postgres cannot store', () => {
        const reader = new LineReader('stdout');

        expect(reader.read(bytesOf('ITEM: ATOMS\u0000\u0001id\ttype\n'))).toEqual([{ text: 'ITEM: ATOMSid\ttype', tone: 'plain' }]);
    });

    it('drops colour codes and keeps what a progress bar last drew', () => {
        const reader = new LineReader('stderr');

        expect(reader.read(bytesOf('\u001b[32mResolved\u001b[0m 14 packages\r\n  3%\r 57%\r100%\n'))).toEqual([
            { text: 'Resolved 14 packages', tone: 'muted' },
            { text: '100%', tone: 'muted' }
        ]);
    });

    it('tones errors, warnings and passes, and mutes the rest of stderr', () => {
        expect(toneOf('ERROR: Lost atoms: original 64000 current 63991', 'stdout')).toBe('error');
        expect(toneOf('ValueError: snapshot 212 has no fault layer', 'stderr')).toBe('error');
        expect(toneOf('Traceback (most recent call last):', 'stderr')).toBe('error');
        expect(toneOf('LaTeX Warning: Reference `fig:2\' undefined', 'stdout')).toBe('warn');
        expect(toneOf('figkit check passed: fonts 7 to 8 pt', 'stdout')).toBe('ok');
        expect(toneOf('+ sudo apt-get install -y lammps', 'stderr')).toBe('muted');
        expect(toneOf('Wrote figures/fig1.pdf', 'stdout')).toBe('plain');
    });

    it('cuts a line that never ends at a length the board can hold', () => {
        const reader = new LineReader('stdout');
        const [line] = reader.read(bytesOf('0'.repeat(5_000)));

        expect(line?.text.length).toBe(4_000);
    });
});
