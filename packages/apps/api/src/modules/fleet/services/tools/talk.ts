import AgentModel from '@/modules/agents/models/Agent';
import AgentService from '@/modules/agents/services/agents';
import { recordUsage } from '@/modules/analytics/services/usage';
import { deliver } from '@/modules/fleet/services/inbox';
import { gateOf } from '@/modules/fleet/services/gates';
import { agentNamed } from '@/modules/fleet/services/tools/tasks';
import { Tool, ToolContext, ToolResult, said, toolOf } from '@/modules/fleet/services/tools/tool';
import CandidateQuestionModel from '@/modules/literature/models/CandidateQuestion';
import LiteratureService from '@/modules/literature/services/literature';
import PaperDraftModel from '@/modules/papers/models/PaperDraft';
import CommentService from '@/modules/reviews/services/comments';
import ReviewItemModel from '@/modules/reviews/models/ReviewItem';
import ReviewService from '@/modules/reviews/services/reviews';
import { advisoryLock } from '@pollium/readable/database/queries';
import { AgentRole, MessageKind, RESEARCHER } from '@science/contracts/agents/domain';
import { Claim, CommentAuthor } from '@science/contracts/reviews/domain';
import { extensionOf } from '@science/contracts/workspaces/files';
import { posix } from 'node:path';
import typia, { tags } from 'typia';

interface MessageArgs{
    to: string;
    kind: MessageKind;
    body: string;
}

interface AskedClaim{
    text: string;
    evidence: string;
    strength: Claim['strength'];
}

interface AskArgs{
    kind: 'question' | 'figure' | 'claim' | 'paper';
    title: string;
    summary: string;
    claims: AskedClaim[];
    question: (number & tags.Type<'uint32'> & tags.Minimum<1>) | null;
    figure: string | null;
}

type Line = number & tags.Type<'uint32'> & tags.Minimum<1>;

interface CommentArgs{
    file: string;
    fromLine: Line;
    toLine: Line;
    body: string;
    proposal: string;
    isRewrite: boolean;
}

const KIND_WORDS: Record<MessageKind, string> = {
    finding: 'a finding',
    question: 'a question',
    objection: 'an objection',
    handoff: 'a hand-off',
    artifact: 'an artifact',
    note: 'a note'
};

const QUESTION_LOCK = 4_202;
const SHOWN_FIGURES = new Set(['.pdf', '.png', '.jpg', '.jpeg', '.svg']);
const FIGURE_UNNAMED = 'Name the figure in figure, by its \\label in the paper or by its file in the workspace, a PDF, PNG, JPG or SVG such as figures/fig1.pdf, and ask again.';

const AUTHORS: Partial<Record<AgentRole, CommentAuthor>> = { editor: 'editor', reviewer: 'reviewer', figures: 'figures', citations: 'citations' };

const agents = new AgentService();
const reviews = new ReviewService();
const literature = new LiteratureService();
const comments = new CommentService();

const orchestratorOf = (pipelineId: string): Promise<AgentModel> => AgentModel.findOneByOrFail({ pipelineId, role: 'orchestrator' });

const recipientOf = async (pipelineId: string, to: string): Promise<string | null> => {
    if(to.trim().toLowerCase() === RESEARCHER) return RESEARCHER;

    return (await agentNamed(pipelineId, to))?.id ?? null;
};

const copyObjection = async ({ pipeline, agent }: ToolContext, toId: string, body: string) => {
    const orchestrator = await orchestratorOf(pipeline.id);
    if([agent.id, toId].includes(orchestrator.id)) return;
    await deliver(orchestrator.id, `${agent.name} raised an objection: ${body}`);
};

export const messageAgent: Tool = toolOf<MessageArgs>({
    name: 'message_agent',
    description: 'Send a message to another agent by its name, or to the researcher with to set to researcher. The kind is finding, question, objection, handoff, artifact or note. The body is two to five connected sentences with the numbers, papers and paths the reader needs.',
    parameters: typia.llm.parameters<MessageArgs>(),
    validate: typia.createValidate<MessageArgs>(),
    run: async (context, { to, kind, body }) => {
        const toId = await recipientOf(context.pipeline.id, to);
        if(toId === null) return `No agent in this pipeline is called ${to}. Use a name from the fleet listed in your instructions, or researcher.`;
        if(toId === context.agent.id) return 'You cannot send a message to yourself. Write it in your notes instead.';
        await agents.post(context.pipeline.id, { fromId: context.agent.id, toId, kind, body });
        await recordUsage(context.run.labId, 'messages', 1, context.pipeline.id);
        if(kind === 'objection') await recordUsage(context.run.labId, 'objections', 1, context.pipeline.id);
        if(toId !== RESEARCHER) await deliver(toId, `${context.agent.name} sent you ${KIND_WORDS[kind]}: ${body}`);
        if(kind === 'objection') await copyObjection(context, toId, body);

        return `Sent to ${to}.`;
    }
});

const claimsOf = (asked: AskedClaim[]): Claim[] => asked.map((claim, index) => ({ id: `k${index + 1}`, ...claim }));

const chooseQuestion = async (context: ToolContext, number: number | null): Promise<string | null> => {
    const question = number === null ? null : await CandidateQuestionModel.findOneBy({ pipelineId: context.pipeline.id, position: number - 1 });
    if(question === null) return null;
    await literature.chooseQuestion(context.pipeline.id, question.id);

    return question.text;
};

const asked = async (context: ToolContext, { kind, title, summary, claims }: AskArgs, figure: string | null): Promise<ToolResult> => {
    await reviews.request(context.pipeline.id, { agentId: context.agent.id, kind, title, summary, claims: claimsOf(claims), figure });

    return { content: `You asked the researcher "${title}". Your turn ends here, and you will hear their decision.`, stop: 'wait' };
};

const askingAboutQuestion = async (context: ToolContext, args: AskArgs): Promise<ToolResult> => {
    const pending = await ReviewItemModel.findOneBy({ pipelineId: context.pipeline.id, kind: 'question', state: 'waiting' });
    if(pending !== null) return said(`The researcher already has "${pending.title}" to decide, and only one question goes to them at a time. Their decision reaches whoever asked and the orchestrator, so carry on with other work or finish your turn.`);
    const chosen = await chooseQuestion(context, args.question);
    if(chosen === null) return said('Name the question by its number, as add_question returned it.');
    if(context.pipeline.checks.question) return asked(context, args, null);
    const orchestrator = await orchestratorOf(context.pipeline.id);
    if(orchestrator.id !== context.agent.id) await deliver(orchestrator.id, `${context.agent.name} chose question ${args.question}, "${chosen}". The researcher asked not to be consulted before compute is spent on a question, so the work goes on with it.`);

    return said('The researcher asked not to be consulted before compute is spent on a question, so the question is chosen and the work goes on with it.');
};

const askAboutQuestion = (context: ToolContext, args: AskArgs): Promise<ToolResult> => ReviewItemModel.getRepository().manager.transaction(async (manager) => {
    await advisoryLock(manager, QUESTION_LOCK, context.pipeline.id);

    return askingAboutQuestion(context, args);
});

const askAboutPaper = async (context: ToolContext, args: AskArgs): Promise<ToolResult> => {
    if(!context.pipeline.checks.draft) return said('The researcher asked not to sign off the draft, so there is nothing to ask. Tell the orchestrator the paper is ready.');
    const refusal = await gateOf(context);
    if(refusal !== null) return said(refusal);

    return asked(context, args, null);
};

const figureNamed = async ({ pipeline, workspace }: ToolContext, named: string): Promise<string | null> => {
    const draft = await PaperDraftModel.findOneBy({ pipelineId: pipeline.id });
    const path = draft?.figures.find((figure) => figure.id === named)?.path ?? posix.normalize(named);
    if(!SHOWN_FIGURES.has(extensionOf(path))) return null;
    const files = await workspace.list();

    return files.some((file) => file.path === path) ? path : null;
};

const askAboutFigure = async (context: ToolContext, args: AskArgs): Promise<ToolResult> => {
    const figure = args.figure === null ? null : await figureNamed(context, args.figure.trim());
    if(figure === null) return said(FIGURE_UNNAMED);

    return asked(context, args, figure);
};

export const askResearcher: Tool = toolOf<AskArgs>({
    name: 'ask_researcher',
    description: 'Open a checkpoint for the researcher and wait for their decision. Kind question asks them to approve the candidate question whose number you give in question, before compute is spent on it. Kind figure asks about the figure you name in figure, by its \\label in the paper or by its file in the workspace such as figures/fig1.pdf, and figure is null for every other kind. Kind claim asks about one claim, and kind paper asks them to sign off the paper, which first has to pass the quality gates. The title is the question they answer, the summary gives what they need to decide in two to four sentences, and claims lists what they sign off one by one, each with its evidence and how strong that evidence is.',
    parameters: typia.llm.parameters<AskArgs>(),
    validate: typia.createValidate<AskArgs>(),
    run: (context, args) => {
        if(args.kind === 'question') return askAboutQuestion(context, args);
        if(args.kind === 'paper') return askAboutPaper(context, args);
        if(args.kind === 'figure') return askAboutFigure(context, args);

        return asked(context, args, null);
    }
});

export const commentOnPaper: Tool = toolOf<CommentArgs>({
    name: 'comment_on_paper',
    description: 'Leave a comment on lines of a file of the paper, such as paper/sections/introduction.tex, for the writer and the researcher. The body says what is wrong and why. With isRewrite true, the proposal is the replacement text for those lines, one sentence per line; otherwise the proposal says what should change.',
    parameters: typia.llm.parameters<CommentArgs>(),
    validate: typia.createValidate<CommentArgs>(),
    run: async ({ pipeline, agent }, { file, fromLine, toLine, body, proposal, isRewrite }) => {
        const author = AUTHORS[agent.role];
        if(author === undefined) return 'Only the editor, the reviewer, the figures agent and the citations agent comment on the paper. Send a message instead.';
        await comments.add(pipeline.id, { author, file, from: Math.min(fromLine, toLine), to: Math.max(fromLine, toLine), body, proposal, isRewrite });

        return `Commented on ${file}, lines ${fromLine} to ${toLine}.`;
    }
});
