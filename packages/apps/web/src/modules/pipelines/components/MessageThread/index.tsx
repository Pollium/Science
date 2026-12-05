import MessageRow from '@/modules/pipelines/components/MessageRow';
import { Agent, AgentMessage } from '@science/contracts/agents/domain';
import { Ref } from 'react';

interface MessageThreadProps{
    messages: AgentMessage[];
    agents: Agent[];
    freshCount?: number;
    className?: string;
    ref?: Ref<HTMLOListElement>;
}

interface Day{
    label: string;
    messages: AgentMessage[];
}

const DAY_MS = 86_400_000;
const CONTINUE_MS = 15 * 60_000;
const dayFormat = new Intl.DateTimeFormat('en', { weekday: 'long', month: 'short', day: 'numeric' });

const labelOf = (iso: string): string => {
    const day = new Date(iso).toDateString();
    if(day === new Date().toDateString()) return 'Today';
    if(day === new Date(Date.now() - DAY_MS).toDateString()) return 'Yesterday';

    return dayFormat.format(new Date(iso));
};

const daysOf = (messages: AgentMessage[]): Day[] => messages.reduce<Day[]>((days, message) => {
    const label = labelOf(message.at);
    const last = days.at(-1);
    if(last !== undefined && last.label === label) return [...days.slice(0, -1), { label, messages: [...last.messages, message] }];

    return [...days, { label, messages: [message] }];
}, []);

const continues = (previous: AgentMessage | undefined, message: AgentMessage): boolean => previous !== undefined
    && previous.fromId === message.fromId
    && previous.toId === message.toId
    && previous.kind === message.kind
    && Date.parse(message.at) - Date.parse(previous.at) < CONTINUE_MS;

const MessageThread = ({ messages, agents, freshCount = 0, className = '', ref }: MessageThreadProps) => (
    <ol ref={ref} className={`flex flex-col px-3 pb-3 ${className}`}>
        {daysOf(messages).map((day) => (
            <li key={day.label} className='flex flex-col'>
                <span className='sticky top-0 z-10 flex items-center gap-3 bg-panel/90 py-2.5 text-[11.5px] font-medium text-faint backdrop-blur'>
                    <span className='h-px flex-1 bg-line' aria-hidden='true' />
                    {day.label}
                    <span className='h-px flex-1 bg-line' aria-hidden='true' />
                </span>
                <ul className='flex flex-col gap-1.5'>
                    {day.messages.map((message, index) => (
                        <MessageRow
                            key={message.id}
                            message={message}
                            agents={agents}
                            isContinued={continues(day.messages[index - 1], message)}
                            isFresh={messages.indexOf(message) >= messages.length - freshCount}
                        />
                    ))}
                </ul>
            </li>
        ))}
    </ol>
);

export default MessageThread;
