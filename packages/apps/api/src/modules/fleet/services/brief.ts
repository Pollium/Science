import { conversationOf } from '@/modules/fleet/services/conversation';
import Paper from '@/modules/literature/models/Paper';
import PipelineModel from '@/modules/pipelines/models/Pipeline';
import { ImportedProject, PipelineKind } from '@science/contracts/pipelines/domain';
import { PaperTemplate } from '@science/contracts/templates/domain';

const KIND: Record<PipelineKind, string> = {
    frontier: 'a frontier pipeline, which finds a question nobody has answered, shows that it is open, answers it on the researcher\'s machines and writes the paper',
    methods: 'a methods paper, which reproduces the published methods as baselines, then builds a new method and benchmarks it against them on the same data',
    revision: 'a revision of a paper the researcher wrote, which questions its argument, prose, figures and citations and proposes each change to them'
};

const seedsOf = async (pipelineId: string): Promise<string[]> => {
    const seeds = await Paper.find({ where: { pipelineId, relation: 'seed' }, order: { position: 'ASC' } });

    return seeds.map((seed) => seed.identifier);
};

export const templatePaperOf = (template: PaperTemplate): string => `The paper uses the ${template.name} template (${template.venue}), already copied into paper/, and the writing and figure standards are in craft/.`;

export const projectPaperOf = ({ name, mainFile, files }: ImportedProject, template: PaperTemplate | null): string => [
    `The paper is the researcher's own LaTeX project ${name}, whose ${files.length} files are already in the workspace. Its main file ${mainFile} is now paper/main.tex, which compile builds.`,
    template === null ? 'Its document class is not one of the catalogue\'s templates.' : `Its document class is the one the ${template.name} template uses (${template.venue}).`,
    'The layout is the researcher\'s own, so list the files before you assume paper/sections/ exists. The writing and figure standards are in craft/.'
].join(' ');

export const briefOf = async (pipeline: PipelineModel, paper: string): Promise<string> => {
    const seeds = await seedsOf(pipeline.id);
    const parts = [
        `The researcher started ${KIND[pipeline.kind]}. It is called "${pipeline.title}".`,
        pipeline.area === '' ? '' : `They describe the area like this. ${pipeline.area}`,
        pipeline.question === '' ? '' : `Their question, as they wrote it, is "${pipeline.question}".`,
        seeds.length === 0 ? 'They gave no seed papers.' : `They gave ${seeds.length} seed papers, which are recorded in the literature and still have to be read and resolved: ${seeds.join(', ')}.`,
        paper,
        pipeline.chatId === null ? '' : await conversationOf(pipeline.chatId),
        'Write the plan as tasks, create the agents that take them, and hand out the first ones.'
    ];

    return parts.filter((part) => part !== '').join('\n\n');
};
