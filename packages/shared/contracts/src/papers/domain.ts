export interface DraftParagraph{
    id: string;
    text: string;
}

export interface DraftSection{
    heading: string;
    paragraphs: DraftParagraph[];
}

export interface DraftFigure{
    id: string;
    label: string;
    caption: string;
    path: string;
}

export interface PaperDraft{
    pipelineId: string;
    title: string;
    authors: string;
    abstract: string;
    sections: DraftSection[];
    figures: DraftFigure[];
    words: number;
    pages: number;
}
