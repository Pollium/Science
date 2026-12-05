import Composer, { ComposerTurn } from '@/shared/components/Composer';
import { chatFilesOf } from '@/shared/utils/files';
import { gateways, roleModels } from '@/mock/gateways';
import { modelLabel } from '@/shared/utils/models';
import { INTENTS, MODEL_COMMAND, intentOf } from '@/modules/chats/utils/intents';
import { startChat } from '@/modules/chats/utils/lead';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const NewChat = () => {
    const navigate = useNavigate();
    const gateway = gateways[0];
    const [model, setModel] = useState(roleModels.find((entry) => entry.role === 'lead')?.model ?? gateway.models[0]);

    const start = async (turn: ComposerTurn) => {
        const id = startChat({ text: turn.text, files: await chatFilesOf(turn.files), intent: intentOf(turn.intent) }, model);
        void navigate(`/chats/${id}`);
    };

    return (
        <div className='flex flex-col gap-8'>
            <h1 className='heading-reveal text-center text-[30px] font-semibold tracking-[-0.025em] text-foreground sm:text-[36px]'>What do you want to research?</h1>
            <Composer
                placeholder='Describe an idea or attach your papers'
                isFocused
                intents={INTENTS}
                choice={{ label: 'Model', value: model, options: gateway.models, labelOf: modelLabel, command: MODEL_COMMAND, onChange: setModel }}
                onSend={(turn) => void start(turn)}
            />
        </div>
    );
};

export default NewChat;
