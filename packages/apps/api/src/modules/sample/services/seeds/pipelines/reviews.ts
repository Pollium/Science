import ReviewItemModel from '@/modules/reviews/models/ReviewItem';
import { agoFrom } from '@/modules/sample/services/seeds/pipelines/clock';
import { sampleId } from '@/modules/sample/services/sample-id';
import { Claim, ReviewKind, ReviewState } from '@science/contracts/reviews/domain';

interface Ask{
    id: string;
    pipelineId: string;
    agent: string;
    kind: ReviewKind;
    title: string;
    summary: string;
    state: ReviewState;
    claims: Claim[];
    figure: string | null;
    minutes: number;
}

const ASKS: Ask[] = [
    {
        id: 'r1',
        pipelineId: 'wre-revision',
        agent: 'lead',
        kind: 'paper',
        title: 'Revised manuscript is ready',
        summary: 'The fleet rewrote 18 paragraphs, re-rendered 4 figures from your data, corrected 2 citations and narrowed the abstract to what the cascades show. Every change is a proposal you can accept or send back.',
        state: 'waiting',
        claims: [
            { id: 'k1', text: 'Rhenium moves almost entirely as part of mixed dumbbells within 0.3 ns of a cascade.', evidence: 'Section IV, Fig. 4, 120 cascades at 10 to 100 keV', strength: 'strong' },
            { id: 'k2', text: 'Interstitial transport is the likely path to rhenium clustering.', evidence: 'Inferred from k1, not simulated beyond 0.3 ns', strength: 'moderate' },
            { id: 'k3', text: 'The potential reproduces DFT formation energies of mixed dumbbells within 40 meV.', evidence: 'Table II, 64 configurations held out from training', strength: 'strong' }
        ],
        figure: null,
        minutes: 38
    },
    {
        id: 'r2',
        pipelineId: 'hea-cryo',
        agent: 'lead',
        kind: 'question',
        title: 'Approve the research question before compute is spent',
        summary: 'Of three candidate questions, two are answered in the literature. The open one needs about 900 GPU hours on the lab server for three order states and five seeds.',
        state: 'waiting',
        claims: [
            { id: 'k4', text: 'No published study separates the twin nucleation stress from the nucleation site in CrMnFeCoNi at 77 K.', evidence: '63 papers read, searches on arXiv, Scopus and Google Scholar', strength: 'strong' },
            { id: 'k5', text: 'The two possible answers predict different grain-size dependence of the twinning onset.', evidence: 'Argument in plan/question.md, section 2', strength: 'moderate' }
        ],
        figure: null,
        minutes: 14
    },
    {
        id: 'r3',
        pipelineId: 'ptm-thermal',
        agent: 'figures',
        kind: 'figure',
        title: 'Figure 1 is drafted and passed its checks',
        summary: 'Bulk and fault-layer accuracy for four classifiers at the full arXiv width. The fleet wants your eye on whether 0.7 Tm should be marked, since the threshold comes from one potential.',
        state: 'waiting',
        claims: [
            { id: 'k6', text: 'Fault-layer accuracy of PTM and a-CNA drops below 65% at 0.8 Tm while bulk accuracy stays above 99%.', evidence: 'analysis/accuracy.parquet, 2,400 snapshots', strength: 'strong' }
        ],
        figure: 'figures/fig1.pdf',
        minutes: 40
    },
    {
        id: 'r4',
        pipelineId: 'mlip-uq',
        agent: 'lead',
        kind: 'paper',
        title: 'Final paper approved',
        summary: 'You approved the paper on December 2 and exported the arXiv bundle.',
        state: 'approved',
        claims: [],
        figure: null,
        minutes: 60 * 24 * 2
    }
];

export const seedReviews = async (labId: string, now: Date): Promise<void> => {
    await ReviewItemModel.save(ASKS.map((ask) => ReviewItemModel.create({
        id: sampleId(labId, `review:${ask.id}`),
        pipelineId: sampleId(labId, `pipeline:${ask.pipelineId}`),
        agentId: sampleId(labId, `agent:${ask.pipelineId}:${ask.agent}`),
        kind: ask.kind,
        title: ask.title,
        summary: ask.summary,
        state: ask.state,
        claims: ask.claims,
        figure: ask.figure,
        note: '',
        requestedAt: agoFrom(now, ask.minutes)
    })));
};
