import AgentLoop from '@/modules/fleet/models/AgentLoop';
import { Tool, toolOf } from '@/modules/fleet/services/tools/tool';
import CandidateQuestionModel from '@/modules/literature/models/CandidateQuestion';
import PaperModel from '@/modules/literature/models/Paper';
import LiteratureService from '@/modules/literature/services/literature';
import { PaperRelation, QuestionVerdict } from '@science/contracts/literature/domain';
import typia, { tags } from 'typia';
import { In } from 'typeorm';

interface SearchArgs{
    query: string;
}

interface PaperArgs{
    identifier: string;
    title: string;
    authors: string;
    venue: string;
    year: number | null;
    relation: PaperRelation;
    note: string;
}

interface QuestionArgs{
    text: string;
    verdict: QuestionVerdict;
    evidence: string;
    sources: string[];
    coverage: number & tags.Minimum<0> & tags.Maximum<1>;
    closest: string[];
    unreadable: number & tags.Type<'uint32'>;
}

const RESULTS = 8;
const SNIPPET_CHARS = 500;
const BRAVE = 'Brave web';

const literature = new LiteratureService();

export const literatureSearch: Tool = toolOf<SearchArgs>({
    name: 'literature_search',
    description: 'Search the literature and the open web through the gateway\'s Brave search. Write the query the way a researcher would type it, with the specific terms of the field. Returns titles, links and the passages that matched.',
    parameters: typia.llm.parameters<SearchArgs>(),
    validate: typia.createValidate<SearchArgs>(),
    run: async ({ pipeline, loop, llm }, { query }) => {
        const results = await llm.search(query, undefined, pipeline.id);
        await AgentLoop.getRepository().increment({ id: loop.id }, 'searches', 1);
        if(results.length === 0) return 'The search returned nothing. Try other terms, or a narrower or broader query.';

        return results.slice(0, RESULTS).map((result, index) => `${index + 1}. ${result.title}\n${result.url}\n${result.snippets.join(' ').slice(0, SNIPPET_CHARS)}`).join('\n\n');
    }
});

export const addPaper: Tool = toolOf<PaperArgs>({
    name: 'add_paper',
    description: 'Record a paper in the pipeline\'s literature, or complete one already recorded under the same identifier, such as a seed. The identifier is its DOI or arXiv id. The relation is related for background, closest for the prior work nearest a candidate question, answers for a paper that already answers one, and seed only for the researcher\'s seed papers. The note says in one or two sentences what the paper shows that matters here.',
    parameters: typia.llm.parameters<PaperArgs>(),
    validate: typia.createValidate<PaperArgs>(),
    run: async ({ pipeline }, input) => {
        const known = await PaperModel.findOneBy({ pipelineId: pipeline.id, identifier: input.identifier });
        const relation = known?.relation === 'seed' ? 'seed' : input.relation;
        const paper = await literature.addPaper(pipeline.id, { ...input, relation });

        return `Recorded ${paper.title === '' ? paper.identifier : paper.title} (${paper.identifier}) as ${relation}.`;
    }
});

export const addQuestion: Tool = toolOf<QuestionArgs>({
    name: 'add_question',
    description: 'File a candidate question with its novelty dossier. The verdict is open, answered or partial, and the evidence says in two or three sentences why, naming the closest papers. Sources are the indexes you searched, coverage is your estimate from 0 to 1 of the share of the relevant literature you have seen, closest lists the identifiers of the closest papers, which must already be recorded with add_paper, and unreadable counts the papers you could not read in full. The engine counts your searches and the papers the fleet recorded.',
    parameters: typia.llm.parameters<QuestionArgs>(),
    validate: typia.createValidate<QuestionArgs>(),
    run: async ({ pipeline, loop }, { text, verdict, evidence, sources, coverage, closest, unreadable }) => {
        const papers = await PaperModel.findBy({ pipelineId: pipeline.id, identifier: In(closest) });
        const missing = closest.filter((identifier) => !papers.some((paper) => paper.identifier === identifier));
        if(missing.length > 0) return `Record these papers with add_paper first, then file the question again: ${missing.join(', ')}.`;
        const { searches } = await AgentLoop.findOneByOrFail({ id: loop.id });
        const searched = searches > 0 && !sources.includes(BRAVE) ? [...sources, BRAVE] : sources;
        const papersRead = await PaperModel.countBy({ pipelineId: pipeline.id });
        const question = await literature.addQuestion(pipeline.id, { text, verdict, evidence, papersRead, dossier: { searches, sources: searched, coverage, closestIds: papers.map((paper) => paper.id), unreadable } });
        const { position } = await CandidateQuestionModel.findOneByOrFail({ id: question.id });

        return `Filed question ${position + 1} as ${verdict}, with ${searches} searches and ${papersRead} papers recorded so far.`;
    }
});
