import PaperCommentModel from '@/modules/reviews/models/PaperComment';
import { sampleId } from '@/modules/sample/services/sample-id';
import { PaperComment } from '@science/contracts/reviews/domain';

type Remark = Omit<PaperComment, 'decision'>;

const REMARKS: Remark[] = [
    {
        id: 'c1',
        pipelineId: 'wre-revision',
        author: 'editor',
        file: 'paper/sections/introduction.tex',
        from: 3,
        to: 6,
        body: 'Three challenges and three contributions arrive as lists, so the reader never learns why one leads to the next. The closing dash promotes a claim about reactor design that the paper does not test.',
        proposal: 'Tungsten is the leading candidate for the divertor of a fusion reactor, and under neutron irradiation it transmutes into rhenium and osmium. The rhenium does not stay in solution. It gathers into clusters that pin dislocations and embrittle the metal at doses where pure tungsten is still ductile, and whether those clusters form by vacancy or by interstitial transport decides which irradiation conditions are dangerous. We trained a machine-learned potential for W–Re that describes both paths and followed cascades of up to 100 keV to see which one rhenium takes.',
        isRewrite: true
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
        isRewrite: true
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
        isRewrite: true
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
        isRewrite: false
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
        isRewrite: false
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
        isRewrite: false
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
        isRewrite: false
    }
];

export const seedComments = async (labId: string): Promise<void> => {
    await PaperCommentModel.save(REMARKS.map((remark, index) => PaperCommentModel.create({
        ...remark,
        id: sampleId(labId, `comment:${remark.id}`),
        pipelineId: sampleId(labId, `pipeline:${remark.pipelineId}`),
        decision: 'open',
        position: index
    })));
};
