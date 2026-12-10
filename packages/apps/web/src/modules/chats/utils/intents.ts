import { CommandCopy, ComposerIntent } from '@/shared/utils/commands';
import { ChatIntent } from '@science/contracts/chats/domain';
import { Boxes, Cpu, FileUp, Sparkles } from 'lucide-react';
import typia from 'typia';

const isIntent = typia.createIs<ChatIntent>();

export const INTENTS: ComposerIntent[] = [
    {
        key: 'frontier',
        label: 'Research an open question',
        name: 'Frontier research',
        prompt: 'Which area, or which hunch?',
        description: 'A question nobody has answered, shown to be open and then answered',
        keywords: 'frontier open question gap research investigar pregunta abierta',
        icon: Sparkles
    },
    {
        key: 'methods',
        label: 'Write a methods paper',
        name: 'Methods paper',
        prompt: 'Which method should the new one beat?',
        description: 'A new method measured against the published ones on the same data',
        keywords: 'methods method benchmark baseline metodo',
        icon: Boxes
    },
    {
        key: 'revision',
        label: 'Improve a paper',
        name: 'Revision',
        prompt: 'Attach the LaTeX project and say what worries you',
        description: 'Critique and rewrite a .tex project you attach',
        keywords: 'revision improve import paper latex tex revisar mejorar',
        icon: FileUp
    }
];

export const MODEL_COMMAND: CommandCopy = {
    label: 'Choose the model',
    description: 'Which model the lead answers with',
    keywords: 'model modelo claude opus sonnet gemini',
    icon: Cpu
};

export const intentOf = (key: string | null): ChatIntent | null => key !== null && isIntent(key) ? key : null;

export const intentCopy = (intent: ChatIntent): ComposerIntent | undefined => INTENTS.find((entry) => entry.key === intent);
