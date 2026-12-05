import { get, patch, post } from '@pollium/readable-contracts/routing';
import { LabGatesUpdate, LabSettings, Me, SessionToken, SignInInput } from './domain';

export const labRoutes = {
    signIn: post<SignInInput, SessionToken>('/sessions'),
    me: get<Me>('/me'),
    settings: get<LabSettings>('/settings'),
    updateSettings: patch<LabGatesUpdate, LabSettings>('/settings')
};
