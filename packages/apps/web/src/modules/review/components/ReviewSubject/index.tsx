import DossierSheet from '@/modules/pipelines/components/DossierSheet';
import ReviewFigure from '@/modules/review/components/ReviewFigure';
import Meter from '@/shared/components/Meter';
import { backTo } from '@/shared/utils/back';
import { compact, hours, usd } from '@/shared/utils/format';
import { useQuery } from '@pollium/readable-react/query/useQuery';
import { literatureRoutes } from '@science/contracts/literature/routes';
import { paperRoutes } from '@science/contracts/papers/routes';
import { Pipeline } from '@science/contracts/pipelines/domain';
import { pipelineRoutes } from '@science/contracts/pipelines/routes';
import { ReviewItem } from '@science/contracts/reviews/domain';
import { templateRoutes } from '@science/contracts/templates/routes';
import { ArrowUpRight } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

const PERCENT = 100;
const FIGURE_HEIGHT = 480;


const spentOf = ({ spend, limits }: Pipeline) => [
    { label: 'Tokens', spent: compact(spend.tokens), limit: limits.tokens === null ? null : compact(limits.tokens) },
    { label: 'Spend on models', spent: usd(spend.costUsd), limit: limits.spendUsd === null ? null : usd(limits.spendUsd) },
    { label: 'GPU hours', spent: hours(spend.computeHours), limit: limits.gpuHours === null ? null : hours(limits.gpuHours) }
];

const LINK = 'flex w-fit items-center gap-1 text-[13px] font-medium text-foreground hover:underline';

const Open = ({ to, reviewId, children }: { to: string; reviewId: string; children: string }) => (
    <Link to={to} state={backTo(`/review?item=${reviewId}`, 'Review')} className={LINK}>
        {children}
        <ArrowUpRight className='size-3.5' aria-hidden='true' />
    </Link>
);

const ReviewSubject = ({ item }: { item: ReviewItem }) => {
    const [isDossierOpen, setDossierOpen] = useState(false);
    const target = { path: { id: item.pipelineId } };
    const pipeline = useQuery(pipelineRoutes.read, target).data;
    const questions = useQuery(literatureRoutes.questions, target).data;
    const draft = useQuery(paperRoutes.drafts, target).data?.at(-1);
    const templates = useQuery(templateRoutes.list).data;
    if(pipeline === null) return null;
    const base = `/pipelines/${pipeline.id}`;

    if(item.kind === 'question'){
        const question = questions?.find((entry) => entry.isChosen);
        if(question === undefined) return null;

        return (
            <div className='flex flex-col gap-4 rounded-2xl bg-foreground/[0.04] p-5'>
                <p className='text-balance text-[18px] font-medium leading-[1.45] tracking-[-0.01em] text-foreground'>{question.text}</p>
                <div className='flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] text-muted'>
                    <span className='tabular-nums'>{question.papersRead} papers read</span>
                    <span className='flex items-center gap-2'><span className='w-20'><Meter value={question.dossier.coverage} label='Estimated coverage of the literature' /></span><span className='tabular-nums'>{Math.round(question.dossier.coverage * PERCENT)}% of the literature covered</span></span>
                    <button type='button' onClick={() => setDossierOpen(true)} className={`ms-auto ${LINK}`}>Read the novelty dossier</button>
                </div>
                <DossierSheet pipelineId={pipeline.id} isOpen={isDossierOpen} onClose={() => setDossierOpen(false)} />
            </div>
        );
    }

    if(item.kind === 'limit'){
        return (
            <dl className='flex flex-col divide-y divide-line rounded-2xl bg-foreground/[0.04] px-5'>
                {spentOf(pipeline).map(({ label, spent, limit }) => (
                    <div key={label} className='flex items-baseline justify-between gap-4 py-3 text-[13px]'>
                        <dt className='text-muted'>{label}</dt>
                        <dd className='tabular-nums text-foreground'>{limit === null ? `${spent} · Unlimited` : `${spent} of ${limit}`}</dd>
                    </div>
                ))}
            </dl>
        );
    }

    if(item.kind === 'figure'){
        if(item.figure === null || pipeline.workspaceId === null) return null;
        const figure = draft?.figures.find((entry) => entry.path === item.figure);

        return (
            <figure className='flex flex-col gap-3 rounded-2xl bg-foreground/[0.04] p-4'>
                <div className='rounded-xl bg-paper p-4'>
                    <div className='mx-auto max-w-[34rem]'><ReviewFigure workspaceId={pipeline.workspaceId} path={item.figure} alt={figure?.caption ?? item.figure} maxHeight={FIGURE_HEIGHT} /></div>
                </div>
                <figcaption className='flex flex-wrap items-baseline gap-x-4 gap-y-2 px-1 text-[12.5px] leading-[1.5] text-muted'>
                    {figure === undefined ? <span className='min-w-0 flex-1 font-medium text-foreground'>{item.figure}</span> : (
                        <>
                            <span className='min-w-0 flex-1'><span className='font-medium text-foreground'>{figure.label}.</span> {figure.caption}</span>
                            <Open to={`${base}?tab=paper`} reviewId={item.id}>See it in the paper</Open>
                        </>
                    )}
                </figcaption>
            </figure>
        );
    }

    if(draft === undefined) return null;
    const template = templates?.find((entry) => entry.id === pipeline.templateId);
    const opening = draft.sections[0];

    return (
        <div className='flex flex-col gap-3 rounded-2xl bg-foreground/[0.04] p-4'>
            <div aria-hidden='true' className='relative h-[20rem] overflow-hidden rounded-xl bg-paper px-8 pt-9 text-ink shadow-[0_0_0_1px_var(--line),0_12px_28px_-18px_rgba(0,0,0,0.4)] sm:px-14'>
                <p className='text-balance text-center text-[16px] font-semibold leading-[1.3]'>{draft.title}</p>
                <p className='mt-2 text-center text-[11px] italic text-ink/55'>{draft.authors}</p>
                <p className='mt-5 text-center text-[11px] font-semibold'>Abstract</p>
                <p className='mx-auto mt-1.5 max-w-[30rem] text-justify text-[11.5px] leading-[1.6] hyphens-auto'>{draft.abstract}</p>
                {opening === undefined ? null : (
                    <>
                        <p className='mt-5 text-[12px] font-semibold'>{opening.heading}</p>
                        <p className='mt-1.5 text-justify text-[11.5px] leading-[1.6] hyphens-auto'>{opening.paragraphs[0]?.text}</p>
                    </>
                )}
                <span className='absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-paper to-transparent' />
            </div>
            <div className='flex flex-wrap items-center justify-between gap-2 px-1'>
                <span className='text-[12.5px] text-muted'>{draft.pages} pages{template === undefined ? '' : ` in ${template.name}`}</span>
                <Open to={`${base}?tab=paper`} reviewId={item.id}>Read the paper and its changes</Open>
            </div>
        </div>
    );
};

export default ReviewSubject;
