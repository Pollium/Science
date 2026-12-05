import { parsed } from '@/modules/chats/services/json';
import { PipelineDraft, TurnInput } from '@science/contracts/chats/domain';
import typia from 'typia';

const TITLE_CHARS = 64;
const BLOCK = /```pipeline\s*([\s\S]*?)```/g;

const parseDraft = typia.json.createIsParse<PipelineDraft>();

export const titleOf = (turn: TurnInput): string => {
    const text = turn.text === '' ? turn.files[0]?.name ?? '' : turn.text;
    const line = text.split('\n')[0].trim();
    if(line.length <= TITLE_CHARS) return line === '' ? 'New chat' : line;

    return `${line.slice(0, line.lastIndexOf(' ', TITLE_CHARS))}…`;
};

export const draftOf = (text: string): PipelineDraft | null => {
    const block = [...text.matchAll(BLOCK)].at(-1)?.[1] ?? '';
    const object = block.slice(block.indexOf('{'), block.lastIndexOf('}') + 1);

    return object === '' ? null : parsed(parseDraft, object);
};

export const proseOf = (text: string): string => text.replace(BLOCK, '').trim();
