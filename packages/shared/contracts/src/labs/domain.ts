export interface Researcher{
    id: string;
    name: string;
    email: string;
}

export interface Lab{
    id: string;
    name: string;
}

export interface Me{
    researcher: Researcher;
    lab: Lab;
}

export interface SignInInput{
    email: string;
    name: string;
}

export interface SessionToken{
    token: string;
}

export interface LabGates{
    blocksProse: boolean;
    blocksFigures: boolean;
    signsBundle: boolean;
}

export type LabGatesUpdate = Partial<LabGates>;

export interface LabSettings extends LabGates{
    name: string;
    members: number;
}
