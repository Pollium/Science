import { gatewayCopy } from '@/modules/gateways/utils/copy';
import { gatewayRoutes } from '@science/contracts/gateways/routes';
import { useQuery } from '@pollium/readable-react/query/useQuery';
import { QueryState } from '@pollium/readable-react/states/QueryState';

const GatewayStatusText = ({ gatewayId }: { gatewayId: string }) => {
    const status = useQuery(gatewayRoutes.status, { path: { id: gatewayId } });

    return (
        <QueryState query={status} loading={<span className='text-muted'>Checking</span>} failed={(error) => <span className='text-stop'>{gatewayCopy(error)}</span>}>
            {({ isReachable }) => isReachable ? <span className='text-live'>Reachable</span> : <span className='text-stop'>Unreachable</span>}
        </QueryState>
    );
};

export default GatewayStatusText;
