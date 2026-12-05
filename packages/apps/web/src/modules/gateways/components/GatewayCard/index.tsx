import GatewayStatusText from '@/modules/gateways/components/GatewayStatusText';
import Row from '@/shared/components/Row';
import { gatewayCopy } from '@/modules/gateways/utils/copy';
import { count, usd } from '@/shared/utils/format';
import { toastFailure } from '@/shared/utils/failure';
import { Gateway, GatewayStatus } from '@science/contracts/gateways/domain';
import { gatewayRoutes } from '@science/contracts/gateways/routes';
import { toast } from '@heroui/react';
import { fetchQuery } from '@pollium/readable-react/query/useQuery';
import { useState } from 'react';

const CAPABILITY_LABEL = { chat: 'Thinking', search: 'Web search' } as const;

const reportOf = (gateway: Gateway, { isReachable, canSearch }: GatewayStatus): string => {
    if(!isReachable) return `${gateway.name} did not answer. Check its address and key.`;

    return canSearch
        ? `${gateway.name} answered. ${gateway.models.length} chat models and web search are reachable.`
        : `${gateway.name} answered. ${gateway.models.length} chat models are reachable, and web search is not.`;
};

const GatewayCard = ({ gateway }: { gateway: Gateway }) => {
    const [isTesting, setTesting] = useState(false);

    const test = async () => {
        setTesting(true);
        try{
            toast(reportOf(gateway, await fetchQuery(gatewayRoutes.status, { path: { id: gateway.id } }, { staleMs: 0 })));
        }catch(cause: unknown){
            toastFailure(cause, gatewayCopy);
        }finally{
            setTesting(false);
        }
    };

    return (
        <section className='flex flex-col gap-5'>
            <header className='flex items-start gap-3'>
                <span className='flex min-w-0 flex-col gap-0.5'>
                    <span className='flex items-baseline gap-2 text-[15px] font-semibold tracking-[-0.01em]'>
                        {gateway.name}
                        {gateway.isDefault ? <span className='text-[12px] font-normal text-muted'>Default</span> : null}
                    </span>
                    <span className='text-[12.5px] text-muted'>{gateway.baseUrl}</span>
                </span>
                <button type='button' disabled={isTesting} onClick={() => { void test(); }} className='ms-auto h-7 rounded-md border border-line px-2.5 text-[12.5px] hover:bg-hover disabled:text-muted'>Test</button>
            </header>
            <div className='flex flex-col gap-0.5'>
                <Row label='Status'><GatewayStatusText gatewayId={gateway.id} /></Row>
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
};

export default GatewayCard;
