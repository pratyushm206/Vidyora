import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Image as ImageIcon } from 'lucide-react';
import { getStudyVisualPage } from '../services/api';

export default function StudyVisual({ visual }) {
    const [url, setUrl] = useState('');
    const [failed, setFailed] = useState(false);
    useEffect(() => {
        let active = true;
        let objectUrl;
        getStudyVisualPage(visual.document_id, visual.page).then(({ data }) => {
            if (!active) return;
            objectUrl = URL.createObjectURL(data);
            setUrl(objectUrl);
        }).catch(() => { if (active) setFailed(true); });
        return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
    }, [visual.document_id, visual.page]);

    return <figure className="overflow-hidden rounded-xl border border-[#d4dfd3] bg-[#f7f9f4] dark:border-slate-600 dark:bg-slate-900">
        {failed ? <p role="alert" className="p-4 text-sm">This page preview could not be displayed.</p> : url
            ? <a href={url} target="_blank" rel="noreferrer" title="Open full-size page preview"><img src={url} alt={`Page ${visual.page} from ${visual.source}`} className="mx-auto max-h-[32rem] w-full object-contain"/></a>
            : <p role="status" className="p-4 text-sm">Loading page preview…</p>}
        <figcaption className="flex flex-wrap items-center gap-2 px-3 py-2 text-xs text-[#53665b] dark:text-slate-300">
            <ImageIcon size={14}/> {visual.source} · Page {visual.page}
            <Link to={`/library/${visual.document_id}/view?page=${visual.page}`} className="ml-auto font-semibold underline">Open PDF</Link>
        </figcaption>
    </figure>;
}
