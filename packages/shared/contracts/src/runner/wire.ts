export interface WireFrame{
    fields: object;
    bytes: Uint8Array | undefined;
}

const BYTES = 'bytes';

export const toWire = (value: object): WireFrame => {
    const bytes = BYTES in value ? value.bytes : undefined;
    if(!(bytes instanceof Uint8Array)) return { fields: value, bytes: undefined };

    return { fields: Object.fromEntries(Object.entries(value).filter(([key]) => key !== BYTES)), bytes };
};

export const fromWire = (data: unknown, bytes: Uint8Array | undefined): unknown => {
    if(bytes === undefined || typeof data !== 'object' || data === null) return data;

    return { ...data, bytes };
};
