import UsageEvent from '@/modules/analytics/models/UsageEvent';
import { sampleUsage } from '@/modules/analytics/services/sample-usage';
import Gateway from '@/modules/gateways/models/Gateway';
import RoleModel from '@/modules/gateways/models/RoleModel';
import { serverAccess } from '@/modules/gateways/services/credentials';
import { CHAT_ENDPOINT, SEARCH_ENDPOINT } from '@/modules/gateways/services/gateways';
import { ROLES, defaultModelOf } from '@/modules/gateways/services/role-models';
import { sampleId } from '@/modules/sample/services/sample-id';
import { SampleSeed } from '@/modules/sample/services/seed';

const POLLIUM_MODELS = ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-sonnet-4-5'];

export const seedConfig: SampleSeed = async (labId) => {
    const gateway = await Gateway.create({
        id: sampleId(labId, 'gateway:pollium'),
        labId,
        name: 'Pollium Gateway',
        baseUrl: serverAccess().baseUrl,
        encryptedKey: null,
        keyHint: '',
        isDefault: true,
        endpoints: [CHAT_ENDPOINT, SEARCH_ENDPOINT],
        models: POLLIUM_MODELS
    }).save();
    await RoleModel.insert(ROLES.map((role) => RoleModel.create({ id: sampleId(labId, `role-model:${role}`), labId, role, model: defaultModelOf(role, POLLIUM_MODELS) })));
    await UsageEvent.insert(sampleUsage(labId, gateway.id, new Date()));
};
