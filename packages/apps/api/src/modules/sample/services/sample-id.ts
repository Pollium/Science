import { v5 } from 'uuid';

const NAMESPACE = '6f1c8a52-3d47-4b8e-9a0f-5c2e7d913b64';

export const sampleId = (labId: string, key: string): string => v5(`${labId}:${key}`, NAMESPACE);
