import AgentModel from '@/modules/agents/models/Agent';
import { sampleId } from '@/modules/sample/services/sample-id';
import { AgentRole, AgentStatus } from '@science/contracts/agents/domain';

interface Seat{
    id: string;
    role: AgentRole;
    name: string;
    status: AgentStatus;
    task: string;
    tokens: number;
    lane: number;
    row: number;
}

type Conductor = Pick<Seat, 'status' | 'task' | 'tokens'>;

interface Fleet{
    pipeline: string;
    conductor: Conductor;
    seats: Seat[];
}

const OPUS = 'claude-opus-5-5';
const SONNET = 'claude-sonnet-5-5';

const MODEL_OF: Record<AgentRole, string> = {
    orchestrator: OPUS,
    lead: OPUS,
    surveyor: SONNET,
    novelty: OPUS,
    methodologist: OPUS,
    environment: SONNET,
    experimenter: SONNET,
    analyst: OPUS,
    figures: SONNET,
    writer: OPUS,
    editor: OPUS,
    reviewer: OPUS,
    citations: SONNET
};

const FLEETS: Fleet[] = [
    {
        pipeline: 'ptm-thermal',
        conductor: { status: 'working', task: 'Created 15 agents and keeps 22 tasks moving', tokens: 520_000 },
        seats: [
            { id: 'survey-1', role: 'surveyor', name: 'Surveyor 1', status: 'done', task: 'Read the 5 seed papers and the 23 they cite on classifier validation', tokens: 1_900_000, lane: 0, row: 0 },
            { id: 'survey-2', role: 'surveyor', name: 'Surveyor 2', status: 'done', task: 'Followed citations forward from Larsen et al. (2016) to 2026', tokens: 1_400_000, lane: 0, row: 1 },
            { id: 'survey-3', role: 'surveyor', name: 'Surveyor 3', status: 'done', task: 'Searched learned classifiers tested above 0.8 Tm', tokens: 1_100_000, lane: 0, row: 2 },
            { id: 'novelty', role: 'novelty', name: 'Novelty', status: 'idle', task: 'Question confirmed open across 47 papers and 3 preprint servers', tokens: 2_200_000, lane: 0, row: 3 },
            { id: 'method', role: 'methodologist', name: 'Methodologist', status: 'idle', task: 'Waiting on the first accuracy curve before fixing the joint-template cutoff', tokens: 900_000, lane: 1, row: 0 },
            { id: 'lead', role: 'lead', name: 'Lead', status: 'working', task: 'Deciding whether the 0.9 Tm runs need a larger fault area', tokens: 1_600_000, lane: 1, row: 1 },
            { id: 'env', role: 'environment', name: 'Environment', status: 'done', task: 'Installed LAMMPS, OVITO 3.12 and TeX Live; image pinned', tokens: 400_000, lane: 1, row: 2 },
            { id: 'exp-1', role: 'experimenter', name: 'Experimenter 1', status: 'working', task: 'Cu fault slab, 0.85 Tm, snapshot 140 of 400', tokens: 700_000, lane: 2, row: 2 },
            { id: 'exp-2', role: 'experimenter', name: 'Experimenter 2', status: 'working', task: 'Cu fault slab, 0.90 Tm, snapshot 62 of 400', tokens: 650_000, lane: 2, row: 3 },
            { id: 'analyst', role: 'analyst', name: 'Analyst', status: 'working', task: 'Per-layer accuracy for PTM, a-CNA, CNA, BAA and the joint classifier', tokens: 1_300_000, lane: 2, row: 1 },
            { id: 'figures', role: 'figures', name: 'Figures', status: 'waiting', task: 'Figure 1 is drawn and checked, and waits for your sign-off', tokens: 500_000, lane: 2, row: 0 },
            { id: 'writer', role: 'writer', name: 'Writer', status: 'working', task: 'Drafting the introduction around the gap the survey found', tokens: 2_100_000, lane: 3, row: 0 },
            { id: 'editor', role: 'editor', name: 'Editor', status: 'working', task: 'Second pass on the abstract, rhythm and stress positions', tokens: 800_000, lane: 3, row: 1 },
            { id: 'reviewer', role: 'reviewer', name: 'Reviewer 2', status: 'blocked', task: 'Objects that one alloy is not enough for a methods paper', tokens: 600_000, lane: 3, row: 2 },
            { id: 'citations', role: 'citations', name: 'Citations', status: 'done', task: 'All 31 references resolved to a DOI and checked against what they are cited for', tokens: 300_000, lane: 3, row: 3 }
        ]
    },
    {
        pipeline: 'hea-cryo',
        conductor: { status: 'idle', task: 'Created 9 agents and holds the run until you approve the question', tokens: 210_000 },
        seats: [
            { id: 'survey-1', role: 'surveyor', name: 'Surveyor 1', status: 'done', task: 'Experimental twinning stresses in CrMnFeCoNi, 77 K to 293 K', tokens: 1_200_000, lane: 0, row: 0 },
            { id: 'survey-2', role: 'surveyor', name: 'Surveyor 2', status: 'done', task: 'Short-range order in CrCoNi and CrMnFeCoNi, simulation and experiment', tokens: 1_300_000, lane: 0, row: 1 },
            { id: 'survey-3', role: 'surveyor', name: 'Surveyor 3', status: 'done', task: 'Interatomic potentials fitted for the Cantor alloy and their stacking fault energies', tokens: 900_000, lane: 0, row: 2 },
            { id: 'novelty', role: 'novelty', name: 'Novelty', status: 'done', task: 'Two of three candidate questions are answered; one is open', tokens: 1_700_000, lane: 1, row: 0 },
            { id: 'lead', role: 'lead', name: 'Lead', status: 'waiting', task: 'Waiting for you to approve the question before compute is spent', tokens: 800_000, lane: 1, row: 1 },
            { id: 'method', role: 'methodologist', name: 'Methodologist', status: 'idle', task: 'Drafted a plan, hybrid MC/MD to equilibrate order, then shear at 77 K', tokens: 200_000, lane: 2, row: 0 },
            { id: 'env', role: 'environment', name: 'Environment', status: 'planned', task: 'Will install LAMMPS with the MC package once the question is approved', tokens: 0, lane: 2, row: 1 },
            { id: 'exp-1', role: 'experimenter', name: 'Experimenter 1', status: 'planned', task: 'Hybrid MC/MD, three order states, five seeds', tokens: 0, lane: 3, row: 0 },
            { id: 'writer', role: 'writer', name: 'Writer', status: 'planned', task: 'Starts when the first shear curves are in', tokens: 0, lane: 3, row: 1 }
        ]
    },
    {
        pipeline: 'wre-revision',
        conductor: { status: 'done', task: 'Created 7 agents and closed all 9 tasks', tokens: 300_000 },
        seats: [
            { id: 'reader', role: 'surveyor', name: 'Reader', status: 'done', task: 'Read the imported manuscript, its 52 references and the supplement', tokens: 900_000, lane: 0, row: 1 },
            { id: 'lead', role: 'lead', name: 'Lead', status: 'waiting', task: 'Waiting for you to approve the revised manuscript', tokens: 1_100_000, lane: 1, row: 1 },
            { id: 'editor', role: 'editor', name: 'Editor', status: 'done', task: 'Rewrote 18 paragraphs; the argument now runs through the introduction', tokens: 2_600_000, lane: 2, row: 0 },
            { id: 'reviewer', role: 'reviewer', name: 'Reviewer 2', status: 'done', task: 'Found one claim the data do not support; the abstract now says less', tokens: 1_400_000, lane: 2, row: 1 },
            { id: 'figures', role: 'figures', name: 'Figures', status: 'done', task: 'Re-rendered 4 of 6 figures from the original data', tokens: 800_000, lane: 2, row: 2 },
            { id: 'citations', role: 'citations', name: 'Citations', status: 'done', task: 'Checked 52 references; 2 did not support the sentence citing them', tokens: 600_000, lane: 3, row: 1 },
            { id: 'writer', role: 'writer', name: 'Writer', status: 'done', task: 'Applied the accepted proposals to the .tex sources', tokens: 1_900_000, lane: 3, row: 0 }
        ]
    },
    {
        pipeline: 'gb-diffusion',
        conductor: { status: 'working', task: 'Created 5 agents; more join once a question is chosen', tokens: 90_000 },
        seats: [
            { id: 'survey-1', role: 'surveyor', name: 'Surveyor 1', status: 'working', task: 'Reading Frolov et al. (2013) and the 64 papers that cite it', tokens: 800_000, lane: 0, row: 0 },
            { id: 'survey-2', role: 'surveyor', name: 'Surveyor 2', status: 'working', task: 'Tracer diffusion measurements in Ni boundaries, 1960s to now', tokens: 700_000, lane: 0, row: 1 },
            { id: 'survey-3', role: 'surveyor', name: 'Surveyor 3', status: 'working', task: 'Simulation studies of diffusion above the roughening temperature', tokens: 500_000, lane: 0, row: 2 },
            { id: 'novelty', role: 'novelty', name: 'Novelty', status: 'planned', task: 'Starts when the surveyors propose candidate questions', tokens: 0, lane: 1, row: 0 },
            { id: 'lead', role: 'lead', name: 'Lead', status: 'working', task: 'Keeping the three surveys from overlapping', tokens: 200_000, lane: 1, row: 1 }
        ]
    },
    {
        pipeline: 'mlip-uq',
        conductor: { status: 'done', task: 'Created 4 agents and closed every task', tokens: 410_000 },
        seats: [
            { id: 'lead', role: 'lead', name: 'Lead', status: 'done', task: 'Paper approved and exported', tokens: 3_100_000, lane: 1, row: 1 },
            { id: 'exp-1', role: 'experimenter', name: 'Experimenter', status: 'done', task: 'Trained 1 evidential and 5 ensemble models on 4 datasets', tokens: 4_800_000, lane: 0, row: 1 },
            { id: 'writer', role: 'writer', name: 'Writer', status: 'done', task: 'Final draft, 11 pages', tokens: 6_200_000, lane: 2, row: 0 },
            { id: 'reviewer', role: 'reviewer', name: 'Reviewer 2', status: 'done', task: 'Signed off after the calibration curves moved to the main text', tokens: 2_300_000, lane: 2, row: 1 }
        ]
    }
];

const agentsOf = (labId: string, { pipeline, conductor, seats }: Fleet): AgentModel[] => {
    const middle = Math.floor(Math.max(...seats.map((seat) => seat.row)) / 2);
    const orchestrator: Seat = { id: 'orchestrator', role: 'orchestrator', name: 'Orchestrator', ...conductor, lane: -1, row: middle };

    return [orchestrator, ...seats].map((seat) => AgentModel.create({
        id: sampleId(labId, `agent:${pipeline}:${seat.id}`),
        pipelineId: sampleId(labId, `pipeline:${pipeline}`),
        role: seat.role,
        name: seat.name,
        model: MODEL_OF[seat.role],
        status: seat.status,
        task: seat.task,
        tokens: seat.tokens,
        lane: seat.lane + 1,
        row: seat.row
    }));
};

export const seedAgents = async (labId: string): Promise<void> => {
    await AgentModel.save(FLEETS.flatMap((fleet) => agentsOf(labId, fleet)));
};
