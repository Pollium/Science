import { PaperTemplate } from '@science/contracts/templates/domain';

export const templates: PaperTemplate[] = [
    { id: 'arxiv', name: 'arXiv preprint', venue: 'arXiv', documentClass: 'article', engine: 'pdflatex', columns: 1, isDefault: true, description: 'One column, 11 pt, natbib and hyperref, builds with pdflatex as arXiv requires. The default for new research.' },
    { id: 'revtex', name: 'REVTeX 4.2', venue: 'APS Physical Review', documentClass: 'revtex4-2', engine: 'pdflatex', columns: 2, isDefault: false, description: 'Physical Review B, Materials and Letters in two columns, with APS bibliography style.' },
    { id: 'nature', name: 'Springer Nature', venue: 'Nature portfolio', documentClass: 'sn-jnl', engine: 'pdflatex', columns: 1, isDefault: false, description: 'The Springer Nature journal class with the Nature reference style and the methods section after the main text.' },
    { id: 'neurips', name: 'NeurIPS', venue: 'NeurIPS', documentClass: 'article + neurips', engine: 'pdflatex', columns: 1, isDefault: false, description: 'Nine pages of content, anonymous by default, checklist appended.' },
    { id: 'icml', name: 'ICML', venue: 'ICML', documentClass: 'article + icml', engine: 'pdflatex', columns: 2, isDefault: false, description: 'Two columns, eight pages plus references, anonymous submission mode.' },
    { id: 'ieee', name: 'IEEE Transactions', venue: 'IEEE', documentClass: 'IEEEtran', engine: 'pdflatex', columns: 2, isDefault: false, description: 'IEEEtran in journal mode with IEEE reference style.' },
    { id: 'elsevier', name: 'Elsevier', venue: 'Elsevier journals', documentClass: 'elsarticle', engine: 'pdflatex', columns: 1, isDefault: false, description: 'elsarticle with the review layout most Elsevier journals ask for at submission.' }
];

export const templateById = (id: string): PaperTemplate | undefined => templates.find((template) => template.id === id);
