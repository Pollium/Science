import Bar from '@/shared/components/Bar';
import Composer, { ComposerTurn } from '@/shared/components/Composer';
import Empty from '@/shared/components/Empty';
import ChatOmnibar from '@/modules/chats/components/ChatOmnibar';
import LeadMessage from '@/modules/chats/components/LeadMessage';
import ResearcherMessage from '@/modules/chats/components/ResearcherMessage';
import { useLeadModels } from '@/modules/chats/hooks/use-lead-models';
import { useLiveChat } from '@/modules/chats/hooks/use-live-chat';
import { chatCopy, toastFailure } from '@/modules/chats/utils/copy';
import { INTENTS, MODEL_COMMAND, intentOf } from '@/modules/chats/utils/intents';
import { draftOf } from '@/modules/chats/utils/lead';
import { chatFilesOf } from '@/shared/utils/files';
import { modelLabel } from '@/shared/utils/models';
import { setData } from '@pollium/readable-react/query/data';
import { useMutation } from '@pollium/readable-react/query/useMutation';
import { useQuery } from '@pollium/readable-react/query/useQuery';
import { Chat } from '@science/contracts/chats/domain';
import { chatRoutes } from '@science/contracts/chats/routes';
import { useEffect, useRef } from 'react';
import { Link, useParams } from 'react-router-dom';

const ChatPage = () => {
    const { chatId = '' } = useParams();
    const path = { id: chatId };
    const query = useQuery(chatRoutes.read, { path });
    const chat = query.data;
    const { models } = useLeadModels();
    const sendTurn = useMutation(chatRoutes.send, { path });
    const retryTurn = useMutation(chatRoutes.retry, { path });
    const chooseModel = useMutation(chatRoutes.chooseModel, {
        path,
        optimistic: ({ model }) => setData(chatRoutes.read, { path }, (current) => current === undefined ? undefined : { ...current, model })
    });
    const scroller = useRef<HTMLDivElement>(null);
    const last = chat?.turns.at(-1);
    useLiveChat(chatId);

    useEffect(() => {
        const node = scroller.current;
        if(node !== null) node.scrollTop = node.scrollHeight;
    }, [chat?.turns.length, last?.text, last?.state]);

    if(chat === null) return query.loading ? null : <Empty>{chatCopy(query.error)}</Empty>;

    const isBusy = sendTurn.loading || retryTurn.loading || last?.role === 'lead' && (last.state === 'working' || last.state === 'writing');
    const drafting = chat.turns.filter((turn) => turn.role === 'lead' && turn.state === 'done' && draftOf(turn.text) !== null).at(-1);

    const answered = async (sent: Promise<Chat>): Promise<boolean> => {
        try{
            setData(chatRoutes.read, { path }, await sent);

            return true;
        }catch(cause){
            toastFailure(cause);

            return false;
        }
    };

    const send = async (turn: ComposerTurn) => answered(sendTurn.run({ body: { text: turn.text, files: await chatFilesOf(turn.files), intent: intentOf(turn.intent) } }));

    const choose = async (model: string) => {
        try{
            await chooseModel.run({ body: { model } });
        }catch(cause){
            toastFailure(cause);
        }
    };

    return (
        <div className='flex min-h-0 flex-1 flex-col'>
            <Bar center={<ChatOmnibar />} actions={chat.draft === null ? null : (
                <Link to={`/pipelines/new?chat=${chat.id}`} className='flex h-7 items-center rounded-full bg-foreground px-3 text-[12.5px] font-medium text-panel transition-opacity hover:opacity-90'>Start pipeline</Link>
            )}>
                <h1 className='sr-only'>{chat.title}</h1>
            </Bar>
            <div ref={scroller} className='min-h-0 flex-1 overflow-y-auto'>
                <ol className='mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 pb-6 pt-8'>
                    {chat.turns.map((turn) => turn.role === 'researcher'
                        ? <ResearcherMessage key={turn.id} turn={turn} />
                        : <LeadMessage key={turn.id} chat={chat} turn={turn} draft={turn.id === drafting?.id ? chat.draft : null} onRetry={() => void answered(retryTurn.run())} />)}
                </ol>
            </div>
            <div className='mx-auto w-full max-w-3xl shrink-0 px-4 pb-4'>
                <Composer
                    placeholder='Reply to the lead'
                    isBusy={isBusy}
                    isFocused
                    intents={INTENTS}
                    choice={{ label: 'Model', value: chat.model, options: models, labelOf: modelLabel, command: MODEL_COMMAND, onChange: (model) => void choose(model) }}
                    onSend={send}
                />
            </div>
        </div>
    );
};

export default ChatPage;
