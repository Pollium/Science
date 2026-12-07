import AgentLoop from '@/modules/fleet/models/AgentLoop';
import { Tool, toolOf } from '@/modules/fleet/services/tools/tool';
import CandidateQuestionModel from '@/modules/literature/models/CandidateQuestion';
import PaperModel from '@/modules/literature/models/Paper';
import LiteratureService from '@/modules/literature/services/literature';
import { Work, resolveWork } from '@/modules/literature/services/openalex';
import { PaperRelation, QuestionVerdict } from '@science/contracts/literature/domain';
import typia, { tags } from 'typia';
import { In } from 'typeorm';

interface SearchArgs{
    query: string;
}

interface ResolveArgs{
    identifier: string;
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
    headline: string & tags.MaxLength<120>;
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
const ABSTRACT_CHARS = 3_000;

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

const describedOf = ({ doi, title, authors, venue, year, citedBy, openAccessUrl, abstract }: Work): string => [
    title,
    authors.join(', '),
    [venue, year === null ? '' : String(year)].filter((part) => part !== '').join(', '),
    `DOI ${doi}, cited ${citedBy} times.`,
    openAccessUrl === null ? 'No open copy is known.' : `An open copy is at ${openAccessUrl}.`,
    abstract === '' ? 'OpenAlex holds no abstract for it.' : `Abstract: ${abstract.slice(0, ABSTRACT_CHARS)}`
].filter((line) => line !== '').join('\n');

export const resolvePaper: Tool = toolOf<ResolveArgs>({
    name: 'resolve_paper',
    description: 'Look a paper up by its DOI or arXiv id in OpenAlex, the open index of scholarly works, and get its title, authors, venue, year, citation count, abstract and a link to an open copy when one exists. Use it before add_paper, so that the record carries the paper\'s real metadata rather than a guess, and to check that a DOI exists and belongs to the paper you mean.',
    parameters: typia.llm.parameters<ResolveArgs>(),
    validate: typia.createValidate<ResolveArgs>(),
    run: async (_context, { identifier }) => {
        const resolution = await resolveWork(identifier);
        if(resolution.kind === 'missing') return `OpenAlex holds no work with DOI ${resolution.doi}. The identifier is wrong or too new to be indexed, so search for the title with literature_search.`;
        if(resolution.kind === 'unreachable') return `OpenAlex did not answer for DOI ${resolution.doi}. Try again later, or confirm the paper with literature_search.`;

        return describedOf(resolution.work);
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
    description: 'File a candidate question with its novelty dossier. The headline is the question in one plain line of at most 90 characters, which the researcher reads as its title, and the text is the question in full. The verdict is open, answered or partial, and the evidence says in two or three sentences why, naming the closest papers. Sources are the indexes you searched, coverage is your estimate from 0 to 1 of the share of the relevant literature you have seen, closest lists the identifiers of the closest papers, which must already be recorded with add_paper, and unreadable counts the papers you could not read in full. The engine counts your searches and the papers the fleet recorded.',
    parameters: typia.llm.parameters<QuestionArgs>(),
    validate: typia.createValidate<QuestionArgs>(),
    run: async ({ pipeline, loop }, { headline, text, verdict, evidence, sources, coverage, closest, unreadable }) => {
        const papers = await PaperModel.findBy({ pipelineId: pipeline.id, identifier: In(closest) });
        const missing = closest.filter((identifier) => !papers.some((paper) => paper.identifier === identifier));
        if(missing.length > 0) return `Record these papers with add_paper first, then file the question again: ${missing.join(', ')}.`;
        const { searches } = await AgentLoop.findOneByOrFail({ id: loop.id });
        const searched = searches > 0 && !sources.includes(BRAVE) ? [...sources, BRAVE] : sources;
        const papersRead = await PaperModel.countBy({ pipelineId: pipeline.id });
        const question = await literature.addQuestion(pipeline.id, { headline: headline.trim(), text, verdict, evidence, papersRead, dossier: { searches, sources: searched, coverage, closestIds: papers.map((paper) => paper.id), unreadable } });
        const { position } = await CandidateQuestionModel.findOneByOrFail({ id: question.id });

        return `Filed question ${position + 1} as ${verdict}, with ${searches} searches and ${papersRead} papers recorded so far.`;
    }
});
