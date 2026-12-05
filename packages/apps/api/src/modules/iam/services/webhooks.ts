import WebhookReceipt from '@/modules/iam/models/WebhookReceipt';
import { isSigned } from '@/modules/iam/services/signature';
import { admissions } from '@/modules/labs/services/admissions';
import LabService from '@/modules/labs/services/labs';
import { RequestProtocolError } from '@pollium/readable/app/errors';
import { sessionCutoffs } from '@pollium/readable/auth/sessions';
import { WebhookDelivery, WebhookEnvelope, WebhookType } from '@science/contracts/iam/domain';
import { IamErrors } from '@science/contracts/iam/errors';
import { Readable } from 'node:stream';
import { LessThan } from 'typeorm';
import typia from 'typia';

const MAX_BODY_BYTES = 64 * 1024;
const SECOND_MS = 1_000;
const RECEIPT_TTL_MS = 2 * 86_400_000;
const HANDLED: readonly string[] = typia.misc.literals<WebhookType>();

const parseEnvelope = typia.json.createIsParse<WebhookEnvelope>();
const isDelivery = typia.createIs<WebhookDelivery>();

const rawOf = async (body: Readable): Promise<string> => {
    const chunks: Buffer[] = [];
    let bytes = 0;
    for await (const chunk of body){
        const part = Buffer.from(chunk);
        bytes += part.length;
        if(bytes > MAX_BODY_BYTES) throw RequestProtocolError.BodyTooLarge();
        chunks.push(part);
    }

    return Buffer.concat(chunks).toString('utf8');
};

export default class WebhookService{
    #labs = new LabService();

    async receive(body: Readable, signature: string | undefined): Promise<void>{
        const raw = await rawOf(body);
        if(!isSigned(raw, signature, Math.floor(Date.now() / SECOND_MS))) throw IamErrors.InvalidSignature();
        const envelope = parseEnvelope(raw);
        if(envelope === null) throw IamErrors.MalformedDelivery();
        if(await WebhookReceipt.existsBy({ deliveryId: envelope.id })) return;
        if(HANDLED.includes(envelope.type)) await this.#handle(envelope);
        await WebhookReceipt.delete({ createdAt: LessThan(new Date(Date.now() - RECEIPT_TTL_MS)) });
        await WebhookReceipt.create({ deliveryId: envelope.id, type: envelope.type }).save();
    }

    async #handle(envelope: WebhookEnvelope): Promise<void>{
        if(!isDelivery(envelope)) throw IamErrors.MalformedDelivery(envelope.type);
        switch(envelope.type){
            case 'session.revoked':
                await sessionCutoffs.cut(envelope.payload.userId, envelope.payload.cutoff);
                break;
            case 'user.activeOrg.changed':
                admissions.forget(envelope.payload.userId);
                break;
            case 'user.removed':
                admissions.forget(envelope.payload.userId);
                await this.#labs.remove(envelope.payload.userId);
                break;
        }
    }
}
