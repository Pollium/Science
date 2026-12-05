import { draftOf } from '@/modules/fleet/services/draft';
import { DraftFigure } from '@science/contracts/papers/domain';
import { describe, expect, it } from 'vitest';

const FOLDER = 'paper';
const MAIN = '\\documentclass{article}\n\\usepackage{graphicx}\n\\graphicspath{{../figures/}{art/}}\n\\begin{document}\n\\input{sections/results}\n\\end{document}\n';

const figuresIn = (results: string, files: string[]): DraftFigure[] => draftOf({ main: MAIN, sections: new Map([['results', results]]), folder: FOLDER, files: new Set(files), pdf: null }).figures;

const figure = (body: string): string => `\\begin{figure}[t]\n    \\centering\n${body}\n\\end{figure}\n`;

describe('figures read from the paper', () => {
    it('reads the file, the caption and the label of a figure in a subfolder of the paper', () => {
        const results = figure('    \\includegraphics[width=\\textwidth]{plots/accuracy.pdf}\n    \\caption{\\textbf{Bulk accuracy hides the fault.} (a)~Bulk atoms labelled fcc, 95\\% intervals.}\n    \\label{fig:accuracy}');

        expect(figuresIn(results, ['figures/plots/accuracy.pdf', 'paper/plots/accuracy.pdf'])).toEqual([
            { id: 'fig:accuracy', label: 'Figure 1', caption: 'Bulk accuracy hides the fault. (a) Bulk atoms labelled fcc, 95% intervals.', path: 'paper/plots/accuracy.pdf' }
        ]);
    });

    it('looks through the graphicspath folders in the order they are declared', () => {
        const results = figure('\\includegraphics{map.png}\n\\caption{Rhenium in the cascade core.}\n\\label{fig:map}');

        expect(figuresIn(results, ['paper/art/map.png', 'figures/map.png']).map((found) => found.path)).toEqual(['figures/map.png']);
        expect(figuresIn(results, ['paper/art/map.png']).map((found) => found.path)).toEqual(['paper/art/map.png']);
    });

    it('tries the extensions pdfLaTeX tries when the name has none, each in every folder before the next', () => {
        const results = [
            figure('\\includegraphics{fig3}\n\\caption{Rhenium.}\n\\label{fig:map}'),
            figure('\\includegraphics{cascade.v2}\n\\caption{The cascade.}\n\\label{fig:cascade}')
        ].join('\n');

        expect(figuresIn(results, ['paper/fig3.png', 'figures/fig3.eps', 'figures/fig3.pdf', 'figures/cascade.v2.jpg']).map((found) => found.path)).toEqual(['figures/fig3.pdf', 'figures/cascade.v2.jpg']);
    });

    it('names a figure without a label by its number, counting the figures it cannot show', () => {
        const results = [
            '% \\begin{figure}\\includegraphics{old}\\caption{Old.}\\end{figure}',
            '\\begin{figure*}\n\\includegraphics{missing}\n\\caption{Not drawn yet.}\n\\label{fig:missing}\n\\end{figure*}',
            figure('\\includegraphics[width=\\columnwidth]{fig2}\n\\caption{Accuracy against the second-shell distance.}')
        ].join('\n');

        expect(figuresIn(results, ['figures/old.pdf', 'figures/fig2.pdf'])).toEqual([
            { id: 'figure-2', label: 'Figure 2', caption: 'Accuracy against the second-shell distance.', path: 'figures/fig2.pdf' }
        ]);
    });

    it('takes the caption and label of the whole figure rather than of its first panel', () => {
        const results = figure('\\begin{subfigure}{0.5\\textwidth}\\includegraphics{panel-a}\\caption{Bulk.}\\label{fig:bulk}\\end{subfigure}\n\\caption{Both panels.}\n\\label{fig:panels}');

        expect(figuresIn(results, ['figures/panel-a.pdf'])).toEqual([{ id: 'fig:panels', label: 'Figure 1', caption: 'Both panels.', path: 'figures/panel-a.pdf' }]);
    });
});
