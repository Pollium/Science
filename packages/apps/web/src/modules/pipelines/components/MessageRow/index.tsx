import { MESSAGE_VERB } from '@/modules/pipelines/utils/labels';
import { headlineOf } from '@/modules/pipelines/utils/messages';
import { clock } from '@/shared/utils/format';
import { useQuery } from '@pollium/readable-react/query/useQuery';
import { Agent, AgentMessage, RESEARCHER } from '@science/contracts/agents/domain';
import { labRoutes } from '@science/contracts/labs/routes';
import { ChevronDown } from 'lucide-react';
import { ReactNode, useState } from 'react';

interface MessageRowProps{
    message: AgentMessage;
    agents: Agent[];
    isFresh?: boolean;
    isContinued?: boolean;
}

const PATH = /([A-Za-z][\w-]*(?:\/[\w.-]*[\w-])+|[A-Za-z][\w-]*\.(?:pdf|md|csv|parquet|tex|bib|py|json|svg)\b)/g;

const richOf = (body: string): ReactNode[] => body.split(PATH).map((part, index) => index % 2 === 1
    ? <span key={index} className='rounded-md bg-foreground/[0.07] px-1 py-px text-[12px] text-foreground'>{part}</span>
    : part);

const MessageRow = ({ message, agents, isFresh = false, isContinued = false }: MessageRowProps) => {
    const me = useQuery(labRoutes.me, {}, { staleMs: Infinity });
    const [isOpen, setOpen] = useState(false);
    const nameOf = (id: string): string | undefined => id === RESEARCHER ? me.data?.researcher.name : agents.find((agent) => agent.id === id)?.name;
    const from = nameOf(message.fromId);
    const to = nameOf(message.toId);
    if(from === undefined || to === undefined) return null;
    const isObjection = message.kind === 'objection';
    const { head, rest } = headlineOf(message.body);
    const hasRest = rest !== '';
    const bodyId = `message-${message.id}`;
    const chevronTop = isContinued ? 'mt-0.5' : 'mt-[1.65rem]';

    const content = (
        <span className='flex min-w-0 flex-col'>
            {isContinued ? null : (
                <span className='mb-1.5 flex items-baseline gap-1.5 text-[12px]'>
                    <span className='font-semibold text-foreground'>{from}</span>
                    <span className={isObjection ? 'text-stop' : 'text-faint'}>{MESSAGE_VERB[message.kind]}</span>
                    <span className='min-w-0 truncate font-medium text-foreground/70'>{to}</span>
                    <time dateTime={message.at} className='ms-auto shrink-0 text-[11.5px] text-faint tabular-nums'>{clock(message.at)}</time>
                </span>
            )}
            <span className={`break-words text-[13.5px] font-medium leading-[1.45] tracking-[-0.005em] text-foreground ${isOpen ? '' : 'line-clamp-3'}`}>{richOf(head)}</span>
            {hasRest ? <span id={bodyId} className={`mt-1.5 break-words text-[12.5px] leading-[1.6] text-muted ${isOpen ? 'whitespace-pre-line' : 'line-clamp-2'}`}>{richOf(rest)}</span> : null}
        </span>
    );

    return (
        <li className={`border-b border-line last:border-b-0 ${isObjection ? 'bg-stop/[0.05]' : ''} ${isFresh ? 'animate-enter' : ''}`}>
            {hasRest ? (
                <button type='button' aria-expanded={isOpen} aria-controls={bodyId} onClick={() => setOpen(!isOpen)} className='grid w-full grid-cols-[minmax(0,1fr)_1rem] items-start gap-x-2 px-4 py-3 text-left transition-colors hover:bg-hover motion-reduce:transition-none'>
                    {content}
                    <ChevronDown aria-hidden='true' className={`${chevronTop} size-3.5 text-faint transition-transform duration-300 ease-emphasized motion-reduce:transition-none ${isOpen ? 'rotate-180 text-foreground' : ''}`} />
                </button>
            ) : (
                <div className='px-4 py-3'>{content}</div>
            )}
        </li>
    );
};

export default MessageRow;
