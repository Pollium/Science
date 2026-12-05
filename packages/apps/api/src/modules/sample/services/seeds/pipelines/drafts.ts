import PaperDraftModel from '@/modules/papers/models/PaperDraft';
import { sampleId } from '@/modules/sample/services/sample-id';
import { PaperDraft } from '@science/contracts/papers/domain';

const DRAFTS: PaperDraft[] = [
    {
        pipelineId: 'ptm-thermal',
        title: 'Telling stacking faults from fcc near the melting point without averaging',
        authors: 'Drafted by the Science fleet for review',
        abstract: 'Structure classifiers for atomistic simulations are validated on bulk crystals, where a misclassified atom is a small error in a large count. At a stacking fault the same error erases the defect. We measured how often five common classifiers label the hcp layers of an intrinsic stacking fault in Cu as fcc, from room temperature up to 0.95 of the melting point, using single snapshots with no time or neighbour averaging. Polyhedral template matching and adaptive common neighbour analysis keep the fault above 90% accuracy up to 0.7 Tm and then lose it quickly, while their bulk accuracy hardly moves. The loss comes from the second neighbour shell, which thermal motion pushes across the distance that separates the two stackings, and a classifier that matches the first shell against both templates jointly with its neighbours along the fault normal keeps the fault visible at 0.9 Tm for one extra neighbour query per atom.',
        sections: [
            {
                heading: '1  Introduction',
                paragraphs: [
                    { id: 'p1', text: 'Much of what atomistic simulation tells us about plasticity is read off a coloured snapshot. A dislocation is a line of atoms the structure classifier did not call fcc, and a stacking fault is a ribbon of atoms it called hcp. The classifier is therefore not a detail of post-processing. It decides which defects the simulation is said to contain.' },
                    { id: 'p2', text: 'Classifiers have been validated where validation is easiest. Ackland and Jones tested their bond-angle method on perfect and thermally perturbed lattices, Stukowski compared adaptive common neighbour analysis with its predecessors in the same way, and Larsen and coworkers showed that polyhedral template matching tolerates strong thermal noise in bulk crystals. Each of these tests counts the atoms labelled correctly in a crystal that has no defects. Because a defect holds a few atoms in a million, a test of this kind cannot tell whether the defect survives.' },
                    { id: 'p3', text: 'The gap matters most near the melting point, where thermal displacements approach the difference between the fcc and hcp neighbour shells and where many studies of creep, recrystallisation and premelting take their snapshots. Neighbour averaging restores the structure, as Lechner and Dellago showed, but it also widens every defect by a shell and blurs the fault it is meant to find. We therefore ask how well the classifiers in common use see a stacking fault when they are given a single snapshot and nothing else.' }
                ]
            },
            {
                heading: '2  Simulations',
                paragraphs: [
                    { id: 'p4', text: 'We built a Cu slab of 40 nm along the fault normal with an intrinsic stacking fault at its centre and periodic boundaries in the fault plane, using the embedded-atom potential of Mishin and coworkers. The slab was held at eight temperatures between 300 K and 0.95 Tm, and from each run we kept 400 snapshots separated by more than the decorrelation time of the layer positions.' }
                ]
            }
        ],
        figures: [
            { id: 'fig:accuracy', label: 'Figure 1', path: 'figures/fig1.pdf', caption: 'Bulk accuracy hides the fault. a, Fraction of bulk atoms labelled fcc by three common classifiers and by the joint-template classifier, against temperature relative to melting. b, Fraction of the two fault layers labelled hcp in the same snapshots, on the same axis. Shaded bands are 95% bootstrap intervals over 400 snapshots per temperature. Above the dashed line at 0.7 Tm the fault disappears for every classifier except the joint one, while the bulk curves barely move. The bond-angle method follows CNA and is shown in the supplement.' }
        ],
        words: 2_840,
        pages: 6
    },
    {
        pipelineId: 'wre-revision',
        title: 'Rhenium moves with interstitials in tungsten displacement cascades',
        authors: 'Imported manuscript · revision 2 by the Science fleet',
        abstract: 'Tungsten is the leading candidate for the divertor of a fusion reactor, and under neutron irradiation it transmutes into rhenium and osmium. Whether rhenium travels by vacancy or by interstitial transport decides which irradiation conditions lead to the clusters that embrittle the metal. We trained a machine-learned potential for W–Re on density functional theory data that include mixed dumbbells and small rhenium clusters, and used it to follow cascades of up to 100 keV in alloys with 1 to 10% Re. Within the 0.3 ns that each cascade was followed, rhenium moved almost entirely as part of mixed dumbbells, which points to interstitial transport as the path to clustering and tells kinetic models which mechanism they must capture.',
        sections: [
            {
                heading: 'I. INTRODUCTION',
                paragraphs: [
                    { id: 'w1', text: 'Tungsten–rhenium alloys are crucial for fusion applications. However, there are several challenges: irradiation-induced embrittlement, rhenium clustering, and transmutation. In this work, we address these challenges by: (i) developing a machine-learned potential; (ii) validating it against DFT; and (iii) simulating cascades up to 100 keV. Our results show that rhenium clustering is driven by interstitial-mediated transport — a finding with significant implications for fusion reactor design.' },
                    { id: 'w2', text: 'Machine-learned potentials have revolutionized the field of radiation damage simulation. Notably, Gaussian approximation potentials and SNAP have been successfully applied to tungsten. Furthermore, these approaches offer unprecedented accuracy. Moreover, they enable large-scale simulations that were previously impossible.' }
                ]
            }
        ],
        figures: [
            { id: 'fig:map', label: 'FIG. 3', path: 'figures/fig3.pdf', caption: 'Rhenium concentration in the (001) plane through the cascade core, 0.3 ns after a 50 keV event in W–5Re, averaged over 40 cascades aligned on their core. Rhenium is depleted at the vacancy-rich core and gathers on the interstitial side of the damage zone.' }
        ],
        words: 7_910,
        pages: 14
    }
];

export const seedDrafts = async (labId: string): Promise<void> => {
    await PaperDraftModel.save(DRAFTS.map((draft) => PaperDraftModel.create({
        ...draft,
        id: sampleId(labId, `draft:${draft.pipelineId}`),
        pipelineId: sampleId(labId, `pipeline:${draft.pipelineId}`)
    })));
};
