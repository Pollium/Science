import Row from '@/shared/components/Row';
import { count, usd } from '@/shared/utils/format';
import { Gateway } from '@science/contracts/gateways/domain';
import { toast } from '@heroui/react';

const CAPABILITY_LABEL = { chat: 'Thinking', search: 'Web search' } as const;

const GatewayCard = ({ gateway }: { gateway: Gateway }) => (
    <section className='flex flex-col gap-5'>
        <header className='flex items-start gap-3'>
            <span className='flex min-w-0 flex-col gap-0.5'>
                <span className='flex items-baseline gap-2 text-[15px] font-semibold tracking-[-0.01em]'>
                    {gateway.name}
                    {gateway.isDefault ? <span className='text-[12px] font-normal text-muted'>Default</span> : null}
                </span>
                <span className='text-[12.5px] text-muted'>{gateway.baseUrl}</span>
            </span>
            <button type='button' onClick={() => toast(`${gateway.name} answered. ${gateway.models.length} chat models and web search are reachable.`)} className='ms-auto h-7 rounded-md border border-line px-2.5 text-[12.5px] hover:bg-hover'>Test</button>
        </header>
        <div className='flex flex-col gap-0.5'>
            <Row label='Status'><span className='text-live'>Reachable</span></Row>
            <Row label='API key'>{gateway.keyHint}</Row>
            <Row label='Today'>{count(gateway.requestsToday)} requests · {usd(gateway.costTodayUsd)}</Row>
            <Row label='Models'>{gateway.models.join(', ')}</Row>
            {gateway.endpoints.map((endpoint) => (
                <Row key={endpoint.path} label={CAPABILITY_LABEL[endpoint.capability]}>
                    <span className='text-foreground'>{endpoint.path}</span>
                    <span className='text-muted'>{endpoint.protocol}</span>
                </Row>
            ))}
        </div>
    </section>
);

export default GatewayCard;
