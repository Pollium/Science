export type PaperRelation = 'seed' | 'related' | 'closest' | 'answers';

export interface Paper{
    id: string;
    title: string;
    authors: string;
    venue: string;
    year: number | null;
    identifier: string;
    relation: PaperRelation;
    note: string;
}

export type QuestionVerdict = 'open' | 'answered' | 'partial';

export interface NoveltyDossier{
    searches: number;
    sources: string[];
    coverage: number;
    closestIds: string[];
    unreadable: number;
}

export interface CandidateQuestion{
    id: string;
    pipelineId: string;
    headline: string;
    text: string;
    verdict: QuestionVerdict;
    evidence: string;
    papersRead: number;
    isChosen: boolean;
    dossier: NoveltyDossier;
}

export interface PipelinePaper{
    pipelineId: string;
    paper: Paper;
}
