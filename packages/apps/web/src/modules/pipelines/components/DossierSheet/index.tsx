import PaperLine from '@/modules/pipelines/components/PaperLine';
import { QUESTION_VERDICT } from '@/modules/pipelines/utils/labels';
import Dialog from '@/shared/components/Dialog';
import DialogHead from '@/shared/components/DialogHead';
import Meter from '@/shared/components/Meter';
import { ScrollShadow } from '@heroui/react';
import { useQuery } from '@pollium/readable-react/query/useQuery';
import { literatureRoutes } from '@science/contracts/literature/routes';

interface DossierSheetProps{
    pipelineId: string;
    isOpen: boolean;
    onClose: () => void;
}

const PERCENT = 100;

const DossierSheet = ({ pipelineId, isOpen, onClose }: DossierSheetProps) => {
    const target = { path: { id: pipelineId } };
    const questions = useQuery(literatureRoutes.questions, target).data ?? [];
    const papers = useQuery(literatureRoutes.papers, target).data ?? [];
    const chosen = questions.find((question) => question.isChosen);
    const others = questions.filter((question) => !question.isChosen);
    if(chosen === undefined) return null;
    const { dossier } = chosen;

    return (
        <Dialog isOpen={isOpen} onClose={onClose} label='Novelty dossier' placement='right' width='max-w-[36rem]'>
            <DialogHead title='Novelty dossier' onClose={onClose} />
            <ScrollShadow hideScrollBar size={28} className='min-h-0 flex-1 pb-6'>
                <section className='flex flex-col gap-3 px-5 py-5'>
                    <span className={`text-[12px] font-medium ${QUESTION_VERDICT[chosen.verdict].tone}`}>{QUESTION_VERDICT[chosen.verdict].label}</span>
                    <p className='text-balance text-[17px] font-medium leading-[1.45] tracking-[-0.01em] text-foreground'>{chosen.text}</p>
                    <p className='text-[13px] leading-[1.55] text-foreground/80'>{chosen.evidence}</p>
                    <div className='flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12.5px] text-muted'>
                        <span className='tabular-nums'>{chosen.papersRead} papers read · {dossier.searches} searches</span>
                        <span className='flex items-center gap-2'>
                            <span className='w-24'><Meter value={dossier.coverage} label='Estimated coverage of the literature' /></span>
                            <span className='tabular-nums'>{Math.round(dossier.coverage * PERCENT)}% coverage</span>
                        </span>
                    </div>
                    <p className='text-[12.5px] leading-[1.55] text-muted'>Searched {dossier.sources.join(', ')}. Coverage is estimated from how fast new relevant papers stopped appearing as the searches widened.{dossier.unreadable === 0 ? '' : ` ${dossier.unreadable} paywalled papers could not be read in full and are listed in the workspace.`}</p>
                </section>
                <section aria-label='Closest prior work' className='flex flex-col gap-2'>
                    <h3 className='px-5 text-[13px] font-medium'>Closest prior work</h3>
                    <ul className='border-y border-line'>{papers.filter((paper) => dossier.closestIds.includes(paper.id)).map((paper) => <PaperLine key={paper.id} paper={paper} />)}</ul>
                </section>
                {others.length === 0 ? null : (
                    <section aria-label='Also considered' className='mt-6 flex flex-col gap-2'>
                        <h3 className='px-5 text-[13px] font-medium'>Also considered</h3>
                        <ul className='border-y border-line'>
                            {others.map((question) => (
                                <li key={question.id} className='flex flex-col gap-1 border-b border-line px-5 py-3 last:border-b-0'>
                                    <span className={`text-[12px] ${QUESTION_VERDICT[question.verdict].tone}`}>{QUESTION_VERDICT[question.verdict].label}</span>
                                    <span className='text-[13px] leading-[1.45] text-foreground'>{question.text}</span>
                                    <span className='text-[12.5px] leading-[1.5] text-muted'>{question.evidence}</span>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}
            </ScrollShadow>
        </Dialog>
    );
};

export default DossierSheet;
