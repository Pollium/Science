import { CircleCheck, CircleDashed } from 'lucide-react';

interface Gate{
    label: string;
    detail: string;
    isPassed: boolean;
}

const GATES: Gate[] = [
    { label: 'Prose standard', detail: 'prose_lint passes on every .tex file', isPassed: true },
    { label: 'Figure standard', detail: 'figkit check passes at the template width', isPassed: true },
    { label: 'Citations', detail: 'every reference resolves and supports its sentence', isPassed: true },
    { label: 'Adversarial review', detail: 'Reviewer 2 has no open objection', isPassed: true },
    { label: 'Reproducible', detail: 'image digest pinned, figures rebuild from data/', isPassed: true },
    { label: 'Your sign-off', detail: 'nothing leaves the workspace without it', isPassed: false }
];

const GateList = () => (
    <ul className='flex flex-col'>
        {GATES.map((gate) => (
            <li key={gate.label} className='flex items-start gap-2.5 border-b border-line px-4 py-2.5 last:border-b-0'>
                {gate.isPassed ? <CircleCheck className='mt-px size-4 shrink-0 text-live' aria-label='Passed' /> : <CircleDashed className='mt-px size-4 shrink-0 text-faint' aria-label='Pending' />}
                <span className='flex min-w-0 flex-col'>
                    <span className='text-[13px] text-foreground'>{gate.label}</span>
                    <span className='text-[12px] text-muted'>{gate.detail}</span>
                </span>
            </li>
        ))}
    </ul>
);

export default GateList;
