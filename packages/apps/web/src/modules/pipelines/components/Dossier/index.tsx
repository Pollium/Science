import { papersOf } from '@/mock/literature';
import { NoveltyDossier } from '@science/contracts/literature/domain';

const Dossier = ({ dossier }: { dossier: NoveltyDossier }) => (
    <div className='flex flex-col gap-3 text-[12.5px] leading-[1.5]'>
        <p className='text-muted'>Searched {dossier.sources.join(', ')}. Coverage is estimated from how fast new relevant papers stopped appearing as the searches widened.{dossier.unreadable === 0 ? '' : ` ${dossier.unreadable} paywalled papers could not be read in full and are listed in the workspace.`}</p>
        <ul className='flex flex-col gap-1 text-muted'>
            {papersOf(dossier.closestIds).map((paper) => <li key={paper.id}><span className='text-foreground'>{paper.authors} ({paper.year})</span>, <span className='italic'>{paper.title}</span></li>)}
        </ul>
    </div>
);

export default Dossier;
