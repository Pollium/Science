import WebhookService from '@/modules/iam/services/webhooks';
import BaseController, { Route } from '@pollium/readable/http/Controller';
import { Body, Header } from '@pollium/readable/http/params';
import { SIGNATURE_HEADER } from '@science/contracts/iam/domain';
import { iamRoutes } from '@science/contracts/iam/routes';
import { Readable } from 'node:stream';

export default class WebhookController extends BaseController{
    #webhooks = new WebhookService();

    @Route(iamRoutes.webhook, { body: 'stream' })
    receive(@Body() body: Readable, @Header(SIGNATURE_HEADER) signature: string | undefined){
        return this.#webhooks.receive(body, signature);
    }
}
