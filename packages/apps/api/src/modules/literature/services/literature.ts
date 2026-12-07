import CandidateQuestionModel from '@/modules/literature/models/CandidateQuestion';
import PaperModel from '@/modules/literature/models/Paper';
import { toPipeline } from '@/modules/pipelines/services/live';
import { ownedPipeline, pipelineModel } from '@/modules/pipelines/services/owned';
import { announce } from '@/modules/pipelines/services/present';
import { findOrThrow, nextPosition } from '@pollium/readable/database/queries';
import { eventBus } from '@pollium/readable/events/EventBus';
import { CandidateQuestion, NoveltyDossier, Paper, PaperRelation, QuestionVerdict } from '@science/contracts/literature/domain';
import { LiteratureErrors } from '@science/contracts/literature/errors';

export interface NewPaper{
    title: string;
    authors: string;
    venue: string;
    year: number | null;
    identifier: string;
    relation: PaperRelation;
    note: string;
}

export interface NewQuestion{
    headline: string;
    text: string;
    verdict: QuestionVerdict;
    evidence: string;
    papersRead: number;
    dossier: NoveltyDossier;
}

export interface QuestionChosen{
    labId: string;
    pipelineId: string;
    questionId: string;
}

declare global{
    interface EventMap{
        'question.chosen': QuestionChosen;
    }
}

export const unresolvedSeed = (identifier: string): NewPaper => ({ title: '', authors: '', venue: '', year: null, identifier, relation: 'seed', note: '' });

const toPaper = (paper: PaperModel): Paper => ({
    id: paper.id,
    title: paper.title,
    authors: paper.authors,
    venue: paper.venue,
    year: paper.year,
    identifier: paper.identifier,
    relation: paper.relation,
    note: paper.note
});

const toQuestion = (question: CandidateQuestionModel): CandidateQuestion => ({
    id: question.id,
    pipelineId: question.pipelineId,
    headline: question.headline,
    text: question.text,
    verdict: question.verdict,
    evidence: question.evidence,
    papersRead: question.papersRead,
    isChosen: question.isChosen,
    dossier: question.dossier
});

const saveQuestion = async (model: CandidateQuestionModel): Promise<CandidateQuestion> => {
    const question = toQuestion(await model.save());
    toPipeline(question.pipelineId, 'question.changed', question);

    return question;
};

export default class LiteratureService{
    async papersOf(labId: string, pipelineId: string): Promise<Paper[]>{
        await ownedPipeline(labId, pipelineId);
        const papers = await PaperModel.find({ where: { pipelineId }, order: { position: 'ASC' } });

        return papers.map(toPaper);
    }

    async questionsOf(labId: string, pipelineId: string): Promise<CandidateQuestion[]>{
        await ownedPipeline(labId, pipelineId);
        const questions = await CandidateQuestionModel.find({ where: { pipelineId }, order: { position: 'ASC' } });

        return questions.map(toQuestion);
    }

    async choose(labId: string, pipelineId: string, questionId: string): Promise<CandidateQuestion>{
        await ownedPipeline(labId, pipelineId);
        const question = await this.chooseQuestion(pipelineId, questionId);
        eventBus.emit('question.chosen', { labId, pipelineId, questionId });

        return question;
    }

    async addPaper(pipelineId: string, input: NewPaper): Promise<Paper>{
        const known = await PaperModel.findOneBy({ pipelineId, identifier: input.identifier });
        const model = known === null
            ? PaperModel.create({ pipelineId, ...input, position: await nextPosition(PaperModel, { pipelineId }) })
            : Object.assign(known, input);
        const paper = toPaper(await model.save());
        toPipeline(pipelineId, 'paper.changed', { pipelineId, paper });

        return paper;
    }

    async addQuestion(pipelineId: string, input: NewQuestion): Promise<CandidateQuestion>{
        const position = await nextPosition(CandidateQuestionModel, { pipelineId });

        return saveQuestion(CandidateQuestionModel.create({ pipelineId, ...input, isChosen: false, position }));
    }

    async chooseQuestion(pipelineId: string, questionId: string): Promise<CandidateQuestion>{
        const chosen = await findOrThrow(CandidateQuestionModel, { id: questionId, pipelineId }, LiteratureErrors.QuestionNotFound);
        const others = await CandidateQuestionModel.findBy({ pipelineId, isChosen: true });
        for(const other of others.filter((entry) => entry.id !== chosen.id)) await saveQuestion(Object.assign(other, { isChosen: false }));
        const question = await saveQuestion(Object.assign(chosen, { isChosen: true }));
        const pipeline = await pipelineModel(pipelineId);
        await announce(Object.assign(pipeline, { headline: question.headline, question: question.text }));

        return question;
    }
}
