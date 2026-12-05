import { handoffUrl, safeNext, signInWith, takeHandoff } from '@/modules/auth/utils/omni';
import Shimmer from '@/shared/components/Shimmer';
import { describeError } from '@pollium/readable-react/errors/copy';
import { toError } from '@pollium/readable-react/http/ApiError';
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

const restart = async (next: string | null) => {
    window.location.replace(await handoffUrl(next));
};

const Callback = () => {
    const navigate = useNavigate();
    const [params] = useSearchParams();
    const code = params.get('code') ?? '';
    const returnTo = params.get('next');
    const [failure, setFailure] = useState<Error | null>(null);
    const next = useRef<string | null>(null);
    const started = useRef(false);

    useEffect(() => {
        if(started.current) return;
        started.current = true;
        const pending = takeHandoff();
        next.current = pending?.next ?? returnTo;

        const finish = async () => {
            if(code === '' || pending === null){
                await restart(next.current);

                return;
            }
            try{
                await signInWith(code, pending.verifier);
                await navigate(safeNext(pending.next), { replace: true });
            }catch(cause: unknown){
                setFailure(toError(cause));
            }
        };

        void finish();
    }, [code, returnTo, navigate]);

    return (
        <main className='grid min-h-dvh place-items-center bg-side px-4'>
            <div className='animate-enter flex w-full max-w-[22rem] flex-col items-center gap-6 text-center'>
                <img src='/favicon.svg' alt='' className='size-10 rounded-[10px]' />
                {failure === null ? <Shimmer>Signing you in</Shimmer> : (
                    <>
                        <div className='flex flex-col gap-1.5'>
                            <h1 className='text-[20px] font-semibold tracking-[-0.02em]'>Sign-in did not finish</h1>
                            <p role='alert' className='text-[13.5px] leading-[1.5] text-muted'>{describeError(failure)}</p>
                        </div>
                        <button type='button' onClick={() => void restart(next.current)} className='flex h-9 w-full items-center justify-center rounded-lg bg-foreground text-[13px] font-medium text-panel transition-opacity hover:opacity-90'>
                            Try again
                        </button>
                    </>
                )}
            </div>
        </main>
    );
};

export default Callback;
