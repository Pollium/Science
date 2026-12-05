import { call } from '@pollium/readable-react/http/call';
import { RewriteRequest } from '@science/contracts/workspaces/domain';
import { workspaceRoutes } from '@science/contracts/workspaces/routes';

const FENCE_OPEN = /^\s*```[a-z]*\n?/i;
const FENCE_CLOSE = /\n?`{1,3}\s*$/;

export const WRITER_FALLBACK = 'claude-opus-5-5';

export const cleaned = (text: string): string => text.replace(FENCE_OPEN, '').replace(FENCE_CLOSE, '').replace(/\s+$/, '');

export const rewrite = async (workspaceId: string, request: RewriteRequest, onText: (text: string) => void): Promise<string> => {
    const response = await call(workspaceRoutes.rewrite, { path: { id: workspaceId }, body: request, as: 'response' });
    const reader = response.body?.pipeThrough(new TextDecoderStream()).getReader();
    if(reader === undefined) throw new Error('The writer sent nothing back');
    let text = '';
    let next = await reader.read();
    while(!next.done){
        text += next.value;
        onText(text);
        next = await reader.read();
    }

    return text;
};
