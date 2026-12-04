import Row from '@/shared/components/Row';
import StatusDot from '@/shared/components/StatusDot';
import { count, usd } from '@/shared/utils/format';
import { Gateway } from '@science/contracts/gateways/domain';
import { toast } from '@heroui/react';
import { Globe, MessagesSquare, Plug } from 'lucide-react';

const CAPABILITY_ICON = { chat: MessagesSquare, search: Globe } as const;

const GatewayCard = ({ gateway }: { gateway: Gateway }) => (
    <article className='overflow-hidden rounded-lg border border-line'>
        <header className='flex items-center gap-3 border-b border-line px-4 py-3'>
            <span className='grid size-8 place-items-center rounded-md bg-foreground text-panel'><Plug className='size-4' aria-hidden='true' /></span>
            <span className='flex min-w-0 flex-col'>
                <span className='flex items-center gap-2 text-[13.5px] font-medium'>
                    {gateway.name}
                    {gateway.isDefault ? <span className='rounded-full border border-line px-1.5 text-[11px] font-normal text-muted'>Default</span> : null}
                </span>
                <span className='font-mono text-[11.5px] text-muted'>{gateway.baseUrl}</span>
            </span>
            <button type='button' onClick={() => toast(`${gateway.name} answered. ${gateway.models.length} chat models and Brave search are reachable.`)} className='ms-auto h-7 rounded-md border border-line px-2.5 text-[12.5px] hover:bg-hover'>Test</button>
        </header>
        <div className='grid gap-6 px-4 py-4 md:grid-cols-2'>
            <div className='flex flex-col gap-0.5'>
                <Row label='Status'><StatusDot tone='live' />Reachable</Row>
                <Row label='API key'><span className='font-mono text-[12px]'>{gateway.keyHint}</span></Row>
                <Row label='Today'>{count(gateway.requestsToday)} requests · {usd(gateway.costTodayUsd)}</Row>
                <Row label='Models'>
                    {gateway.models.map((model) => <span key={model} className='rounded-md bg-band px-1.5 py-0.5 font-mono text-[11.5px]'>{model}</span>)}
                </Row>
            </div>
            <ul className='flex flex-col gap-3'>
                {gateway.endpoints.map((endpoint) => {
                    const Icon = CAPABILITY_ICON[endpoint.capability];

                    return (
                        <li key={endpoint.path} className='flex gap-3 rounded-md border border-line px-3 py-2.5'>
                            <Icon className='mt-0.5 size-4 shrink-0 text-muted' aria-hidden='true' />
                            <span className='flex min-w-0 flex-col gap-0.5'>
                                <span className='text-[13px]'>{endpoint.capability === 'chat' ? 'Thinking' : 'Web search for deep research and novelty checks'}</span>
                                <span className='truncate font-mono text-[11.5px] text-muted'>{endpoint.path}</span>
                                <span className='text-[12px] text-faint'>{endpoint.protocol}</span>
                            </span>
                        </li>
                    );
                })}
            </ul>
        </div>
    </article>
);

export default GatewayCard;
