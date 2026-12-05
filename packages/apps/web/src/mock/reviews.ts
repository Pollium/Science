import { ago } from '@/mock/time';
import { PaperComment, ReviewItem } from '@science/contracts/reviews/domain';

export const comments: PaperComment[] = [
    {
        id: 'c1',
        pipelineId: 'wre-revision',
        author: 'editor',
        file: 'paper/sections/introduction.tex',
        from: 3,
        to: 6,
        body: 'Three challenges and three contributions arrive as lists, so the reader never learns why one leads to the next. The closing dash promotes a claim about reactor design that the paper does not test.',
        proposal: 'Tungsten is the leading candidate for the divertor of a fusion reactor, and under neutron irradiation it transmutes into rhenium and osmium. The rhenium does not stay in solution. It gathers into clusters that pin dislocations and embrittle the metal at doses where pure tungsten is still ductile, and whether those clusters form by vacancy or by interstitial transport decides which irradiation conditions are dangerous. We trained a machine-learned potential for W–Re that describes both paths and followed cascades of up to 100 keV to see which one rhenium takes.',
        isRewrite: true,
        decision: 'open'
    },
    {
        id: 'c2',
        pipelineId: 'wre-revision',
        author: 'editor',
        file: 'paper/sections/introduction.tex',
        from: 11,
        to: 14,
        body: 'Four sentences, four connectives, and no claim the reader can check. "Revolutionized" and "unprecedented" ask for trust instead of earning it.',
        proposal: 'Machine-learned potentials now reach the accuracy of density functional theory for the defects that matter in cascades. Byggmästar and coworkers fitted a Gaussian approximation potential for tungsten that reproduces the formation energies of self-interstitial clusters, and SNAP potentials have been fitted for the same element. None of them includes rhenium, which is what this work adds.',
        isRewrite: true,
        decision: 'open'
    },
    {
        id: 'c3',
        pipelineId: 'wre-revision',
        author: 'reviewer',
        file: 'paper/sections/abstract.tex',
        from: 6,
        to: 6,
        body: 'The abstract says clustering is driven by interstitial transport, but the results only count mixed dumbbells over 0.3 ns. Clustering happens over far longer times. Either run the kinetic Monte Carlo the methods promise, or say what the cascades show and leave clustering to the discussion.',
        proposal: 'Within the 0.3 ns that each cascade was followed, rhenium moved almost entirely as part of mixed dumbbells, which points to interstitial transport as the path to clustering.',
        isRewrite: true,
        decision: 'open'
    },
    {
        id: 'c4',
        pipelineId: 'wre-revision',
        author: 'figures',
        file: 'figures/fig3.pdf',
        from: 0,
        to: 0,
        body: 'The original used the jet colour map, which invents bands where the data are smooth, and the colour bar had no unit. Panel c repeated panel b at another scale.',
        proposal: 'Re-rendered from data/fig3.csv with cividis in atomic percent, panels b and c merged, 86 mm wide for one REVTeX column. figkit check passes.',
        isRewrite: false,
        decision: 'open'
    },
    {
        id: 'c5',
        pipelineId: 'wre-revision',
        author: 'citations',
        file: 'paper/sections/introduction.tex',
        from: 16,
        to: 16,
        body: 'The paper cited for the formation energy of the W–Re mixed dumbbell reports pure W interstitials only. The supplement already contains our own DFT value for it.',
        proposal: 'Cite Table S2 of the supplement for the mixed-dumbbell energy and keep Derlet and coworkers for the pure W interstitials.',
        isRewrite: false,
        decision: 'open'
    },
    {
        id: 'c6',
        pipelineId: 'ptm-thermal',
        author: 'editor',
        file: 'paper/sections/introduction.tex',
        from: 9,
        to: 12,
        body: 'This paragraph now carries the argument. Its last sentence lands the gap in the stress position, which is where the reader will remember it.',
        proposal: '',
        isRewrite: false,
        decision: 'open'
    },
    {
        id: 'c7',
        pipelineId: 'ptm-thermal',
        author: 'reviewer',
        file: 'paper/sections/simulations.tex',
        from: 4,
        to: 4,
        body: 'One metal with one potential will not convince a referee of a methods paper. Add Al, whose narrower fault puts the second shell closer to the cutoff.',
        proposal: 'Add an Al slab with the Mishin potential at the same eight temperatures, and Ni as a supplementary check.',
        isRewrite: false,
        decision: 'open'
    }
];

export const reviewItems: ReviewItem[] = [
    {
        id: 'r1',
        pipelineId: 'wre-revision',
        agentId: 'wre-revision:lead',
        kind: 'paper',
        title: 'Revised manuscript is ready',
        summary: 'The fleet rewrote 18 paragraphs, re-rendered 4 figures from your data, corrected 2 citations and narrowed the abstract to what the cascades show. Every change is a proposal you can accept or send back.',
        state: 'waiting',
        claims: [
            { id: 'k1', text: 'Rhenium moves almost entirely as part of mixed dumbbells within 0.3 ns of a cascade.', evidence: 'Section IV, Fig. 4, 120 cascades at 10 to 100 keV', strength: 'strong' },
            { id: 'k2', text: 'Interstitial transport is the likely path to rhenium clustering.', evidence: 'Inferred from k1, not simulated beyond 0.3 ns', strength: 'moderate' },
            { id: 'k3', text: 'The potential reproduces DFT formation energies of mixed dumbbells within 40 meV.', evidence: 'Table II, 64 configurations held out from training', strength: 'strong' }
        ],
        requestedAt: ago(38)
    },
    {
        id: 'r2',
        pipelineId: 'hea-cryo',
        agentId: 'hea-cryo:lead',
        kind: 'question',
        title: 'Approve the research question before compute is spent',
        summary: 'Of three candidate questions, two are answered in the literature. The open one needs about 900 GPU hours on the lab server for three order states and five seeds.',
        state: 'waiting',
        claims: [
            { id: 'k4', text: 'No published study separates the twin nucleation stress from the nucleation site in CrMnFeCoNi at 77 K.', evidence: '63 papers read, searches on arXiv, Scopus and Google Scholar', strength: 'strong' },
            { id: 'k5', text: 'The two possible answers predict different grain-size dependence of the twinning onset.', evidence: 'Argument in plan/question.md, section 2', strength: 'moderate' }
        ],
        requestedAt: ago(14)
    },
    {
        id: 'r3',
        pipelineId: 'ptm-thermal',
        agentId: 'ptm-thermal:figures',
        kind: 'figure',
        title: 'Figure 1 is drafted and passed its checks',
        summary: 'Bulk and fault-layer accuracy for four classifiers at the full arXiv width. The fleet wants your eye on whether 0.7 Tm should be marked, since the threshold comes from one potential.',
        state: 'waiting',
        claims: [
            { id: 'k6', text: 'Fault-layer accuracy of PTM and a-CNA drops below 65% at 0.8 Tm while bulk accuracy stays above 99%.', evidence: 'analysis/accuracy.parquet, 2,400 snapshots', strength: 'strong' }
        ],
        requestedAt: ago(40)
    },
    {
        id: 'r4',
        pipelineId: 'mlip-uq',
        agentId: 'mlip-uq:lead',
        kind: 'paper',
        title: 'Final paper approved',
        summary: 'You approved the paper on December 2 and exported the arXiv bundle.',
        state: 'approved',
        claims: [],
        requestedAt: ago(60 * 24 * 2)
    }
];

export const commentsOf = (pipelineId: string): PaperComment[] => comments.filter((comment) => comment.pipelineId === pipelineId);

export const reviewsOf = (pipelineId: string): ReviewItem[] => reviewItems.filter((item) => item.pipelineId === pipelineId);
