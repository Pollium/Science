import { PaperTemplate } from '@science/contracts/templates/domain';

const previewsOf = (id: string): string[] => [`/templates/${id}-1.jpg`, `/templates/${id}-2.jpg`];

export const templates: PaperTemplate[] = [
    { id: 'arxiv', name: 'arXiv preprint', venue: 'arXiv', documentClass: 'article', engine: 'pdflatex', columns: 1, isDefault: true, description: 'One column at 11 pt with natbib and hyperref, built with pdflatex as arXiv requires. Every new pipeline starts here unless you choose a venue.', previews: previewsOf('arxiv') },
    { id: 'revtex', name: 'REVTeX 4.2', venue: 'APS Physical Review', documentClass: 'revtex4-2', engine: 'pdflatex', columns: 2, isDefault: false, description: 'Physical Review B, Materials and Letters in two columns, with the APS reference style and the abstract above the fold.', previews: previewsOf('revtex') },
    { id: 'nature', name: 'Springer Nature', venue: 'Nature portfolio', documentClass: 'sn-jnl', engine: 'pdflatex', columns: 1, isDefault: false, description: 'The official Springer Nature class with the Nature reference style, as Springer distributes it to authors.', previews: previewsOf('nature') },
    { id: 'neurips', name: 'NeurIPS 2025', venue: 'NeurIPS', documentClass: 'neurips_2025', engine: 'pdflatex', columns: 1, isDefault: false, description: 'The conference style in preprint mode. Switch it to submission mode and the writer keeps to nine pages and anonymises the authors.', previews: previewsOf('neurips') },
    { id: 'icml', name: 'ICML 2026', venue: 'ICML', documentClass: 'icml2026', engine: 'pdflatex', columns: 2, isDefault: false, description: 'Two columns, eight pages plus references, in the accepted layout. The writer can switch it to anonymous submission.', previews: previewsOf('icml') },
    { id: 'ieee', name: 'IEEE Transactions', venue: 'IEEE', documentClass: 'IEEEtran', engine: 'pdflatex', columns: 2, isDefault: false, description: 'IEEEtran in journal mode with the IEEE reference style and roman section numbers.', previews: previewsOf('ieee') },
    { id: 'elsevier', name: 'Elsevier', venue: 'Elsevier journals', documentClass: 'elsarticle', engine: 'pdflatex', columns: 1, isDefault: false, description: 'elsarticle in the preprint layout most Elsevier journals ask for at submission, set here for Computational Materials Science.', previews: previewsOf('elsevier') }
];

export const templateById = (id: string): PaperTemplate | undefined => templates.find((template) => template.id === id);
