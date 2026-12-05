import { MESSAGE_VERB } from '@/modules/pipelines/utils/labels';
import { clock } from '@/shared/utils/format';
import { useQuery } from '@pollium/readable-react/query/useQuery';
import { Agent, AgentMessage, RESEARCHER } from '@science/contracts/agents/domain';
import { labRoutes } from '@science/contracts/labs/routes';
import { ReactNode } from 'react';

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
    const nameOf = (id: string): string | undefined => id === RESEARCHER ? me.data?.researcher.name : agents.find((agent) => agent.id === id)?.name;
    const from = nameOf(message.fromId);
    const to = nameOf(message.toId);
    if(from === undefined || to === undefined) return null;
    const isObjection = message.kind === 'objection';

    return (
        <li className={`rounded-2xl px-3.5 py-3 transition-colors ${isObjection ? 'bg-stop/[0.06] ring-1 ring-inset ring-stop/15' : 'bg-foreground/[0.03] hover:bg-foreground/[0.05]'} ${isFresh ? 'animate-enter' : ''}`}>
            {isContinued ? null : (
                <div className='mb-1.5 flex items-baseline gap-1.5 text-[12.5px]'>
                    <span className='font-semibold text-foreground'>{from}</span>
                    <span className={isObjection ? 'text-stop' : 'text-faint'}>{MESSAGE_VERB[message.kind]}</span>
                    <span className='min-w-0 truncate font-medium text-foreground/70'>{to}</span>
                    <time dateTime={message.at} className='ms-auto shrink-0 text-[11.5px] text-faint tabular-nums'>{clock(message.at)}</time>
                </div>
            )}
            <p className='text-[13px] leading-[1.6] text-foreground/85'>{richOf(message.body)}</p>
        </li>
    );
};

export default MessageRow;
