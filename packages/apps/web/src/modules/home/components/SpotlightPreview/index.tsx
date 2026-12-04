import Meter from '@/shared/components/Meter';
import StatusText from '@/shared/components/StatusText';
import { SpotlightPreview as Preview } from '@/modules/home/utils/spotlight';

const BACK_CARD = 'spot-back absolute right-[5%] top-[13%] h-[62%] w-[66%] overflow-hidden rounded-xl border border-white/25 bg-white/15 backdrop-blur-md';
const FRONT_CARD = 'spot-front absolute right-[13%] top-[24%] h-[60%] w-[74%] overflow-hidden rounded-xl bg-white shadow-[0_18px_50px_rgba(0,0,0,0.35)]';

const Back = ({ preview }: { preview: Preview }) => {
    if(preview.kind === 'page') return <img src={preview.back} alt='' className='w-full opacity-60' />;
    if(preview.kind === 'screen') return <p className='px-3 pt-3 text-[10.5px] leading-[1.5] text-white/85'>{preview.command}</p>;

    return null;
};

const Front = ({ preview }: { preview: Preview }) => {
    if(preview.kind === 'page') return <img src={preview.front} alt='' className='w-full' />;
    if(preview.kind === 'screen') return <img src={preview.src} alt='' className='h-full w-full object-cover object-left-top' />;
    if(preview.kind === 'question'){
        return (
            <div className='flex h-full flex-col gap-2 p-3.5 text-[#141414]'>
                <span className='text-[10.5px] font-medium text-[#1a7f55]'>Unanswered in {preview.sources} sources</span>
                <p className='line-clamp-4 text-[11.5px] font-medium leading-[1.45]'>{preview.text}</p>
                <span className='mt-auto flex items-center gap-2 text-[10.5px] text-[#6b6f76]'>
                    <Meter value={preview.coverage} label='Estimated coverage of the literature' />
                    <span className='shrink-0 tabular-nums'>{Math.round(preview.coverage * 100)}%</span>
                </span>
            </div>
        );
    }
    if(preview.kind === 'rewrite'){
        return (
            <div className='flex h-full flex-col justify-center gap-2 p-3.5 text-[11px] leading-[1.45]'>
                <span className='font-medium text-[#6b6f76]'>Editor</span>
                <p className='text-[#9a9ca3] line-through decoration-[#d4a017]'>{preview.before}</p>
                <p className='text-[#141414]'>{preview.after}</p>
            </div>
        );
    }

    return (
        <ul className='flex h-full flex-col justify-center divide-y divide-black/5 px-3.5 text-[11.5px] text-[#141414]'>
            {preview.agents.map((agent) => (
                <li key={agent.name} className='flex items-center justify-between py-1.5'>
                    <span className='font-medium'>{agent.name}</span>
                    <StatusText tone={agent.tone}>{agent.status}</StatusText>
                </li>
            ))}
        </ul>
    );
};

const SpotlightPreview = ({ preview }: { preview: Preview }) => (
    <div aria-hidden='true' className='relative hidden h-full w-[46%] shrink-0 sm:block'>
        <div className={BACK_CARD}><Back preview={preview} /></div>
        <div className={FRONT_CARD}><Front preview={preview} /></div>
    </div>
);

export default SpotlightPreview;
