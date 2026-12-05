import { Said, aChat } from '@/modules/chats/tests/fixtures';
import { runnerUrl } from '@/modules/clusters/tests/support';
import { connectRunner, jobsRunner, machineOf, scriptedGateway, startPipeline, workspaceFiles } from '@/modules/fleet/tests/support';
import { Signed, aLab } from '@/modules/pipelines/tests/fixtures';
import { GatewayClient } from '@pollium/readable/gateway/client';
import { ChatFile, ChatSource } from '@science/contracts/chats/domain';
import { useApp } from '@tests/app';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const INSTRUCTION = 'Write the plan as tasks, create the agents that take them, and hand out the first ones.';
const OPENING = 'They planned it in a chat with Science\'s lead';
const CUT = /\[\d+ more characters were cut here\.\]/g;
const PTM: ChatSource = { url: 'https://doi.org/10.1088/0965-0393/24/5/055007', title: 'Robust structural identification via polyhedral template matching' };
const DRAFT_BLOCK = '```pipeline\n{"kind":"frontier","title":"Stacking faults near melting","area":"Atomistic simulation","question":"Do classifiers keep hcp layers apart near melting?","seeds":[]}\n```';

const fileOf = (name: string, text: string): ChatFile => ({ name, size: text.length, text });

const said = (text: string, files: ChatFile[]): Said => ({ role: 'researcher', text, files, work: [], state: 'done' });

const answered = (text: string, sources: ChatSource[]): Said => ({
    role: 'lead',
    text,
    files: [],
    work: [{ kind: 'tools', activities: [{ id: 'call-1', tool: 'literature_search', subject: 'structure classifiers near melting', state: 'done', sources }] }],
    state: 'done'
});

describe('the orchestrator\'s brief', () => {
    const ctx = useApp();
    let url = '';
    let ada: Signed;
    let runner: GatewayClient | null = null;

    beforeAll(async () => {
        url = await runnerUrl(ctx.app);
    });

    beforeEach(async () => {
        ada = await aLab('ada@lab.test');
    });

    afterEach(() => {
        runner?.close();
        vi.unstubAllGlobals();
    });

    const briefOf = async (chatId: string | null): Promise<string> => {
        const asked = scriptedGateway({ 'Orchestrator': [{ text: 'Planning.' }] });
        const machine = await machineOf(ada.labId);
        runner = await connectRunner(url, workspaceFiles().answers);
        const drain = jobsRunner();
        await startPipeline(ada.labId, machine, { chatId });

        expect(await drain()).toEqual([]);

        return asked[0].messages.at(-1)?.content ?? '';
    };

    it('carries the conversation it started from, with the files the researcher attached and the sources the lead found', async () => {
        const chat = await aChat(ada, [
            said('Classifiers confuse fcc and hcp near melting. I only care about copper.', [fileOf('notes.md', 'Our CNA runs mislabel 12% of the fault at 0.95 Tm.'), fileOf('slab.pdf', '')]),
            answered(`Larsen (2016) comes closest, but it never heats a fault. You can start the pipeline whenever you are ready.\n\n${DRAFT_BLOCK}`, [PTM]),
            { ...answered('Half an answer that never fini', []), state: 'failed' }
        ]);
        const brief = await briefOf(chat.id);
        const researcher = brief.indexOf('The researcher:\nClassifiers confuse fcc and hcp near melting. I only care about copper.');
        const lead = brief.indexOf('The chat\'s lead:\nLarsen (2016) comes closest, but it never heats a fault. You can start the pipeline whenever you are ready.\n\n');

        expect(brief).toContain(OPENING);
        expect(researcher).toBeGreaterThan(-1);
        expect(lead).toBeGreaterThan(researcher);
        expect(brief).toContain('The researcher attached notes.md:\nOur CNA runs mislabel 12% of the fault at 0.95 Tm.');
        expect(brief).toContain('The researcher attached slab.pdf:\nIts text is not available here.');
        expect(brief).toContain(`The sources the chat's searches returned:\n- ${PTM.title}, ${PTM.url}`);
        expect(brief).not.toContain('```pipeline');
        expect(brief).not.toContain('Half an answer');
        expect(brief).not.toMatch(CUT);
        expect(brief.endsWith(INSTRUCTION)).toBe(true);
    });

    it('cuts the longest parts of a long conversation and keeps every short one whole', async () => {
        const paper = 'Polyhedral template matching labels each atom by its neighbours. '.repeat(3_000);
        const thesis = 'The fault widens as the slab heats. '.repeat(6_000);
        const chat = await aChat(ada, [
            said('Here is the paper we extend.', [fileOf('ptm.tex', paper)]),
            answered('It assigns hcp to the fault planes at room temperature. What do you want to learn near melting?', [PTM]),
            said('Whether the labels survive. My thesis chapter is attached.', [fileOf('chapter.tex', thesis)]),
            answered('Then the question is whether the fault stays distinguishable up to 0.95 Tm.', [])
        ]);
        const brief = await briefOf(chat.id);

        expect(brief.length).toBeLessThan(45_000);
        expect(brief.match(CUT)).toHaveLength(2);
        expect(brief).toContain('The researcher attached ptm.tex:\nPolyhedral template matching labels each atom by its neighbours.');
        expect(brief).toContain('The researcher attached chapter.tex:\nThe fault widens as the slab heats.');
        expect(brief).toContain('The researcher:\nHere is the paper we extend.');
        expect(brief).toContain('The researcher:\nWhether the labels survive. My thesis chapter is attached.');
        expect(brief).toContain('The chat\'s lead:\nThen the question is whether the fault stays distinguishable up to 0.95 Tm.');
        expect(brief).toContain(`- ${PTM.title}, ${PTM.url}`);
        expect(brief.endsWith(INSTRUCTION)).toBe(true);
    });

    it('stays as it was for a pipeline that did not start from a chat', async () => {
        await aChat(ada, [said('A conversation about another pipeline.', [])]);
        const paragraphs = (await briefOf(null)).split('\n\n');

        expect(paragraphs).toHaveLength(6);
        expect(paragraphs[0]).toMatch(/^The researcher started a frontier pipeline, /);
        expect(paragraphs[4]).toMatch(/already copied into paper\/, and the writing and figure standards are in craft\/\.$/);
        expect(paragraphs[5]).toBe(INSTRUCTION);
        expect(paragraphs.join('\n\n')).not.toContain('another pipeline');
    });
});
