import { parsed } from '@/shared/utils/json';
import { Chat, ChatSource, PipelineDraft } from '@science/contracts/chats/domain';
import typia from 'typia';

const FENCE = '```pipeline';
const BLOCK = /```pipeline\s*([\s\S]*?)```/g;

const parseDraft = typia.json.createIsParse<PipelineDraft>();

export const proseOf = (text: string): string => {
    const start = text.indexOf(FENCE);

    return (start === -1 ? text : text.slice(0, start)).trim();
};

export const draftOf = (text: string): PipelineDraft | null => {
    const block = [...text.matchAll(BLOCK)].at(-1)?.[1] ?? '';
    const object = block.slice(block.indexOf('{'), block.lastIndexOf('}') + 1);

    return object === '' ? null : parsed(parseDraft, object);
};

export const sourcesOf = (chat: Chat): ChatSource[] => {
    const all = chat.turns.flatMap((turn) => turn.work.flatMap((step) => step.kind === 'tools' ? step.activities.flatMap((activity) => activity.sources) : []));

    return all.filter((source, index) => all.findIndex((entry) => entry.url === source.url) === index);
};
