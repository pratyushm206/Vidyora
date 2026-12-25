import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, FileText, Loader, X } from 'lucide-react';
import { DEMO_USER, getDocuments, getDocumentFile } from '../services/api';

export default function PdfViewer() {
    const { documentId } = useParams();
    const [searchParams] = useSearchParams();
    const requestedPage = Number(searchParams.get('page'));
    const navigate = useNavigate();
    const [item, setItem] = useState(null);
    const [url, setUrl] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        let active = true;
        let objectUrl = '';
        async function load() {
            try {
                const [{ data: list }, { data: file }] = await Promise.all([
                    getDocuments(DEMO_USER),
                    getDocumentFile(documentId),
                ]);
                if (!active) return;
                const found = list.documents?.find(doc => doc.id === documentId);
                setItem(found || { filename: 'Study material', source: '' });
                objectUrl = URL.createObjectURL(new Blob([file], { type: 'application/pdf' }));
                setUrl(objectUrl);
            } catch (err) {
                if (active) setError(err.response?.data?.detail || 'Could not open this PDF. Try again from your library.');
            }
        }
        load();
        return () => {
            active = false;
            if (objectUrl) URL.revokeObjectURL(objectUrl);
        };
    }, [documentId]);

    useEffect(() => {
        const onKeyDown = event => { if (event.key === 'Escape') navigate('/library'); };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [navigate]);

    const title = item?.source || item?.filename || 'Opening PDF…';

    return <div className="flex h-full flex-col bg-[#101b18] text-white">
        <header className="z-10 flex min-h-[72px] shrink-0 items-center gap-4 border-b border-white/10 bg-[#14231e] px-4 sm:px-7">
            <button type="button" onClick={() => navigate('/library')} aria-label="Close PDF and return to library" title="Back to library" className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/15 bg-white/5 text-slate-100 transition hover:bg-white/15 focus:outline-none focus:ring-2 focus:ring-emerald-300"><X size={21}/></button>
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-900/70 text-emerald-200"><FileText size={20}/></span>
            <div className="min-w-0 flex-1"><h1 className="truncate text-base font-semibold sm:text-lg" title={title}>{title}</h1><p className="truncate text-xs text-slate-400">{item?.filename && item.filename !== title ? item.filename : 'PDF from your library'}</p></div>
            <button type="button" onClick={() => navigate('/library')} className="hidden shrink-0 items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-white/10 sm:inline-flex"><ArrowLeft size={16}/> Library</button>
        </header>
        <main className="min-h-0 flex-1 bg-[#0b100e] p-2 sm:p-4">
                {error ? <div role="alert" className="mx-auto mt-8 max-w-xl rounded-2xl border border-rose-900 bg-rose-950/50 p-5 text-sm text-rose-100">{error}<button type="button" onClick={() => navigate('/library')} className="ml-2 underline">Return to library</button></div> : url ? <iframe title={title} src={url + (Number.isInteger(requestedPage) && requestedPage > 0 ? '#page=' + requestedPage : '')} className="h-full w-full rounded-lg border border-white/10 bg-white"/> : <div role="status" className="flex h-full items-center justify-center gap-3 text-sm text-slate-300"><Loader size={19} className="animate-spin"/>Loading your PDF…</div>}
        </main>
    </div>;
}
