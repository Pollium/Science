import Paper from '@/modules/literature/models/Paper';
import PipelineModel from '@/modules/pipelines/models/Pipeline';
import { PipelineKind } from '@science/contracts/pipelines/domain';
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

export const importNoticeOf = (pipeline: PipelineModel, template: PaperTemplate): string => {
    const files = pipeline.project?.files.length ?? 0;

    return `You imported ${pipeline.project?.name ?? 'your project'} with ${files} ${files === 1 ? 'file' : 'files'}, but imported projects do not reach the workspace yet. I started the paper from the ${template.name} template instead, so the fleet can plan the revision now, and it will work on your own sources once they arrive.`;
};

export const briefOf = async (pipeline: PipelineModel, template: PaperTemplate): Promise<string> => {
    const seeds = await seedsOf(pipeline.id);
    const parts = [
        `The researcher started ${KIND[pipeline.kind]}. It is called "${pipeline.title}".`,
        pipeline.area === '' ? '' : `They describe the area like this. ${pipeline.area}`,
        pipeline.question === '' ? '' : `Their question, as they wrote it, is "${pipeline.question}".`,
        seeds.length === 0 ? 'They gave no seed papers.' : `They gave ${seeds.length} seed papers, which are recorded in the literature and still have to be read and resolved: ${seeds.join(', ')}.`,
        `The paper uses the ${template.name} template (${template.venue}), already copied into paper/, and the writing and figure standards are in craft/.`,
        pipeline.kind === 'revision' ? `The researcher's own project has not reached the workspace, and you already told them so: ${importNoticeOf(pipeline, template)}` : '',
        'Write the plan as tasks, create the agents that take them, and hand out the first ones.'
    ];

    return parts.filter((part) => part !== '').join('\n\n');
};
