import { Sending } from '@/modules/pipelines/hooks/use-project-upload';
import { detailOf, uploadFailureOf } from '@/modules/pipelines/utils/copy';
import Meter from '@/shared/components/Meter';

interface UploadStatusProps{
    sending: Sending;
}

const PERCENT = 100;

const UploadStatus = ({ sending }: UploadStatusProps) => {
    if(sending.state === 'sending'){
        const percent = Math.round(sending.fraction * PERCENT);

        return (
            <div className='mt-3 flex flex-col gap-1.5'>
                <Meter value={sending.fraction} label='Uploading the project' />
                <span aria-live='polite' className='text-[12px] text-muted'>{percent === PERCENT ? 'Reading the project' : `Uploading, ${percent}%`}</span>
            </div>
        );
    }
    if(sending.state !== 'failed') return null;
    const detail = detailOf(sending.error);

    return (
        <div role='alert' className='mt-2 flex flex-col gap-0.5 text-[12.5px]'>
            <p className='text-stop'>{uploadFailureOf(sending.error)}</p>
            {detail === '' ? null : <p className='break-all text-muted'>{detail}</p>}
        </div>
    );
};

export default UploadStatus;
