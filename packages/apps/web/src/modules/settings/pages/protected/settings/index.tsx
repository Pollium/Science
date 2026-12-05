import Bar from '@/shared/components/Bar';
import Empty from '@/shared/components/Empty';
import Row from '@/shared/components/Row';
import Section from '@/shared/components/Section';
import Toggle from '@/modules/pipelines/components/Toggle';
import { plural } from '@/shared/utils/format';
import { toastFailure } from '@/shared/utils/failure';
import { describeError } from '@pollium/readable-react/errors/copy';
import { setData } from '@pollium/readable-react/query/data';
import { useMutation } from '@pollium/readable-react/query/useMutation';
import { useQuery } from '@pollium/readable-react/query/useQuery';
import { QueryState } from '@pollium/readable-react/states/QueryState';
import { LabGatesUpdate } from '@science/contracts/labs/domain';
import { labRoutes } from '@science/contracts/labs/routes';
import { Settings } from 'lucide-react';

const SettingsPage = () => {
    const settings = useQuery(labRoutes.settings);
    const update = useMutation(labRoutes.updateSettings, {
        optimistic: (change) => setData(labRoutes.settings, {}, (current) => current === undefined ? undefined : { ...current, ...change })
    });

    const change = async (gates: LabGatesUpdate) => {
        try{
            await update.run({ body: gates });
        }catch(cause: unknown){
            toastFailure(cause);
        }
    };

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
                            <span className='flex min-w-0 flex-col gap-1'>
                                <span className='text-[13px]'>Writing standard <span className='text-faint'>craft/writing.md</span></span>
                                <span className='text-[12.5px] leading-[1.5] text-muted'>Paragraphs carry one argument from what the reader knows to what is new. Lists, colons and semicolons appear only where the content is a list. prose_lint measures the mechanical tells on every build.</span>
                            </span>
                        </div>
                        <div className='flex items-start gap-3 px-4 py-3.5'>
                            <span className='flex min-w-0 flex-col gap-1'>
                                <span className='text-[13px]'>Figure standard <span className='text-faint'>craft/figures.md</span></span>
                                <span className='text-[12.5px] leading-[1.5] text-muted'>Figures are drawn from data in code at the venue's print width, with colour-blind safe palettes and every error bar declared. figkit check rejects the mechanical slop.</span>
                            </span>
                        </div>
                    </Section>
                    <QueryState query={settings} failed={(error) => <Empty>{describeError(error)}</Empty>}>
                        {(lab) => (
                            <>
                                <Section title='Gates' note='A paper that fails a gate goes back to the fleet instead of to you.'>
                                    <div className='flex flex-col px-4 py-2'>
                                        <Toggle label='Block on prose_lint' detail='Colon, semicolon and dash rates, lists in prose, banned phrases and flat sentence rhythm.' isOn={lab.blocksProse} onChange={(isOn) => { void change({ blocksProse: isOn }); }} />
                                        <Toggle label='Block on figkit check' detail='Fonts below the minimum at print size, overlapping labels, rainbow colour maps, missing units.' isOn={lab.blocksFigures} onChange={(isOn) => { void change({ blocksFigures: isOn }); }} />
                                        <Toggle label='Sign every exported bundle' detail='Adds your decisions, the claims you approved and a declaration of AI use, as arXiv and most journals now ask.' isOn={lab.signsBundle} onChange={(isOn) => { void change({ signsBundle: isOn }); }} />
                                    </div>
                                </Section>
                                <Section title='Lab' note='Accounts and members come from Omni, Pollium identity.'>
                                    <div className='flex flex-col gap-0.5 px-4 py-3'>
                                        <Row label='Name'>{lab.name}</Row>
                                        <Row label='Members'>{plural(lab.members, 'person', 'people')}</Row>
                                        <Row label='Sign-in'>Omni · Google, GitHub, email</Row>
                                    </div>
                                </Section>
                            </>
                        )}
                    </QueryState>
                </div>
            </div>
        </div>
    );
};

export default SettingsPage;
