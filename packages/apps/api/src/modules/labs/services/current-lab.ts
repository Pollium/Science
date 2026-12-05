import LabService from '@/modules/labs/services/labs';
import { principalId } from '@pollium/readable/auth/params';
import { createParamDecorator } from '@pollium/readable/http/params';

export const CurrentLab = (): ParameterDecorator => createParamDecorator((req) => new LabService().labOf(principalId(req)));
