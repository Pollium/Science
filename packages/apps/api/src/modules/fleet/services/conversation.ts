import ChatTurn from '@/modules/chats/models/ChatTurn';
import { proseOf } from '@/modules/chats/services/drafts';
import { turnsOf } from '@/modules/chats/services/turns';
import { ChatFile, ChatSource } from '@science/contracts/chats/domain';

interface Passage{
    heading: string;
    text: string;
}

const CONVERSATION_CHARS = 40_000;
const OPENING = 'They planned it in a chat with Science\'s lead, who talks with researchers before a pipeline starts and is not the fleet\'s lead. The chat follows oldest first, with the text of the files they attached and the sources its searches returned. Where a part was too long to keep whole it is cut, and the cut says how much was left out.';

const fileOf = (file: ChatFile): Passage => ({ heading: `The researcher attached ${file.name}:`, text: file.text === '' ? 'Its text is not available here.' : file.text });

const passagesOf = (turn: ChatTurn): Passage[] => {
    if(turn.role === 'lead') return [{ heading: 'The chat\'s lead:', text: proseOf(turn.text) }];

    return [{ heading: 'The researcher:', text: turn.text.trim() }, ...turn.files.map(fileOf)];
};

const sourcesOf = (turns: ChatTurn[]): ChatSource[] => {
    const all = turns.flatMap((turn) => turn.work.flatMap((step) => step.kind === 'tools' ? step.activities.flatMap((activity) => activity.sources) : []));

    return all.filter((source, index) => all.findIndex((entry) => entry.url === source.url) === index);
};

const sourcesPassage = (sources: ChatSource[]): Passage => ({ heading: 'The sources the chat\'s searches returned:', text: sources.map((source) => `- ${source.title}, ${source.url}`).join('\n') });

const capOf = (lengths: number[]): number => {
    const ascending = [...lengths].sort((first, second) => first - second);
    let left = CONVERSATION_CHARS;
    for(const [index, length] of ascending.entries()){
        const share = Math.floor(left / (ascending.length - index));
        if(length > share) return share;
        left -= length;
    }

    return Number.POSITIVE_INFINITY;
};

const cut = (text: string, cap: number): string => text.length <= cap ? text : `${text.slice(0, cap)}\n[${text.length - cap} more characters were cut here.]`;

export const conversationOf = async (chatId: string): Promise<string> => {
    const turns = await turnsOf(chatId);
    const passages = [...turns.filter((turn) => turn.state === 'done').flatMap(passagesOf), sourcesPassage(sourcesOf(turns))].filter((passage) => passage.text !== '');
    if(passages.length === 0) return '';
    const cap = capOf(passages.map((passage) => passage.text.length));

    return [OPENING, ...passages.map(({ heading, text }) => `${heading}\n${cut(text, cap)}`)].join('\n\n');
};
