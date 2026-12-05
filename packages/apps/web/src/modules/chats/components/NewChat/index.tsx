import Composer, { ComposerTurn } from '@/shared/components/Composer';
import { chatFilesOf } from '@/modules/chats/utils/files';
import { gateways, roleModels } from '@/mock/gateways';
import { modelLabel } from '@/shared/utils/models';
import { startChat } from '@/modules/chats/utils/lead';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const NewChat = () => {
    const navigate = useNavigate();
    const gateway = gateways[0];
    const [model, setModel] = useState(roleModels.find((entry) => entry.role === 'lead')?.model ?? gateway.models[0]);

    const start = async (turn: ComposerTurn) => {
        const id = startChat({ text: turn.text, files: await chatFilesOf(turn.files) }, model);
        void navigate(`/chats/${id}`);
    };

    return (
        <div className='flex flex-col gap-8'>
            <h1 className='heading-reveal text-center text-[30px] font-semibold tracking-[-0.025em] text-foreground sm:text-[36px]'>What do you want to research?</h1>
            <Composer
                placeholder='Describe an idea or attach your papers'
                isFocused
                choice={{ label: 'Model', value: model, options: gateway.models, labelOf: modelLabel, onChange: setModel }}
                onSend={(turn) => void start(turn)}
            />
        </div>
    );
};

export default NewChat;
