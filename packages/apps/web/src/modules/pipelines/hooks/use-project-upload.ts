import { PickedFile, archiveOf } from '@/modules/pipelines/utils/project-archive';
import { toError } from '@pollium/readable-react/http/ApiError';
import { UploadProgress, upload } from '@pollium/readable-react/http/upload';
import { ProjectUpload } from '@science/contracts/projects/domain';
import { PROJECT_FIELD, projectRoutes } from '@science/contracts/projects/routes';
import { useEffect, useRef, useState } from 'react';

export type Sending =
    | { state: 'idle' }
    | { state: 'sending'; fraction: number }
    | { state: 'ready'; project: ProjectUpload }
    | { state: 'failed'; error: Error };

const fractionOf = ({ loaded, total }: UploadProgress): number => total === 0 ? 0 : loaded / total;

export const useProjectUpload = () => {
    const [sending, setSending] = useState<Sending>({ state: 'idle' });
    const inFlight = useRef<AbortController | null>(null);

    useEffect(() => () => inFlight.current?.abort(), []);

    const send = async (name: string, files: PickedFile[]) => {
        inFlight.current?.abort();
        const controller = new AbortController();
        inFlight.current = controller;
        const settle = (next: Sending) => {
            if(inFlight.current === controller) setSending(next);
        };
        settle({ state: 'sending', fraction: 0 });
        try{
            const form = new FormData();
            form.append(PROJECT_FIELD, await archiveOf(name, files));
            const project = await upload<ProjectUpload>(projectRoutes.upload.path, form, { method: projectRoutes.upload.method, signal: controller.signal, onProgress: (progress) => settle({ state: 'sending', fraction: fractionOf(progress) }) });
            settle({ state: 'ready', project });
        }catch(cause: unknown){
            settle({ state: 'failed', error: toError(cause) });
        }
    };

    return { sending, send };
};
