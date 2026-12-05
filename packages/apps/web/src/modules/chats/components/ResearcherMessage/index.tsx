import { intentCopy } from '@/modules/chats/utils/intents';
import { ChatTurn } from '@science/contracts/chats/domain';

const ResearcherMessage = ({ turn }: { turn: ChatTurn }) => {
    const intent = turn.intent === null ? undefined : intentCopy(turn.intent);

    return (
        <li className='flex flex-col items-end gap-1.5'>
            {intent === undefined ? null : (
                <span className='flex h-7 items-center gap-1.5 rounded-full bg-foreground/[0.06] px-3 text-[12px] text-muted'>
                    <intent.icon className='size-3.5 shrink-0' aria-hidden='true' />
                    {intent.name}
                </span>
            )}
            {turn.files.length === 0 ? null : (
                <ul className='flex max-w-[78%] flex-wrap justify-end gap-1.5'>
                    {turn.files.map((file) => <li key={file.name} className='flex h-7 max-w-full items-center rounded-full bg-foreground/[0.06] px-3 text-[12px] text-muted'><span className='truncate'>{file.name}</span></li>)}
                </ul>
            )}
            {turn.text === '' ? null : <p className='max-w-[78%] whitespace-pre-wrap break-words rounded-2xl bg-foreground/[0.06] px-4 py-2.5 text-[15px] leading-relaxed text-foreground'>{turn.text}</p>}
        </li>
    );
};

export default ResearcherMessage;
