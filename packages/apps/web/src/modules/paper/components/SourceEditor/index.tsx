import { EditorView } from '@codemirror/view';
import { useEffect, useRef } from 'react';

const SourceEditor = ({ onReady }: { onReady: (view: EditorView | null) => void }) => {
    const host = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const node = host.current;
        if(node === null) return;
        const view = new EditorView({ parent: node });
        onReady(view);

        return () => {
            onReady(null);
            view.destroy();
        };
    }, [onReady]);

    return <div ref={host} className='h-full min-h-0' />;
};

export default SourceEditor;
