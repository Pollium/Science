import Meter from '@/shared/components/Meter';
import StatusText from '@/shared/components/StatusText';
import { SpotlightPreview as Preview } from '@/modules/home/utils/spotlight';

const BACK_CARD = 'absolute right-[7%] top-[12%] h-[70%] w-[56%] overflow-hidden rounded-xl border border-white/25 bg-white/15 backdrop-blur-md';
const FRONT_CARD = 'absolute right-[17%] top-[20%] h-[68%] w-[58%] overflow-hidden rounded-xl bg-white shadow-[0_18px_50px_rgba(0,0,0,0.35)]';

const Front = ({ preview }: { preview: Preview }) => {
    if(preview.kind === 'page') return <img src={preview.front} alt='' className='w-full' />;
    if(preview.kind === 'figure') return <img src={preview.src} alt='' className='h-full w-full object-contain p-3' />;
    if(preview.kind === 'question'){
        return (
            <div className='flex h-full flex-col gap-3 p-4 text-[#141414]'>
                <span className='text-[11px] font-medium text-[#1a7f55]'>Unanswered in {preview.sources} sources</span>
                <p className='line-clamp-4 text-[12.5px] font-medium leading-[1.45]'>{preview.text}</p>
                <span className='mt-auto flex items-center gap-2 text-[11px] text-[#6b6f76]'>
                    <Meter value={preview.coverage} label='Estimated coverage of the literature' />
                    <span className='shrink-0 tabular-nums'>{Math.round(preview.coverage * 100)}%</span>
                </span>
            </div>
        );
    }

    return (
        <ul className='flex h-full flex-col justify-center divide-y divide-black/5 px-4 text-[12px] text-[#141414]'>
            {preview.agents.map((agent) => (
                <li key={agent.name} className='flex items-center justify-between py-2'>
                    <span className='font-medium'>{agent.name}</span>
                    <StatusText tone={agent.tone}>{agent.status}</StatusText>
                </li>
            ))}
        </ul>
    );
};

const SpotlightPreview = ({ preview }: { preview: Preview }) => (
    <div aria-hidden='true' className='relative hidden h-full w-[42%] shrink-0 sm:block'>
        <div className={BACK_CARD}>
            {preview.kind === 'page' ? <img src={preview.back} alt='' className='w-full rounded-xl opacity-60' /> : null}
        </div>
        <div className={FRONT_CARD}>
            <Front preview={preview} />
        </div>
    </div>
);

export default SpotlightPreview;
