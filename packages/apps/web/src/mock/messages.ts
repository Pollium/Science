import { ago } from '@/mock/time';
import { AgentMessage, MessageKind } from '@science/contracts/agents/domain';

interface Line{
    from: string;
    to: string;
    kind: MessageKind;
    minutes: number;
    body: string;
}

const thread = (pipelineId: string, lines: Line[]): AgentMessage[] => lines.map((line, index) => ({
    id: `${pipelineId}:m${index}`,
    pipelineId,
    fromId: `${pipelineId}:${line.from}`,
    toId: `${pipelineId}:${line.to}`,
    kind: line.kind,
    body: line.body,
    at: ago(line.minutes)
}));

const ptm = thread('ptm-thermal', [
    { from: 'orchestrator', to: 'lead', kind: 'handoff', minutes: 3000, body: 'I created 15 agents for this methods paper and wrote the first 19 tasks from the plan. They are yours to split, and every agent can add its own as it goes.' },
    { from: 'survey-1', to: 'novelty', kind: 'finding', minutes: 2900, body: 'Every validation in the seed papers scores bulk crystals. Ackland and Jones, Stukowski and Larsen et al. all report the fraction of atoms labelled correctly in a perfect or thermally perturbed lattice, and none of them puts a defect in the box.' },
    { from: 'survey-2', to: 'novelty', kind: 'finding', minutes: 2870, body: 'Forward citations of Larsen et al. reach 2026 without anyone scoring a defect. The two papers that come closest test grain boundaries at room temperature only.' },
    { from: 'survey-3', to: 'novelty', kind: 'finding', minutes: 2850, body: 'Chung et al. (2022) push a learned classifier to the melting point and it holds, but again only for bulk phases. The closest anyone gets to a defect is a free surface.' },
    { from: 'novelty', to: 'lead', kind: 'finding', minutes: 2700, body: 'I searched arXiv, ChemRxiv and the journals for any per-layer accuracy at a stacking fault above 0.8 Tm. Of 47 papers that test classifiers at high temperature, none reports it. The question is open as long as we keep the no-averaging condition, because Lechner and Dellago already showed that neighbour averaging recovers the structure.' },
    { from: 'lead', to: 'method', kind: 'handoff', minutes: 2650, body: 'The question is fixed. Plan a methods paper that first measures the failure and then fixes it, so the new classifier is judged on the same slabs as the old ones.' },
    { from: 'method', to: 'lead', kind: 'artifact', minutes: 2500, body: 'Plan v2 is in plan/plan.md. Cu with the Mishin EAM potential, an intrinsic fault in a 40 nm slab, eight temperatures from 300 K to 0.95 Tm, 400 uncorrelated snapshots each. Ground truth comes from the 0 K fault position, which we track by the centre of mass of each layer.' },
    { from: 'lead', to: 'env', kind: 'handoff', minutes: 2480, body: 'Build an environment that runs the plan. Pin every version so the reviewers can rebuild it.' },
    { from: 'env', to: 'exp-1', kind: 'artifact', minutes: 2300, body: 'LAMMPS 29 Aug 2024 with MANYBODY, OVITO 3.12 as a Python module and TeX Live are installed. The image digest is in env/lock.json and a smoke test of 1,000 steps passes.' },
    { from: 'exp-1', to: 'analyst', kind: 'artifact', minutes: 600, body: 'The six temperatures up to 0.8 Tm are finished, 2,400 snapshots in runs/. Melting point check with the two-phase method gives 1,338 K, within 1% of the potential\'s published value.' },
    { from: 'analyst', to: 'lead', kind: 'finding', minutes: 240, body: 'PTM and adaptive CNA keep fault layers above 90% up to 0.7 Tm and then drop to 61% and 54% at 0.8 Tm. Bulk accuracy at the same temperature is still 99%, which is the whole point of the paper.' },
    { from: 'reviewer', to: 'lead', kind: 'objection', minutes: 180, body: 'A methods paper that tests one metal with one potential invites the obvious objection. I would not sign off without Al, which has a much higher stacking fault energy, and Ni as a second potential family.' },
    { from: 'lead', to: 'reviewer', kind: 'question', minutes: 170, body: 'Al costs about 30 more GPU hours. Is one extra metal enough for you, or do you need both?' },
    { from: 'reviewer', to: 'lead', kind: 'objection', minutes: 160, body: 'Al is the one that matters, because its fault is narrow and the second shell sits closer to the cutoff. Ni can be a supplementary figure.' },
    { from: 'analyst', to: 'figures', kind: 'handoff', minutes: 90, body: 'Per-layer accuracy for five classifiers at six temperatures is in analysis/accuracy.parquet, with bootstrap intervals over snapshots.' },
    { from: 'figures', to: 'writer', kind: 'artifact', minutes: 40, body: 'Figure 1 draft is in figures/fig1.pdf. Panel a shows bulk accuracy and panel b fault-layer accuracy on the same axis, so the divergence reads at a glance. figkit check passes at the full arXiv width.' },
    { from: 'editor', to: 'writer', kind: 'objection', minutes: 22, body: 'The second paragraph of the introduction lists three classifiers and three tests separated by semicolons. Turn it into the argument it is hiding, that every test so far measured the thing a defect cannot change.' },
    { from: 'citations', to: 'writer', kind: 'finding', minutes: 12, body: 'All 31 references resolve. Ref. 9 was cited for the two-phase melting method but describes a different variant, so I swapped it for the paper that introduced the one we used.' }
]);

const ptmLive = thread('ptm-thermal', [
    { from: 'exp-1', to: 'analyst', kind: 'artifact', minutes: 0, body: 'Snapshot 150 of 400 at 0.85 Tm written. Fault still sits within one layer of its starting plane.' },
    { from: 'writer', to: 'editor', kind: 'handoff', minutes: 0, body: 'Rewrote the second paragraph as one argument. Ready for another pass.' },
    { from: 'analyst', to: 'method', kind: 'finding', minutes: 0, body: 'The misclassified fault atoms are the ones whose second-shell distance crosses 1.207 a0. That is where the joint-template cutoff should sit.' },
    { from: 'method', to: 'lead', kind: 'artifact', minutes: 0, body: 'Fixed the joint-template cutoff at 1.21 a0 from the analyst\'s distribution. The classifier is in src/joint_ptm.py with tests.' },
    { from: 'exp-2', to: 'analyst', kind: 'artifact', minutes: 0, body: 'Snapshot 70 of 400 at 0.90 Tm written. Two adatoms left the surface, which the analysis already masks.' },
    { from: 'lead', to: 'env', kind: 'handoff', minutes: 0, body: 'Reviewer 2 is right about Al. Add the Mishin Al potential and queue the same eight temperatures.' }
]).map((message, index) => ({ ...message, id: `ptm-thermal:live${index}` }));

const hea = thread('hea-cryo', [
    { from: 'orchestrator', to: 'lead', kind: 'handoff', minutes: 1000, body: 'I created 9 agents and wrote the first 8 tasks. The experiments stay planned until the researcher approves a question.' },
    { from: 'survey-1', to: 'novelty', kind: 'finding', minutes: 420, body: 'The twinning stress at 77 K is well measured. Laplanche et al. (2016) report it from interrupted tensile tests and it does not depend on temperature, so the extra toughness at 77 K comes from reaching that stress earlier.' },
    { from: 'survey-2', to: 'novelty', kind: 'finding', minutes: 400, body: 'Short-range order changes the stacking fault energy of CrCoNi in simulation (Ding et al., 2018) and is seen in electron diffraction (Zhang et al., 2020). Nobody has done the same for the five-element alloy at 77 K.' },
    { from: 'novelty', to: 'lead', kind: 'finding', minutes: 300, body: 'Whether twinning drives the cryogenic toughness is answered. The open part is whether order raises the critical stress itself or only decides where twins start, and the two predict different grain-size effects that an experiment could tell apart.' },
    { from: 'lead', to: 'method', kind: 'question', minutes: 60, body: 'How much compute does the hybrid MC/MD equilibration need before shearing?' },
    { from: 'method', to: 'lead', kind: 'finding', minutes: 40, body: 'About 900 GPU hours on the lab server for three order states and five seeds. That is why I would ask for approval first.' }
]);

const wre = thread('wre-revision', [
    { from: 'orchestrator', to: 'lead', kind: 'handoff', minutes: 2100, body: 'I created 7 agents to revise the imported manuscript and wrote the first 7 tasks, one per kind of change.' },
    { from: 'reader', to: 'lead', kind: 'finding', minutes: 1700, body: 'The manuscript has a good result buried under a weak introduction. The claim that Re moves with interstitials is supported by the cascades, but the abstract stretches it to clustering, which the paper never simulates.' },
    { from: 'reviewer', to: 'lead', kind: 'objection', minutes: 1500, body: 'Section 4 counts mixed dumbbells over 0.3 ns. Clustering takes far longer, so the abstract should report what the cascades show and leave clustering to the discussion.' },
    { from: 'figures', to: 'lead', kind: 'finding', minutes: 1400, body: 'Figure 3 uses jet for Re concentration and its colour bar has no unit. I re-rendered it with cividis in atomic percent from the original data in data/fig3.csv.' },
    { from: 'editor', to: 'writer', kind: 'artifact', minutes: 1200, body: 'Proposals for 18 paragraphs are in review/prose.md. The biggest change is the first paragraph, which now explains why Re transport matters before saying what we did.' },
    { from: 'citations', to: 'writer', kind: 'objection', minutes: 1100, body: 'Ref. 14 is cited for the formation energy of the W–Re mixed dumbbell but reports only pure W interstitials. The supplement already contains our own DFT value, so cite that instead.' },
    { from: 'lead', to: 'writer', kind: 'handoff', minutes: 900, body: 'Apply every proposal marked accepted and rebuild the PDF. Leave the rejected ones in the review notes so the author can see them.' }
]);

const gb = thread('gb-diffusion', [
    { from: 'orchestrator', to: 'lead', kind: 'handoff', minutes: 400, body: 'I created 5 agents to survey grain-boundary diffusion. More join once a candidate question is chosen.' },
    { from: 'survey-1', to: 'lead', kind: 'finding', minutes: 30, body: 'Frolov et al. (2013) found several boundary phases in Cu Σ5 that coexist and transform with temperature. Diffusion along each phase is mentioned only in passing.' },
    { from: 'lead', to: 'survey-2', kind: 'question', minutes: 20, body: 'Are there tracer measurements in Ni boundaries hot enough to sit above a structural transition?' },
    { from: 'survey-2', to: 'lead', kind: 'finding', minutes: 6, body: 'A handful, mostly on polycrystals, so the boundary type is unknown. Bicrystal data stop well below the temperatures where the simulations see transitions.' }
]);

const mlip = thread('mlip-uq', [
    { from: 'orchestrator', to: 'lead', kind: 'handoff', minutes: 12000, body: 'I created 4 agents for the benchmark and wrote the first tasks from the plan.' },
    { from: 'exp-1', to: 'lead', kind: 'finding', minutes: 4000, body: 'On all four datasets the single evidential model is within 4% of the ensemble\'s calibration error and costs a fifth as much to evaluate.' },
    { from: 'reviewer', to: 'lead', kind: 'objection', minutes: 3500, body: 'The calibration curves are the result and they sit in the supplement. Move them into the main text.' },
    { from: 'lead', to: 'writer', kind: 'handoff', minutes: 3400, body: 'Move the calibration curves to Figure 2 and rebuild the results section around them.' }
]);

export const messages: AgentMessage[] = [...ptm, ...hea, ...wre, ...gb, ...mlip];

export const liveMessages: AgentMessage[] = ptmLive;

export const messagesOf = (pipelineId: string): AgentMessage[] => messages.filter((message) => message.pipelineId === pipelineId);
