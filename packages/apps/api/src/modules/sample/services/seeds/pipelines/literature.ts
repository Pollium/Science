import CandidateQuestionModel from '@/modules/literature/models/CandidateQuestion';
import PaperModel from '@/modules/literature/models/Paper';
import { sampleId } from '@/modules/sample/services/sample-id';
import { CandidateQuestion, Paper } from '@science/contracts/literature/domain';

interface Shelf{
    pipeline: string;
    papers: Paper[];
}

const SHELVES: Shelf[] = [
    {
        pipeline: 'ptm-thermal',
        papers: [
            { id: 'larsen2016', title: 'Robust structural identification via polyhedral template matching', authors: 'Larsen, Schmidt, Schiøtz', venue: 'Modelling Simul. Mater. Sci. Eng. 24, 055007', year: 2016, identifier: '10.1088/0965-0393/24/5/055007', relation: 'seed', note: 'Introduces PTM and shows it tolerates strong thermal noise in bulk crystals.' },
            { id: 'stukowski2012', title: 'Structure identification methods for atomistic simulations of crystalline materials', authors: 'Stukowski', venue: 'Modelling Simul. Mater. Sci. Eng. 20, 045021', year: 2012, identifier: '10.1088/0965-0393/20/4/045021', relation: 'seed', note: 'Compares classifiers on perturbed lattices and introduces adaptive CNA.' },
            { id: 'ackland2006', title: 'Applications of local crystal structure measures in experiment and simulation', authors: 'Ackland, Jones', venue: 'Phys. Rev. B 73, 054104', year: 2006, identifier: '10.1103/PhysRevB.73.054104', relation: 'seed', note: 'The bond-angle method, validated on bulk phases.' },
            { id: 'lazar2015', title: 'Topological framework for local structure analysis in condensed matter', authors: 'Lazar, Han, Srolovitz', venue: 'PNAS 112, E5769', year: 2015, identifier: '10.1073/pnas.1505788112', relation: 'seed', note: 'Voronoi topology as a classifier; tested at high temperature in bulk.' },
            { id: 'chung2022', title: 'Data-centric framework for crystal structure identification in atomistic simulations using machine learning', authors: 'Chung, Freitas, Cheon, Reed', venue: 'Phys. Rev. Materials 6, 043801', year: 2022, identifier: '10.1103/PhysRevMaterials.6.043801', relation: 'seed', note: 'A learned classifier that holds up to the melting point, scored on bulk phases.' },
            { id: 'lechner2008', title: 'Accurate determination of crystal structures based on averaged local bond order parameters', authors: 'Lechner, Dellago', venue: 'J. Chem. Phys. 129, 114707', year: 2008, identifier: '10.1063/1.2977970', relation: 'closest', note: 'Neighbour averaging recovers the structure at high temperature. This is why the question excludes averaging.' },
            { id: 'defever2019', title: 'A generalized deep learning approach for local structure identification in molecular simulations', authors: 'DeFever, Targonski, Hall, Smith, Sarupria', venue: 'Chem. Sci. 10, 7503', year: 2019, identifier: '10.1039/C9SC02097G', relation: 'related', note: 'Point-cloud network for local structure, tested on bulk and on solid–liquid interfaces.' },
            { id: 'steinhardt1983', title: 'Bond-orientational order in liquids and glasses', authors: 'Steinhardt, Nelson, Ronchetti', venue: 'Phys. Rev. B 28, 784', year: 1983, identifier: '10.1103/PhysRevB.28.784', relation: 'related', note: 'The bond-order parameters most classifiers still build on.' }
        ]
    },
    {
        pipeline: 'hea-cryo',
        papers: [
            { id: 'cantor2004', title: 'Microstructural development in equiatomic multicomponent alloys', authors: 'Cantor, Chang, Knight, Vincent', venue: 'Mater. Sci. Eng. A 375–377, 213', year: 2004, identifier: '10.1016/j.msea.2003.10.257', relation: 'seed', note: 'The CrMnFeCoNi alloy itself.' },
            { id: 'laplanche2016', title: 'Microstructure evolution and critical stress for twinning in the CrMnFeCoNi high-entropy alloy', authors: 'Laplanche, Kostka, Horst, Eggeler, George', venue: 'Acta Mater. 118, 152', year: 2016, identifier: '10.1016/j.actamat.2016.07.038', relation: 'seed', note: 'Measures the critical twinning stress and finds it independent of temperature.' },
            { id: 'choi2018', title: 'Understanding the physical metallurgy of the CoCrFeMnNi high-entropy alloy: an atomistic simulation study', authors: 'Choi, Jo, Sohn, Lee, Lee', venue: 'npj Comput. Mater. 4, 1', year: 2018, identifier: '10.1038/s41524-017-0060-9', relation: 'seed', note: 'An interatomic potential for the alloy and the simulations that test it.' },
            { id: 'gludovatz2014', title: 'A fracture-resistant high-entropy alloy for cryogenic applications', authors: 'Gludovatz, Hohenwarter, Catoor, Chang, George, Ritchie', venue: 'Science 345, 1153', year: 2014, identifier: '10.1126/science.1254581', relation: 'answers', note: 'Toughness rises at 77 K and twinning appears. Answers whether twinning drives it.' },
            { id: 'ding2018', title: 'Tunable stacking fault energies by tailoring local chemical order in CrCoNi medium-entropy alloys', authors: 'Ding, Yu, Asta, Ritchie', venue: 'PNAS 115, 8919', year: 2018, identifier: '10.1073/pnas.1808660115', relation: 'closest', note: 'Order changes the stacking fault energy in the three-element alloy.' },
            { id: 'zhang2020', title: 'Short-range order and its impact on the CrCoNi medium-entropy alloy', authors: 'Zhang, Zhao, Ding, et al.', venue: 'Nature 581, 283', year: 2020, identifier: '10.1038/s41586-020-2275-z', relation: 'related', note: 'Order seen directly by electron diffraction.' }
        ]
    },
    {
        pipeline: 'wre-revision',
        papers: [
            { id: 'byggmastar2019', title: 'Machine-learning interatomic potential for radiation damage and defects in tungsten', authors: 'Byggmästar, Hamedani, Nordlund, Djurabekova', venue: 'Phys. Rev. B 100, 144105', year: 2019, identifier: '10.1103/PhysRevB.100.144105', relation: 'seed', note: 'A GAP potential for W cascades that the manuscript builds on.' },
            { id: 'thompson2015', title: 'Spectral neighbor analysis method for automated generation of quantum-accurate interatomic potentials', authors: 'Thompson, Swiler, Trott, Foiles, Tucker', venue: 'J. Comput. Phys. 285, 316', year: 2015, identifier: '10.1016/j.jcp.2014.12.018', relation: 'seed', note: 'SNAP, used for the baseline comparison.' },
            { id: 'bartok2010', title: 'Gaussian approximation potentials: the accuracy of quantum mechanics, without the electrons', authors: 'Bartók, Payne, Kondor, Csányi', venue: 'Phys. Rev. Lett. 104, 136403', year: 2010, identifier: '10.1103/PhysRevLett.104.136403', relation: 'seed', note: 'The GAP framework.' }
        ]
    },
    {
        pipeline: 'gb-diffusion',
        papers: [
            { id: 'olmsted2009', title: 'Survey of computed grain boundary properties in face-centered cubic metals: I. Grain boundary energy', authors: 'Olmsted, Foiles, Holm', venue: 'Acta Mater. 57, 3694', year: 2009, identifier: '10.1016/j.actamat.2009.04.007', relation: 'seed', note: 'The 388-boundary survey most later work samples from.' },
            { id: 'frolov2013', title: 'Structural phase transformations in metallic grain boundaries', authors: 'Frolov, Olmsted, Asta, Mishin', venue: 'Nat. Commun. 4, 1899', year: 2013, identifier: '10.1038/ncomms2919', relation: 'seed', note: 'Boundary phases that coexist and transform with temperature.' },
            { id: 'suzuki2005', title: 'Atomic mechanisms of grain boundary diffusion: low versus high temperatures', authors: 'Suzuki, Mishin', venue: 'J. Mater. Sci. 40, 3155', year: 2005, identifier: '10.1007/s10853-005-2678-0', relation: 'seed', note: 'Vacancy and interstitial mechanisms along boundaries.' }
        ]
    },
    {
        pipeline: 'mlip-uq',
        papers: [
            { id: 'batzner2022', title: 'E(3)-equivariant graph neural networks for data-efficient and accurate interatomic potentials', authors: 'Batzner, Musaelian, Sun, et al.', venue: 'Nat. Commun. 13, 2453', year: 2022, identifier: '10.1038/s41467-022-29939-5', relation: 'seed', note: 'NequIP.' },
            { id: 'musaelian2023', title: 'Learning local equivariant representations for large-scale atomistic dynamics', authors: 'Musaelian, Batzner, Johansson, et al.', venue: 'Nat. Commun. 14, 579', year: 2023, identifier: '10.1038/s41467-023-36329-y', relation: 'seed', note: 'Allegro.' },
            { id: 'batatia2022', title: 'MACE: Higher order equivariant message passing neural networks for fast and accurate force fields', authors: 'Batatia, Kovács, Simm, Ortner, Csányi', venue: 'NeurIPS 2022', year: 2022, identifier: 'arXiv:2206.07697', relation: 'seed', note: 'MACE.' }
        ]
    }
];

const QUESTIONS: CandidateQuestion[] = [
    { id: 'q1', pipelineId: 'ptm-thermal', headline: 'Do classifiers keep a stacking fault visible near melting?', text: 'Do classifiers that hold up for bulk fcc near melting keep the hcp layers of a stacking fault distinguishable, without averaging over time or neighbours?', verdict: 'open', evidence: 'Of 47 papers that test classifiers above 0.8 Tm, all score bulk phases. None reports per-layer accuracy at a stacking fault.', papersRead: 47, isChosen: true, dossier: { searches: 86, sources: ['arXiv', 'ChemRxiv', 'Crossref', 'OpenAlex', 'Brave web'], coverage: 0.93, closestIds: ['lechner2008', 'chung2022', 'larsen2016'], unreadable: 2 } },
    { id: 'q2', pipelineId: 'ptm-thermal', headline: 'Is PTM more robust than adaptive CNA under thermal noise in bcc?', text: 'Is polyhedral template matching more robust than adaptive CNA under thermal noise in bcc?', verdict: 'answered', evidence: 'Larsen et al. (2016) compare both on thermally perturbed lattices. Repeating it would add nothing.', papersRead: 12, isChosen: false, dossier: { searches: 14, sources: ['arXiv', 'Crossref', 'OpenAlex'], coverage: 0.97, closestIds: ['larsen2016', 'stukowski2012'], unreadable: 0 } },
    { id: 'q3', pipelineId: 'ptm-thermal', headline: 'Does a classifier trained at 0 K transfer to finite temperature?', text: 'Does a classifier trained only on 0 K perturbations transfer to finite temperature?', verdict: 'partial', evidence: 'Chung et al. (2022) and DeFever et al. (2019) train on finite-temperature data, so transfer is untested, but finite-temperature training data are cheap and the answer would change little.', papersRead: 19, isChosen: false, dossier: { searches: 22, sources: ['arXiv', 'OpenAlex', 'Brave web'], coverage: 0.88, closestIds: ['chung2022', 'defever2019'], unreadable: 1 } },
    { id: 'q4', pipelineId: 'hea-cryo', headline: 'Does short-range order raise the twinning stress of CrMnFeCoNi at 77 K?', text: 'Does chemical short-range order raise the critical twinning stress of CrMnFeCoNi at 77 K, or does it only move the sites where twins nucleate?', verdict: 'open', evidence: 'Order is known to change the stacking fault energy of CrCoNi. No study separates nucleation stress from nucleation site in the five-element alloy at cryogenic temperature.', papersRead: 63, isChosen: true, dossier: { searches: 112, sources: ['arXiv', 'Crossref', 'OpenAlex', 'Scopus', 'Brave web'], coverage: 0.91, closestIds: ['ding2018', 'zhang2020', 'laplanche2016'], unreadable: 4 } },
    { id: 'q5', pipelineId: 'hea-cryo', headline: 'Is twinning why CrMnFeCoNi gets tougher at 77 K?', text: 'Is twinning the reason CrMnFeCoNi becomes tougher at 77 K?', verdict: 'answered', evidence: 'Gludovatz et al. (2014) and Laplanche et al. (2016) answer it with fracture tests and interrupted tensile tests.', papersRead: 21, isChosen: false, dossier: { searches: 18, sources: ['Crossref', 'OpenAlex'], coverage: 0.98, closestIds: ['gludovatz2014', 'laplanche2016'], unreadable: 0 } },
    { id: 'q6', pipelineId: 'hea-cryo', headline: 'Do the published potentials get the stacking fault energy at 77 K right?', text: 'Do the published potentials for the alloy reproduce its stacking fault energy at 77 K?', verdict: 'partial', evidence: 'Two of the four potentials report it at 0 K only. This matters for the plan but is not a paper on its own.', papersRead: 14, isChosen: false, dossier: { searches: 31, sources: ['arXiv', 'OpenAlex', 'Brave web'], coverage: 0.85, closestIds: ['choi2018'], unreadable: 1 } }
];

const papersOf = (labId: string, { pipeline, papers }: Shelf): PaperModel[] => papers.map((paper, index) => PaperModel.create({
    ...paper,
    id: sampleId(labId, `paper:${paper.id}`),
    pipelineId: sampleId(labId, `pipeline:${pipeline}`),
    position: index
}));

export const seedLiterature = async (labId: string): Promise<void> => {
    await PaperModel.save(SHELVES.flatMap((shelf) => papersOf(labId, shelf)));
    await CandidateQuestionModel.save(QUESTIONS.map((question, index) => CandidateQuestionModel.create({
        ...question,
        id: sampleId(labId, `question:${question.id}`),
        pipelineId: sampleId(labId, `pipeline:${question.pipelineId}`),
        dossier: { ...question.dossier, closestIds: question.dossier.closestIds.map((paperId) => sampleId(labId, `paper:${paperId}`)) },
        position: index
    })));
};
