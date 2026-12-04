import { FileText, X } from 'lucide-react';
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
            <div className='flex gap-2'>
                <label htmlFor='seed-input' className='sr-only'>DOI or arXiv identifier</label>
                <input
                    id='seed-input'
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    onKeyDown={onKey}
                    placeholder='Paste a DOI, an arXiv id or a link, then Enter'
                    className='h-9 min-w-0 flex-1 rounded-md border border-line bg-panel px-3 font-mono text-[12.5px] outline-none placeholder:font-sans placeholder:text-faint focus:border-foreground/30'
                />
                <button type='button' onClick={add} className='h-9 rounded-md border border-line px-3 text-[12.5px] hover:bg-hover'>Add</button>
            </div>
            {seeds.length === 0 ? null : (
                <ul className='overflow-hidden rounded-lg border border-line'>
                    {seeds.map((seed) => (
                        <li key={seed} className='flex h-10 items-center gap-2.5 border-b border-line px-3 last:border-b-0'>
                            <FileText className='size-4 shrink-0 text-muted' aria-hidden='true' />
                            <span className='min-w-0 flex-1 truncate font-mono text-[12px]'>{seed}</span>
                            <span className='hidden text-[12px] text-faint sm:inline'>resolved when the fleet starts</span>
                            <button type='button' aria-label={`Remove ${seed}`} onClick={() => onChange(seeds.filter((entry) => entry !== seed))} className='grid size-6 place-items-center rounded-md text-muted hover:bg-hover hover:text-foreground'>
                                <X className='size-3.5' aria-hidden='true' />
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            <p className='text-[12px] leading-[1.5] text-faint'>Three to ten papers is enough. The surveyors follow their citations in both directions, so give the ones that define the area rather than every paper you know.</p>
        </div>
    );
};

export default SeedPapers;
