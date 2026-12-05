import { get, post } from '@pollium/readable-contracts/routing';
import { Me, SessionToken, SignInInput } from './domain';

export const labRoutes = {
    signIn: post<SignInInput, SessionToken>('/sessions'),
    me: get<Me>('/me')
};
