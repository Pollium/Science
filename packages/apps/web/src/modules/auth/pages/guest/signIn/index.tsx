import { session } from '@pollium/readable-react/session/session';
import { ArrowRight } from 'lucide-react';

const DEMO_TOKEN = 'demo';

const SignIn = () => (
    <main className='grid min-h-dvh place-items-center bg-side px-4'>
        <div className='animate-enter flex w-full max-w-[22rem] flex-col items-center gap-6 text-center'>
            <img src='/favicon.svg' alt='' className='size-10 rounded-[10px]' />
            <div className='flex flex-col gap-1.5'>
                <h1 className='text-[20px] font-semibold tracking-[-0.02em]'>Pollium Science</h1>
                <p className='text-[13.5px] leading-[1.5] text-muted'>A research team of agents that finds open questions, answers them on your own machines and writes the paper for you to judge.</p>
            </div>
            <button type='button' onClick={() => session.start(DEMO_TOKEN)} className='flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-foreground text-[13px] font-medium text-panel transition-opacity hover:opacity-90'>
                Continue with Pollium
                <ArrowRight className='size-4' aria-hidden='true' />
            </button>
            <p className='text-[12px] text-faint'>Sign-in goes through Omni. In this mockup it opens a sample lab.</p>
        </div>
    </main>
);

export default SignIn;
