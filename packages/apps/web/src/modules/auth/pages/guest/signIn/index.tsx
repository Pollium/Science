import { handoffUrl, isOmniSignIn } from '@/modules/auth/utils/omni';
import { session } from '@pollium/readable-react/session/session';
import { useMutation } from '@pollium/readable-react/query/useMutation';
import { labRoutes } from '@science/contracts/labs/routes';
import { ArrowRight } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';

const DEV_RESEARCHER = { email: 'researcher@science.local', name: 'Researcher' };
const HINT = isOmniSignIn ? 'You sign in with the account you use across Pollium.' : 'In development this opens a sample lab.';

const SignIn = () => {
    const signIn = useMutation(labRoutes.signIn);
    const [params] = useSearchParams();

    const start = async () => {
        if(isOmniSignIn){
            window.location.assign(await handoffUrl(params.get('next')));

            return;
        }
        const { token } = await signIn.run({ body: DEV_RESEARCHER });
        session.start(token);
    };

    return (
        <main className='grid min-h-dvh place-items-center bg-side px-4'>
            <div className='animate-enter flex w-full max-w-[22rem] flex-col items-center gap-6 text-center'>
                <img src='/favicon.svg' alt='' className='size-10 rounded-[10px]' />
                <div className='flex flex-col gap-1.5'>
                    <h1 className='text-[20px] font-semibold tracking-[-0.02em]'>Pollium Science</h1>
                    <p className='text-[13.5px] leading-[1.5] text-muted'>A research team of agents that finds open questions, answers them on your own machines and writes the paper for you to judge.</p>
                </div>
                <button type='button' disabled={signIn.loading} onClick={() => void start().catch(() => undefined)} className='flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-foreground text-[13px] font-medium text-panel transition-opacity hover:opacity-90 disabled:opacity-60'>
                    Continue with Pollium
                    <ArrowRight className='size-4' aria-hidden='true' />
                </button>
                <p className='text-[12px] text-faint'>{signIn.error === undefined ? HINT :'The api did not answer. Start it with pnpm dev.'}</p>
            </div>
        </main>
    );
};

export default SignIn;
