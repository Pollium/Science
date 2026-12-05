import { EDITOR_OPTIONS, followTheme, monaco } from '@/modules/paper/utils/monaco';
import { useEffect, useRef } from 'react';

const SourceEditor = ({ onReady }: { onReady: (editor: monaco.editor.IStandaloneCodeEditor | null) => void }) => {
    const host = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const node = host.current;
        if(node === null) return;
        const theme = followTheme();
        const editor = monaco.editor.create(node, EDITOR_OPTIONS);
        onReady(editor);

        return () => {
            onReady(null);
            editor.dispose();
            theme.dispose();
        };
    }, [onReady]);

    return <div ref={host} className='h-full min-h-0' />;
};

export default SourceEditor;
