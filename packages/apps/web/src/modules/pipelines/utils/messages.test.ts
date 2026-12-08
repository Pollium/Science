import { filterMessages, headlineOf, unansweredOf } from '@/modules/pipelines/utils/messages';
import { AgentMessage, MessageKind, RESEARCHER } from '@science/contracts/agents/domain';
import { describe, expect, test } from 'vitest';

const message = (id: string, fromId: string, toId: string, kind: MessageKind): AgentMessage => ({ id, pipelineId: 'p', fromId, toId, kind, body: '', at: '' });

describe('the headline of a message', () => {
    test('is its first sentence, and the rest follows', () => {
        expect(headlineOf('Check D3 passes on all runs. Every run lands in its expected class.')).toEqual({ head: 'Check D3 passes on all runs.', rest: 'Every run lands in its expected class.' });
    });

    test('is the whole message when it is a single sentence', () => {
        expect(headlineOf('Running D3 now, it should take six minutes.')).toEqual({ head: 'Running D3 now, it should take six minutes.', rest: '' });
    });

    test('does not stop at an abbreviation', () => {
        expect(headlineOf('Use the fine grid, e.g. 0.5 fs, for the gap runs. The coarse one is faster.').head).toBe('Use the fine grid, e.g. 0.5 fs, for the gap runs.');
        expect(headlineOf('Fig. 3 shows a step at 9 GPa. The abstract says gradual.').head).toBe('Fig. 3 shows a step at 9 GPa.');
        expect(headlineOf('It takes approx. 20 minutes on one core. Nothing else waits.').head).toBe('It takes approx. 20 minutes on one core.');
    });

    test('does not stop at a decimal, a version or a file name', () => {
        expect(headlineOf('A row fires at 3.6 Å separation. The mask is per frame.').head).toBe('A row fires at 3.6 Å separation.');
        expect(headlineOf('plan/plan_rev3.5.6.md now holds the rules. Please read it.').head).toBe('plan/plan_rev3.5.6.md now holds the rules.');
        expect(headlineOf('The table is in analysis/out/rows.csv. It has 17 rows.').head).toBe('The table is in analysis/out/rows.csv.');
    });

    test('keeps a closing parenthesis and ends at questions and exclamations', () => {
        expect(headlineOf('Two rows pass (see rows.csv). One fails.').head).toBe('Two rows pass (see rows.csv).');
        expect(headlineOf('Can the batch share the jobs? Both fit in four ranks.').head).toBe('Can the batch share the jobs?');
        expect(headlineOf('The root-owned paths are fixed! The cores are deleted.').head).toBe('The root-owned paths are fixed!');
    });

    test('lets a sentence that ends in "no" or "etc" end', () => {
        expect(headlineOf('The answer is no, so we keep the old mask. The table follows.').head).toBe('The answer is no, so we keep the old mask.');
        expect(headlineOf('I removed the logs, the cores, etc. The folder is clean now.').head).toBe('I removed the logs, the cores, etc.');
    });

    test('stops at a line break when a list follows', () => {
        expect(headlineOf('The rules to follow are these:\n- Define the band once.\n- Test it per point.')).toEqual({ head: 'The rules to follow are these:', rest: '- Define the band once.\n- Test it per point.' });
        expect(headlineOf('The review is in notes/review.md.\n\nThe fix touches both figures.')).toEqual({ head: 'The review is in notes/review.md.', rest: 'The fix touches both figures.' });
    });

    test('joins a short opener to the next sentence so that the headline says something', () => {
        expect(headlineOf('Two things. First, the cores are deleted. Second, the logs stay.')).toEqual({ head: 'Two things. First, the cores are deleted.', rest: 'Second, the logs stay.' });
        expect(headlineOf("You're right. I mixed up the two setups.")).toEqual({ head: "You're right. I mixed up the two setups.", rest: '' });
    });

    test('does not join a short opener across a line break or to a very long sentence', () => {
        expect(headlineOf('Two things:\n- the cores are deleted\n- the logs stay')).toEqual({ head: 'Two things:', rest: '- the cores are deleted\n- the logs stay' });
        expect(headlineOf(`Right. ${'X'.repeat(250)}.`).head).toBe('Right.');
    });

    test('keeps a very long sentence whole instead of cutting it', () => {
        const long = `${'A very long sentence that never stops, '.repeat(12)}and ends here.`;

        expect(headlineOf(long)).toEqual({ head: long, rest: '' });
    });

    test('survives an empty message and surrounding space', () => {
        expect(headlineOf('')).toEqual({ head: '', rest: '' });
        expect(headlineOf('  Task 12 is done and merged. Next.  ')).toEqual({ head: 'Task 12 is done and merged.', rest: 'Next.' });
    });
});

describe('the messages that are open', () => {
    test('a question nobody answered is open', () => {
        expect([...unansweredOf([message('1', 'analyst', 'orchestrator', 'question')])]).toEqual(['1']);
    });

    test('an answer from the other side closes it', () => {
        expect(unansweredOf([message('1', 'analyst', 'orchestrator', 'question'), message('2', 'orchestrator', 'analyst', 'note')]).size).toBe(0);
    });

    test('an objection stays open until the pair talks again', () => {
        const objection = message('1', 'reviewer', 'writer', 'objection');

        expect([...unansweredOf([objection])]).toEqual(['1']);
        expect(unansweredOf([objection, message('2', 'writer', 'reviewer', 'note')]).size).toBe(0);
    });

    test('a question to the researcher closes when the researcher writes back', () => {
        const asked = message('1', 'analyst', RESEARCHER, 'question');

        expect([...unansweredOf([asked])]).toEqual(['1']);
        expect(unansweredOf([asked, message('2', RESEARCHER, 'analyst', 'note')]).size).toBe(0);
    });

    test('talk between other agents does not close it', () => {
        expect([...unansweredOf([message('1', 'analyst', 'orchestrator', 'question'), message('2', 'writer', 'orchestrator', 'note')])]).toEqual(['1']);
    });

    test('only the last message of a pair counts, so an earlier question is not open', () => {
        expect(unansweredOf([message('1', 'a', 'b', 'question'), message('2', 'a', 'b', 'finding')]).size).toBe(0);
    });
});

describe('filtering messages', () => {
    const all = [message('1', 'a', 'b', 'handoff'), message('2', 'b', 'a', 'finding'), message('3', 'a', 'c', 'question'), message('4', 'c', 'd', 'handoff')];

    test('all keeps everything', () => {
        expect(filterMessages(all, 'all')).toEqual(all);
    });

    test('handoffs and findings keep their own kind', () => {
        expect(filterMessages(all, 'handoff').map((entry) => entry.id)).toEqual(['1', '4']);
        expect(filterMessages(all, 'finding').map((entry) => entry.id)).toEqual(['2']);
    });

    test('open is judged on the whole list, not only on what is left after a cut', () => {
        expect(filterMessages(all, 'open').map((entry) => entry.id)).toEqual(['3']);
    });
});
