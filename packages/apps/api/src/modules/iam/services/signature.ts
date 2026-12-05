import { omniServiceKey } from '@/modules/iam/services/omni';
import { createHmac, timingSafeEqual } from 'node:crypto';

const SIGNATURE = /^t=(\d+),v1=([0-9a-f]{64})$/;
const WINDOW_SECONDS = 300;

export const isSigned = (raw: string, signature: string | undefined, nowSeconds: number): boolean => {
    const key = omniServiceKey();
    const match = SIGNATURE.exec(signature ?? '');
    if(key === '' || match === null) return false;
    const [, at, digest] = match;
    const expected = createHmac('sha256', key).update(`${at}.${raw}`).digest();

    return Math.abs(nowSeconds - Number(at)) <= WINDOW_SECONDS && timingSafeEqual(expected, Buffer.from(digest, 'hex'));
};
