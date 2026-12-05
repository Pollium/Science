import PaperDraftModel from '@/modules/papers/models/PaperDraft';
import { toPipeline } from '@/modules/pipelines/services/live';
import { ownedPipeline } from '@/modules/pipelines/services/owned';
import { PaperDraft } from '@science/contracts/papers/domain';

export type NewDraft = Omit<PaperDraft, 'pipelineId'>;

const toDraft = (draft: PaperDraftModel): PaperDraft => ({
    pipelineId: draft.pipelineId,
    title: draft.title,
    authors: draft.authors,
    abstract: draft.abstract,
    sections: draft.sections,
    figures: draft.figures,
    words: draft.words,
    pages: draft.pages
});

export default class DraftService{
    async listOf(labId: string, pipelineId: string): Promise<PaperDraft[]>{
        await ownedPipeline(labId, pipelineId);
        const drafts = await PaperDraftModel.findBy({ pipelineId });

        return drafts.map(toDraft);
    }

    async save(pipelineId: string, input: NewDraft): Promise<PaperDraft>{
        const known = await PaperDraftModel.findOneBy({ pipelineId });
        const model = known === null ? PaperDraftModel.create({ pipelineId, ...input }) : Object.assign(known, input);
        const draft = toDraft(await model.save());
        toPipeline(pipelineId, 'draft.changed', draft);

        return draft;
    }
}
