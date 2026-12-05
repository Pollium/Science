import { isOmniSignIn } from '@/modules/iam/services/omni';
import { admissions } from '@/modules/labs/services/admissions';
import { Authenticate, jwtAuthenticate } from '@pollium/readable/auth/authentication';

export const authenticate: Authenticate = async (token, req) => {
    const principal = await jwtAuthenticate(token, req);
    if(principal !== null && isOmniSignIn()) await admissions.of(principal.userId);

    return principal;
};
