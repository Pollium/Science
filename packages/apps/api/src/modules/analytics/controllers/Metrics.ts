import { activityOf } from '@/modules/analytics/services/activity';
import { metricsOf } from '@/modules/analytics/services/metrics';
import { CurrentLab } from '@/modules/labs/services/current-lab';
import { AuthenticatedController } from '@pollium/readable/auth/guards';
import { Route } from '@pollium/readable/http/Controller';
import { Query } from '@pollium/readable/http/params';
import { MetricsQuery, analyticsRoutes } from '@science/contracts/analytics/routes';

export default class MetricsController extends AuthenticatedController{
    @Route(analyticsRoutes.metrics)
    metrics(@CurrentLab() labId: string, @Query() query: MetricsQuery){
        return metricsOf(labId, query.range);
    }

    @Route(analyticsRoutes.activity)
    activity(@CurrentLab() labId: string){
        return activityOf(labId);
    }
}
