import AgentModel from '@/modules/agents/models/Agent';
import FleetRun from '@/modules/fleet/models/FleetRun';
import PipelineModel from '@/modules/pipelines/models/Pipeline';
import PipelineService from '@/modules/pipelines/services/pipelines';
import ReviewService from '@/modules/reviews/services/reviews';
import { Limits } from '@science/contracts/pipelines/domain';

export type LimitName = keyof Limits;

interface LimitWords{
    noun: string;
    amount: (value: number) => string;
}

const NAMES: LimitName[] = ['tokens', 'spendUsd', 'gpuHours'];
const DIGITS = 2;
const CALL_TOKENS = 20_000;

const WORDS: Record<LimitName, LimitWords> = {
    tokens: { noun: 'token limit', amount: (value) => `${Math.round(value).toLocaleString('en-US')} tokens` },
    spendUsd: { noun: 'spend limit', amount: (value) => `${value.toFixed(DIGITS)} USD` },
    gpuHours: { noun: 'compute limit', amount: (value) => `${value.toFixed(DIGITS)} compute hours` }
};

const pipelines = new PipelineService();
const reviews = new ReviewService();

const spentOn = (pipeline: PipelineModel, name: LimitName): number => {
    if(name === 'tokens') return pipeline.tokens;

    return name === 'spendUsd' ? pipeline.costUsd : pipeline.computeHours;
};

export const reachedOf = (pipeline: PipelineModel): LimitName[] => NAMES.filter((name) => {
    const limit = pipeline.limits[name];

    return typeof limit === 'number' && spentOn(pipeline, name) >= limit;
});

export const mayStartCall = (pipeline: PipelineModel, callsInFlight: number): boolean => {
    if(callsInFlight === 0) return true;
    const reserved = (callsInFlight + 1) * CALL_TOKENS;
    const costPerToken = pipeline.tokens === 0 ? 0 : pipeline.costUsd / pipeline.tokens;
    const { tokens, spendUsd } = pipeline.limits;
    const isTokensNear = typeof tokens === 'number' && pipeline.tokens + reserved > tokens;
    const isSpendNear = typeof spendUsd === 'number' && pipeline.costUsd + reserved * costPerToken > spendUsd;

    return !isTokensNear && !isSpendNear;
};

const sentenceOf = (pipeline: PipelineModel, name: LimitName, first: Limits): string => {
    const { amount } = WORDS[name];
    const limit = pipeline.limits[name] ?? 0;

    return `It has spent ${amount(spentOn(pipeline, name))} of the ${amount(limit)} you allowed, and approving gives it another ${amount(first[name] ?? limit)}.`;
};

export const halt = async (run: FleetRun, pipeline: PipelineModel, reached: LimitName[]) => {
    const { affected } = await FleetRun.update({ id: run.id, state: 'running' }, { state: 'halted' });
    if(affected !== 1) return;
    if(pipeline.status !== 'paused') await pipelines.pause(pipeline.labId, pipeline.id);
    const orchestrator = await AgentModel.findOneByOrFail({ pipelineId: pipeline.id, role: 'orchestrator' });
    const nouns = reached.map((name) => WORDS[name].noun).join(' and the ');
    const summary = `The fleet paused before its next step because it reached its ${nouns}. ${reached.map((name) => sentenceOf(pipeline, name, run.firstLimits)).join(' ')} Rejecting keeps it paused with everything it made so far in the workspace.`;
    await reviews.request(pipeline.id, { agentId: orchestrator.id, kind: 'limit', title: `The fleet reached its ${nouns}`, summary, claims: [], figure: null });
};

export const raised = (pipeline: PipelineModel, first: Limits): Limits => {
    const reached = reachedOf(pipeline);
    const grown = (name: LimitName): number | null => {
        const limit = pipeline.limits[name];
        if(limit === null || !reached.includes(name)) return limit;

        return limit + (first[name] ?? limit);
    };

    return { tokens: grown('tokens'), spendUsd: grown('spendUsd'), gpuHours: grown('gpuHours') };
};

export const describeLimits = (limits: Limits): string => {
    const amounts = NAMES.flatMap((name) => {
        const limit = limits[name];

        return limit === null ? [] : [WORDS[name].amount(limit)];
    });

    return amounts.length < 2 ? amounts.join('') : `${amounts.slice(0, -1).join(', ')} and ${amounts.at(-1)}`;
};
