import Composer, { ComposerTurn } from '@/shared/components/Composer';
import { chatFilesOf } from '@/shared/utils/files';
import { modelLabel } from '@/shared/utils/models';
import { useLeadModels } from '@/modules/chats/hooks/use-lead-models';
import { toastFailure } from '@/modules/chats/utils/copy';
import { INTENTS, MODEL_COMMAND, intentOf } from '@/modules/chats/utils/intents';
import { setData } from '@pollium/readable-react/query/data';
import { useMutation } from '@pollium/readable-react/query/useMutation';
import { chatRoutes } from '@science/contracts/chats/routes';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const NewChat = () => {
    const navigate = useNavigate();
    const { models, lead } = useLeadModels();
    const [chosen, setChosen] = useState<string | null>(null);
    const model = chosen ?? lead;
    const startChat = useMutation(chatRoutes.start);

    const start = async (turn: ComposerTurn): Promise<boolean> => {
        try{
            const chat = await startChat.run({ body: { model, text: turn.text, files: await chatFilesOf(turn.files), intent: intentOf(turn.intent) } });
            setData(chatRoutes.read, { path: { id: chat.id } }, chat);
            void navigate(`/chats/${chat.id}`);

            return true;
        }catch(cause){
            toastFailure(cause);

            return false;
        }
    };

    return (
        <div className='flex flex-col gap-8'>
            <h1 className='heading-reveal text-center text-[30px] font-semibold tracking-[-0.025em] text-foreground sm:text-[36px]'>What do you want to research?</h1>
            <Composer
                placeholder='Describe an idea or attach your papers'
                isFocused
                isBusy={startChat.loading}
                intents={INTENTS}
                choice={{ label: 'Model', value: model, options: models, labelOf: modelLabel, command: MODEL_COMMAND, onChange: setChosen }}
                onSend={start}
            />
        </div>
    );
};

export default NewChat;
