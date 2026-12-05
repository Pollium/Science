import ConnectService from '@/modules/clusters/services/connect';
import BaseController, { Route, Status } from '@pollium/readable/http/Controller';
import { RateLimit } from '@pollium/readable/http/middleware';
import { Body } from '@pollium/readable/http/params';
import { ConnectExchange } from '@science/contracts/runner/domain';
import { runnerRoutes } from '@science/contracts/runner/routes';

const EXCHANGES_PER_MINUTE = 10;

export default class RunnerCredentialController extends BaseController{
    #connect = new ConnectService();

    @Route(runnerRoutes.exchange)
    @Status(201)
    @RateLimit({ max: EXCHANGES_PER_MINUTE, window: '1m' })
    exchange(@Body() input: ConnectExchange){
        return this.#connect.exchange(input);
    }
}
