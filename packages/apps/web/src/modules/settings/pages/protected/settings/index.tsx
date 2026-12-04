import Bar from '@/shared/components/Bar';
import Row from '@/shared/components/Row';
import Section from '@/shared/components/Section';
import Toggle from '@/modules/pipelines/components/Toggle';
import { ChartSpline, PenLine, Settings } from 'lucide-react';
import { useState } from 'react';

const SettingsPage = () => {
    const [blocksProse, setBlocksProse] = useState(true);
    const [blocksFigures, setBlocksFigures] = useState(true);
    const [signsBundle, setSignsBundle] = useState(true);

    return (
        <div className='flex min-h-0 flex-1 flex-col'>
            <Bar>
                <Settings className='size-4 text-muted' aria-hidden='true' />
                <h1 className='text-[13px] font-medium'>Settings</h1>
            </Bar>
            <div className='min-h-0 flex-1 overflow-y-auto'>
                <div className='mx-auto flex w-full max-w-[48rem] flex-col gap-8 px-4 py-6 sm:px-6'>
                    <Section title='Standards' note='What every paper is held to before it reaches you. The editor and the figure agent work against these files.'>
                        <div className='flex items-start gap-3 border-b border-line px-4 py-3.5'>
                            <PenLine className='mt-0.5 size-4 shrink-0 text-muted' aria-hidden='true' />
                            <span className='flex min-w-0 flex-col gap-1'>
                                <span className='text-[13px]'>Writing standard <span className='font-mono text-[11.5px] text-faint'>craft/writing.md</span></span>
                                <span className='text-[12.5px] leading-[1.5] text-muted'>Paragraphs carry one argument from what the reader knows to what is new. Lists, colons and semicolons appear only where the content is a list. prose_lint measures the mechanical tells on every build.</span>
                            </span>
                        </div>
                        <div className='flex items-start gap-3 px-4 py-3.5'>
                            <ChartSpline className='mt-0.5 size-4 shrink-0 text-muted' aria-hidden='true' />
                            <span className='flex min-w-0 flex-col gap-1'>
                                <span className='text-[13px]'>Figure standard <span className='font-mono text-[11.5px] text-faint'>craft/figures.md</span></span>
                                <span className='text-[12.5px] leading-[1.5] text-muted'>Figures are drawn from data in code at the venue's print width, with colour-blind safe palettes and every error bar declared. figkit check rejects the mechanical slop.</span>
                            </span>
                        </div>
                    </Section>
                    <Section title='Gates' note='A paper that fails a gate goes back to the fleet instead of to you.'>
                        <div className='flex flex-col px-4 py-2'>
                            <Toggle label='Block on prose_lint' detail='Colon, semicolon and dash rates, lists in prose, banned phrases and flat sentence rhythm.' isOn={blocksProse} onChange={setBlocksProse} />
                            <Toggle label='Block on figkit check' detail='Fonts below the minimum at print size, overlapping labels, rainbow colour maps, missing units.' isOn={blocksFigures} onChange={setBlocksFigures} />
                            <Toggle label='Sign every exported bundle' detail='Adds your decisions, the claims you approved and a declaration of AI use, as arXiv and most journals now ask.' isOn={signsBundle} onChange={setSignsBundle} />
                        </div>
                    </Section>
                    <Section title='Lab' note='Accounts and members come from Omni, Pollium identity.'>
                        <div className='flex flex-col gap-0.5 px-4 py-3'>
                            <Row label='Name'>Research lab</Row>
                            <Row label='Members'>4 people</Row>
                            <Row label='Sign-in'>Omni · Google, GitHub, email</Row>
                        </div>
                    </Section>
                </div>
            </div>
        </div>
    );
};

export default SettingsPage;
