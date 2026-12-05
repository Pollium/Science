import { omniApiUrl, omniServiceKey } from '@/modules/iam/services/omni';
import { interpolate } from '@pollium/readable/http/call';
import { Endpoint } from '@pollium/readable-contracts/routing';
import { OmniMember, OmniOrganization, OmniUser } from '@science/contracts/iam/domain';
import { IamErrors } from '@science/contracts/iam/errors';
import { omniRoutes } from '@science/contracts/iam/routes';
import typia from 'typia';

interface Answer<T>{
    data: T;
}

type Parse<T> = (text: string) => Answer<T> | null;

const SERVICE_KEY_HEADER = 'x-omni-key';
const TIMEOUT_MS = 10_000;
const NOT_FOUND = 404;

const parseUser = typia.json.createIsParse<Answer<OmniUser>>();
const parseOrganization = typia.json.createIsParse<Answer<OmniOrganization>>();
const parseMembers = typia.json.createIsParse<Answer<OmniMember[]>>();

export default class OmniDirectory{
    user(userId: string): Promise<OmniUser | null>{
        return this.#read(omniRoutes.user, { userId }, parseUser);
    }

    organization(orgId: string): Promise<OmniOrganization | null>{
        return this.#read(omniRoutes.organization, { orgId }, parseOrganization);
    }

    async members(orgId: string): Promise<OmniMember[]>{
        return await this.#read(omniRoutes.members, { orgId }, parseMembers) ?? [];
    }

    async #read<T>(endpoint: Endpoint<never, T>, params: Record<string, string>, parse: Parse<T>): Promise<T | null>{
        const path = interpolate(endpoint.path, params);
        const response = await this.#fetched(path);
        if(response.status === NOT_FOUND) return null;
        const answer = response.ok ? parse(await response.text()) : null;
        if(answer === null) throw IamErrors.DirectoryUnavailable(String(response.status));

        return answer.data;
    }

    async #fetched(path: string): Promise<Response>{
        try{
            return await fetch(`${omniApiUrl()}${path}`, {
                headers: { [SERVICE_KEY_HEADER]: omniServiceKey() },
                signal: AbortSignal.timeout(TIMEOUT_MS)
            });
        }catch{
            throw IamErrors.DirectoryUnavailable();
        }
    }
}
