import FleetRun from '@/modules/fleet/models/FleetRun';
import { nudgeDue } from '@/modules/fleet/services/sweep';
import { describe, expect, it } from 'vitest';

const MINUTE_MS = 60_000;
const NOW = Date.parse('2026-12-08T12:00:00Z');

const runAfter = (nudges: number, minutesAgo: number | null): FleetRun => Object.assign(new FleetRun(), { nudges, nudgedAt: minutesAgo === null ? null : new Date(NOW - minutesAgo * MINUTE_MS) });

describe('nudging a stalled fleet', () => {
    it('nudges at once, again after ten minutes, and waits twice as long each time up to two hours', () => {
        expect(nudgeDue(runAfter(0, null), NOW)).toBe(true);
        expect(nudgeDue(runAfter(1, 9), NOW)).toBe(false);
        expect(nudgeDue(runAfter(1, 10), NOW)).toBe(true);
        expect(nudgeDue(runAfter(2, 19), NOW)).toBe(false);
        expect(nudgeDue(runAfter(2, 20), NOW)).toBe(true);
        expect(nudgeDue(runAfter(9, 119), NOW)).toBe(false);
        expect(nudgeDue(runAfter(9, 120), NOW)).toBe(true);
    });
});
