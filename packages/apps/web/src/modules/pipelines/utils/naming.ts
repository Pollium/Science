import { Picked } from '@/modules/pipelines/components/ImportDrop';
import { KIND_LABEL } from '@/modules/pipelines/utils/labels';
import { plural } from '@/shared/utils/format';
import { PipelineDraft } from '@science/contracts/chats/domain';
import { PipelineKind } from '@science/contracts/pipelines/domain';

export interface Naming{
    kind: PipelineKind;
    brief: string;
    seeds: string[];
    picked: Picked | null;
    draft: PipelineDraft | null;
}

export interface Named{
    title: string;
    question: string;
    area: string;
}

const TITLE_LENGTH = 80;
const SENTENCE_END = /(?<=[.?!])\s/;
const FULL_STOP = /\.$/;

export const briefOf = (draft: PipelineDraft | null): string => draft === null ? '' : `${draft.area} ${draft.question}`;

const clipped = (text: string): string => {
    const sentence = (text.split(SENTENCE_END)[0] ?? text).replace(FULL_STOP, '');
    if(sentence.length <= TITLE_LENGTH) return sentence;

    const cut = sentence.lastIndexOf(' ', TITLE_LENGTH);

    return `${sentence.slice(0, cut > 0 ? cut : TITLE_LENGTH)}…`;
};

const titleOf = ({ kind, brief, seeds, picked, draft }: Naming): string => {
    if(draft !== null) return draft.title;
    if(kind === 'revision') return picked?.name ?? KIND_LABEL[kind];
    if(brief.trim() !== '') return clipped(brief.trim());

    return `${KIND_LABEL[kind]} from ${plural(seeds.length, 'paper', 'papers')}`;
};

const questionOf = ({ kind, brief, draft }: Naming): string => {
    if(kind === 'revision') return '';
    if(draft !== null && brief === briefOf(draft)) return draft.question;

    return brief.trim();
};

export const namingOf = (naming: Naming): Named => ({ title: titleOf(naming), question: questionOf(naming), area: naming.draft?.area ?? '' });
