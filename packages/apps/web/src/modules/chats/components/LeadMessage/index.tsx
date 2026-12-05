import ProposalCard from '@/modules/chats/components/ProposalCard';
import SearchTrace from '@/modules/chats/components/SearchTrace';
import Shimmer from '@/shared/components/Shimmer';
import { proseOf } from '@/modules/chats/utils/lead';
import { Chat, ChatTurn, PipelineDraft } from '@science/contracts/chats/domain';

interface LeadMessageProps{
    chat: Chat;
    turn: ChatTurn;
    draft: PipelineDraft | null;
    onRetry: () => void;
}

const LeadMessage = ({ chat, turn, draft, onRetry }: LeadMessageProps) => {
    const paragraphs = proseOf(turn.text).split(/\n{2,}/).filter((paragraph) => paragraph.trim() !== '');

    return (
        <li className='flex flex-col gap-3'>
            {turn.state === 'searching' ? <Shimmer>Searching the literature</Shimmer> : null}
            {turn.search === null || turn.search.sources.length === 0 ? null : <SearchTrace search={turn.search} />}
            {turn.state === 'writing' && paragraphs.length === 0 ? <Shimmer>Thinking</Shimmer> : null}
            {paragraphs.length === 0 ? null : (
                <div className='flex flex-col gap-3 text-[15px] leading-relaxed text-foreground'>
                    {paragraphs.map((paragraph, index) => <p key={index} className='whitespace-pre-line break-words'>{paragraph}</p>)}
                </div>
            )}
            {turn.state === 'writing' && paragraphs.length > 0 ? <Shimmer>Writing</Shimmer> : null}
            {turn.state === 'failed' ? (
                <p className='flex items-center gap-2 text-[13px] text-muted'>
                    The gateway did not answer.
                    <button type='button' onClick={onRetry} className='font-medium text-foreground hover:underline'>Try again</button>
                </p>
            ) : null}
            {draft === null || turn.state !== 'done' ? null : <ProposalCard chat={chat} draft={draft} />}
        </li>
    );
};

export default LeadMessage;
