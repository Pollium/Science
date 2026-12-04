import Bar from '@/shared/components/Bar';
import Composer, { ComposerTurn } from '@/shared/components/Composer';
import Empty from '@/shared/components/Empty';
import LeadMessage from '@/modules/ideas/components/LeadMessage';
import ResearcherMessage from '@/modules/ideas/components/ResearcherMessage';
import { chooseModel, draftOf, retry, sendTurn } from '@/modules/ideas/utils/lead';
import { gateways } from '@/mock/gateways';
import { ideaFilesOf } from '@/modules/ideas/utils/files';
import { modelLabel } from '@/shared/utils/models';
import { useIdea } from '@/modules/ideas/hooks/use-ideas';
import { useEffect, useRef } from 'react';
import { Link, useParams } from 'react-router-dom';

const IdeaPage = () => {
    const { ideaId = '' } = useParams();
    const idea = useIdea(ideaId);
    const scroller = useRef<HTMLDivElement>(null);
    const last = idea?.turns.at(-1);

    useEffect(() => {
        const node = scroller.current;
        if(node !== null) node.scrollTop = node.scrollHeight;
    }, [idea?.turns.length, last?.text, last?.state]);

    if(idea === undefined) return <Empty>This conversation does not exist in this browser.</Empty>;

    const isBusy = last?.role === 'lead' && (last.state === 'searching' || last.state === 'writing');
    const drafting = idea.turns.filter((turn) => turn.role === 'lead' && turn.state === 'done' && draftOf(turn.text) !== null).at(-1);

    const send = async (turn: ComposerTurn) => sendTurn(idea.id, { text: turn.text, files: await ideaFilesOf(turn.files) });

    return (
        <div className='flex min-h-0 flex-1 flex-col'>
            <Bar actions={idea.draft === null ? null : (
                <Link to={`/pipelines/new?idea=${idea.id}`} className='flex h-7 items-center rounded-full bg-foreground px-3 text-[12.5px] font-medium text-panel transition-opacity hover:opacity-90'>Start pipeline</Link>
            )}>
                <h1 className='truncate text-[13px] font-medium'>{idea.title}</h1>
            </Bar>
            <div ref={scroller} className='min-h-0 flex-1 overflow-y-auto'>
                <ol className='mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 pb-6 pt-8'>
                    {idea.turns.map((turn) => turn.role === 'researcher'
                        ? <ResearcherMessage key={turn.id} turn={turn} />
                        : <LeadMessage key={turn.id} idea={idea} turn={turn} draft={turn.id === drafting?.id ? idea.draft : null} onRetry={() => retry(idea.id)} />)}
                </ol>
            </div>
            <div className='mx-auto w-full max-w-3xl shrink-0 px-4 pb-4'>
                <Composer
                    placeholder='Reply to the lead'
                    isBusy={isBusy}
                    isFocused
                    choice={{ label: 'Model', value: idea.model, options: gateways[0].models, labelOf: modelLabel, onChange: (model) => chooseModel(idea.id, model) }}
                    onSend={(turn) => void send(turn)}
                />
            </div>
        </div>
    );
};

export default IdeaPage;
