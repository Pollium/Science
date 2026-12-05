import { X } from 'lucide-react';
import { KeyboardEvent, useState } from 'react';

interface SeedPapersProps{
    seeds: string[];
    onChange: (seeds: string[]) => void;
}

const SeedPapers = ({ seeds, onChange }: SeedPapersProps) => {
    const [text, setText] = useState('');

    const add = () => {
        const identifiers = text.split(/[\s,]+/).map((part) => part.trim()).filter((part) => part !== '' && !seeds.includes(part));
        if(identifiers.length === 0) return;
        onChange([...seeds, ...identifiers]);
        setText('');
    };

    const onKey = (event: KeyboardEvent) => {
        if(event.key !== 'Enter') return;
        event.preventDefault();
        add();
    };

    return (
        <div className='flex flex-col gap-2'>
            <div className='overflow-hidden rounded-2xl bg-foreground/[0.04]'>
                <div className='flex items-center gap-2 pe-2'>
                    <label htmlFor='seed-input' className='sr-only'>DOI or arXiv identifier</label>
                    <input
                        id='seed-input'
                        value={text}
                        onChange={(event) => setText(event.target.value)}
                        onKeyDown={onKey}
                        placeholder='Paste a DOI, an arXiv id or a link'
                        className='h-12 min-w-0 flex-1 bg-transparent px-4 text-[15px] text-foreground outline-none placeholder:text-faint'
                    />
                    <button type='button' onClick={add} disabled={text.trim() === ''} className='h-8 shrink-0 rounded-full px-3.5 text-[13px] font-medium text-foreground transition-colors hover:bg-foreground/[0.06] disabled:text-faint'>Add</button>
                </div>
                {seeds.length === 0 ? null : (
                    <ul className='border-t border-line'>
                        {seeds.map((seed) => (
                            <li key={seed} className='ms-4 flex h-11 items-center gap-2.5 border-b border-line pe-2 last:border-b-0'>
                                <span className='min-w-0 flex-1 truncate text-[14px] text-foreground'>{seed}</span>
                                <button type='button' aria-label={`Remove ${seed}`} onClick={() => onChange(seeds.filter((entry) => entry !== seed))} className='grid size-7 place-items-center rounded-full text-muted transition-colors hover:bg-foreground/[0.06] hover:text-foreground'>
                                    <X className='size-3.5' aria-hidden='true' />
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
            <p className='px-4 text-[12.5px] leading-[1.5] text-muted'>Three to ten papers that define the area. The surveyors follow their citations both ways.</p>
        </div>
    );
};

export default SeedPapers;
