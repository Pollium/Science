import Bar from '@/shared/components/Bar';
import Choice from '@/shared/components/Choice';
import FormBlock from '@/modules/pipelines/components/FormBlock';
import ImportDrop from '@/modules/pipelines/components/ImportDrop';
import SeedPapers from '@/modules/pipelines/components/SeedPapers';
import Toggle from '@/modules/pipelines/components/Toggle';
import { clusters } from '@/mock/clusters';
import { gateways } from '@/mock/gateways';
import { templates } from '@/mock/templates';
import { toast } from '@heroui/react';
import { useChat } from '@/modules/chats/hooks/use-chats';
import { sourcesOf } from '@/modules/chats/utils/lead';
import { PipelineKind } from '@science/contracts/pipelines/domain';
import { ChevronRight, Rocket } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';

const KINDS: { id: PipelineKind; title: string; detail: string }[] = [
    { id: 'frontier', title: 'Research an open question', detail: 'The fleet surveys the area, finds a question nobody has answered, proves it is open, answers it on your machines and writes the paper.' },
    { id: 'methods', title: 'Write a methods paper', detail: 'The fleet reproduces the published methods first, then builds an alternative and benchmarks it against them on the same data.' },
    { id: 'revision', title: 'Improve a paper you wrote', detail: 'Import the LaTeX project. The fleet questions the argument, the prose, the figures and the citations, and proposes every change as a diff you accept or reject.' }
];

const SEED_EXAMPLE = ['10.1088/0965-0393/24/5/055007', '10.1103/PhysRevB.73.054104', '10.1073/pnas.1505788112'];
const LAUNCH_TARGET = '/pipelines/gb-diffusion';

const isKind = (value: string | null): value is PipelineKind => KINDS.some((kind) => kind.id === value);

const NewPipelinePage = () => {
    const navigate = useNavigate();
    const [params] = useSearchParams();
    const requested = params.get('kind');
    const chat = useChat(params.get('chat') ?? '');
    const draft = chat?.draft ?? null;
    const [kind, setKind] = useState<PipelineKind>(draft?.kind ?? (isKind(requested) ? requested : 'frontier'));
    const [area, setArea] = useState(draft === null ? '' : `${draft.area} ${draft.question}`);
    const [seeds, setSeeds] = useState<string[]>(draft?.seeds ?? SEED_EXAMPLE);
    const files = chat?.turns.flatMap((turn) => turn.files) ?? [];
    const sources = chat === undefined ? [] : sourcesOf(chat);
    const [templateId, setTemplateId] = useState('arxiv');
    const [clusterId, setClusterId] = useState('hpc-lab');
    const [budget, setBudget] = useState('400');
    const [gpuHours, setGpuHours] = useState('300');
    const [asksQuestion, setAsksQuestion] = useState(true);
    const [asksFigures, setAsksFigures] = useState(false);
    const [asksDraft, setAsksDraft] = useState(true);
    const gateway = gateways[0];
    const isRevision = kind === 'revision';

    const launch = (event: FormEvent) => {
        event.preventDefault();
        toast('In this mockup, launching opens a sample pipeline that has just started its survey.');
        void navigate(LAUNCH_TARGET);
    };

    return (
        <div className='flex min-h-0 flex-1 flex-col'>
            <Bar>
                <Link to='/pipelines' className='text-[13px] text-muted hover:text-foreground'>Pipelines</Link>
                <ChevronRight className='size-3.5 text-faint' aria-hidden='true' />
                <h1 className='text-[13px] font-medium'>New pipeline</h1>
            </Bar>
            <form onSubmit={launch} className='min-h-0 flex-1 overflow-y-auto'>
                <div className='mx-auto w-full max-w-[60rem] px-4 sm:px-8'>
                    {chat === undefined ? null : (
                        <section className='mt-7 flex flex-col gap-2 rounded-3xl bg-foreground/[0.04] p-5'>
                            <span className='text-[12px] text-muted'>Starts from your conversation</span>
                            <Link to={`/chats/${chat.id}`} className='w-fit text-[17px] font-semibold leading-snug tracking-tight text-foreground hover:underline'>{chat.title}</Link>
                            {draft === null ? null : <p className='text-[13.5px] leading-[1.55] text-foreground/80'>{draft.question}</p>}
                            <p className='text-[12.5px] text-muted'>The lead reads all {chat.turns.length} messages{sources.length === 0 ? '' : ` and the ${sources.length} sources it found`} before the fleet starts.{files.length === 0 ? '' : ` The ${files.length === 1 ? 'file you attached goes' : `${files.length} files you attached go`} into the workspace.`}</p>
                        </section>
                    )}
                    <FormBlock step={1} title='What should the fleet do?' note='Each kind starts a different pipeline of agents.'>
                        {KINDS.map((option) => (
                            <Choice key={option.id} name='kind' value={option.id} isChecked={kind === option.id} onSelect={() => setKind(option.id)} title={option.title} detail={option.detail} />
                        ))}
                    </FormBlock>

                    {isRevision ? (
                        <FormBlock step={2} title='Your project' note='A folder or a .zip with the LaTeX sources.'>
                            <ImportDrop />
                        </FormBlock>
                    ) : (
                        <FormBlock step={2} title='The area' note='Say it the way you would to a new student. The papers matter more than the words.'>
                            <label htmlFor='area' className='text-[12.5px] text-muted'>Describe the area and what you care about in it</label>
                            <textarea
                                id='area'
                                value={area}
                                onChange={(event) => setArea(event.target.value)}
                                rows={3}
                                placeholder='Structure identification in molecular dynamics at high temperature, where classifiers start confusing fcc and hcp…'
                                className='resize-none rounded-md border border-line bg-panel px-3 py-2 text-[13px] leading-[1.55] outline-none placeholder:text-faint focus:border-foreground/30'
                            />
                            <span className='mt-3 text-[12.5px] text-muted'>Papers that describe the area</span>
                            <SeedPapers seeds={seeds} onChange={setSeeds} />
                        </FormBlock>
                    )}

                    <FormBlock step={3} title='Template' note={isRevision ? 'Detected from your sources. Change it to move the paper to another venue.' : 'arXiv by default. The writer follows its page limits and reference style.'}>
                        <div className='grid gap-2 sm:grid-cols-2'>
                            {templates.map((template) => (
                                <Choice
                                    key={template.id}
                                    name='template'
                                    value={template.id}
                                    isChecked={templateId === template.id}
                                    onSelect={setTemplateId}
                                    title={template.name}
                                    detail={`${template.venue} · ${template.columns === 1 ? 'one column' : 'two columns'}`}
                                    aside={<img src={template.previews[0]} alt='' className='h-16 w-auto shrink-0 rounded-[3px] shadow-[0_0_0_1px_var(--line)]' />}
                                />
                            ))}
                        </div>
                    </FormBlock>

                    <FormBlock step={4} title='Compute and models' note='Where the containers run, and which gateway the agents think and search through.'>
                        {clusters.filter((cluster) => cluster.status !== 'offline').map((cluster) => (
                            <Choice
                                key={cluster.id}
                                name='cluster'
                                value={cluster.id}
                                isChecked={clusterId === cluster.id}
                                onSelect={setClusterId}
                                title={cluster.name}
                                detail={`${cluster.cores} cores · ${cluster.memoryGb} GB · ${cluster.gpus.map((gpu) => `${gpu.count}× ${gpu.model}`).join(', ')} · ${Math.round(cluster.load * 100)}% busy`}
                            />
                        ))}
                        <p className='mt-1 text-[12.5px] text-muted'>Thinking and web search go through <span className='text-foreground'>{gateway.name}</span>, {gateway.models.length} models, Brave search for the novelty checks. <Link to='/gateways' className='underline decoration-line underline-offset-2 hover:text-foreground'>Change models per role</Link></p>
                    </FormBlock>

                    <FormBlock step={5} title='Limits' note='The runner enforces them outside the container, so no agent can raise its own budget or switch off its timeout.'>
                        <div className='grid gap-3 sm:grid-cols-2'>
                            <label className='flex flex-col gap-1.5 text-[12.5px] text-muted'>
                                Spend on models, USD
                                <input value={budget} onChange={(event) => setBudget(event.target.value)} inputMode='numeric' className='h-9 rounded-md border border-line bg-panel px-3 text-[13px] text-foreground tabular-nums outline-none focus:border-foreground/30' />
                            </label>
                            <label className='flex flex-col gap-1.5 text-[12.5px] text-muted'>
                                GPU hours
                                <input value={gpuHours} onChange={(event) => setGpuHours(event.target.value)} inputMode='numeric' className='h-9 rounded-md border border-line bg-panel px-3 text-[13px] text-foreground tabular-nums outline-none focus:border-foreground/30' />
                            </label>
                        </div>
                        <p className='text-[12px] leading-[1.5] text-faint'>Network inside the workspace is closed except package mirrors, GitHub and the preprint servers. The environment agent asks before opening anything else, and you can revoke any grant.</p>
                    </FormBlock>

                    <FormBlock step={6} title='When to ask you' note='The fleet stops at these points and waits in Review.'>
                        {isRevision ? null : <Toggle label='Before spending compute on a question' detail='You see the candidate questions and the novelty dossier, and approve one.' isOn={asksQuestion} onChange={setAsksQuestion} />}
                        <Toggle label='For every figure' detail='Otherwise only the figures the fleet is unsure of reach you.' isOn={asksFigures} onChange={setAsksFigures} />
                        <Toggle label='Before the paper is final' detail='Always on for papers that leave the workspace. You sign off on the claims, one by one.' isOn={asksDraft} onChange={setAsksDraft} />
                    </FormBlock>

                    <div className='flex items-center justify-end gap-3 py-6'>
                        <span className='text-[12px] text-faint'>About 14 agents. You can watch, message or pause any of them.</span>
                        <button type='submit' className='flex h-9 items-center gap-2 rounded-lg bg-foreground px-4 text-[13px] font-medium text-panel hover:opacity-90'>
                            <Rocket className='size-4' aria-hidden='true' />
                            Launch the fleet
                        </button>
                    </div>
                </div>
            </form>
        </div>
    );
};

export default NewPipelinePage;
