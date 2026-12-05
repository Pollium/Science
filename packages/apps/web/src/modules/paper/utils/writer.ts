import { roleModels } from '@/mock/gateways';
import { ChatMessage } from '@/shared/utils/gateway';
import { ChatFile } from '@science/contracts/chats/domain';

interface Request{
    path: string;
    file: string;
    passage: string;
    fromLine: number;
    toLine: number;
    request: string;
    attached: ChatFile[];
}

const FENCE_OPEN = /^\s*```[a-z]*\n?/i;
const FENCE_CLOSE = /\n?`{1,3}\s*$/;

export const WRITER_MODEL = roleModels.find((entry) => entry.role === 'writer')?.model ?? 'claude-opus-5-5';

export const WRITER_TOKENS = 2_400;

const ANCHOR = `Classifiers have been validated where validation is easiest.
Ackland and Jones tested their bond-angle method on perfect and thermally perturbed lattices, Stukowski compared adaptive common neighbour analysis with its predecessors in the same way, and Larsen and coworkers showed that polyhedral template matching tolerates strong thermal noise in bulk crystals.
Each of these tests counts the atoms labelled correctly in a crystal that has no defects.
Because a defect holds a few atoms in a million, a test of this kind cannot tell whether the defect survives.`;

const WRITER_PROMPT = `You are the writer in Science's research fleet, editing a LaTeX paper together with the researcher who owns it. The researcher has chosen a passage and asked for a change. Return that passage rewritten to do what they ask, and nothing else.

Keep every LaTeX command, citation key, label, cross-reference, unit and equation exactly as it is unless the request is about them. Never add a number, a result, a citation or a claim that is not already in the file, and never drop a caveat the evidence needs. When a request would change the science, make the smallest edit that honours it and leave each claim only as strong as the file supports.

Write the way the best paragraphs of this file are written. Each paragraph is one step of the argument, told as a story, with what the reader already knows at the start of a sentence and what is new at the end. Join ideas with the logical relation they really have, such as because, so, but or although, and only where the reader needs it. Write connected sentences rather than lists, and use a colon, a semicolon or a dash only when no other construction does the job. Let sentence length follow the thought, mostly between 12 and 30 words. Make the people and things that act the subjects of sentences and their actions the verbs. Prefer the plain, specific word and use the same word for the same thing throughout.

This paragraph from another paper shows the register to aim for. Take its rhythm, never its content.

${ANCHOR}

Put one sentence on each line, as the source does. Reply with the rewritten passage alone, with no code fence, no quotation marks and no comment before or after it.`;

const attachmentsOf = (attached: ChatFile[]): string => attached.filter((entry) => entry.text !== '').map((entry) => `\n\nThe researcher attached ${entry.name}.\n\n${entry.text}`).join('');

export const writerMessages = ({ path, file, passage, fromLine, toLine, request, attached }: Request): ChatMessage[] => [
    { role: 'system', content: WRITER_PROMPT },
    {
        role: 'user',
        content: `The file is ${path}. Here it is in full, for context.\n\n${file}\n\nThe passage to change is ${fromLine === toLine ? `line ${fromLine}` : `lines ${fromLine} to ${toLine}`}.\n\n${passage}${attachmentsOf(attached)}\n\nThe researcher asks: ${request}`
    }
];

export const cleaned = (text: string): string => text.replace(FENCE_OPEN, '').replace(FENCE_CLOSE, '').replace(/\s+$/, '');
