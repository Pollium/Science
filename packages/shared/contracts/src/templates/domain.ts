export type TemplateEngine = 'pdflatex' | 'xelatex' | 'lualatex';

export interface PaperTemplate{
    id: string;
    name: string;
    venue: string;
    documentClass: string;
    engine: TemplateEngine;
    columns: 1 | 2;
    isDefault: boolean;
    description: string;
    previews: string[];
}
