import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowUpRight, Check, Edit3, Eye, FileText, Loader, NotebookPen, Trash2, Upload, X } from 'lucide-react';
import { DEMO_USER, deleteDocument, getCachedDocuments, getDocuments, getDocumentContent, updateDocumentContent, setCachedDocuments } from '../services/api';

const formatSize = bytes => {
    if (!bytes) return 'Text note';
    return bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(0)} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export default function Library() {
    const navigate = useNavigate();
    const [items, setItems] = useState(() => getCachedDocuments() || []);
    const [loading, setLoading] = useState(() => getCachedDocuments() === null);
    const [error, setError] = useState('');
    const [viewer, setViewer] = useState(null);
    const [noteContent, setNoteContent] = useState('');
    const [draft, setDraft] = useState('');
    const [editing, setEditing] = useState(false);
    const [modalLoading, setModalLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [modalError, setModalError] = useState('');

    const refreshItems = useCallback(async () => {
        const { data } = await getDocuments(DEMO_USER);
        setItems(Array.isArray(data.documents) ? data.documents : []);
    }, []);

    useEffect(() => {
        let active = true;
        getDocuments(DEMO_USER)
            .then(({ data }) => { if (active) setItems(Array.isArray(data.documents) ? data.documents : []); })
            .catch(() => { if (active) setError('Could not load your library. Check your connection and retry.'); })
            .finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
    }, []);

    const closeViewer = () => {
        setViewer(null);
        setNoteContent('');
        setDraft('');
        setEditing(false);
        setModalError('');
    };

    async function openItem(item, startEditing = false) {
        if (item.kind === 'pdf') {
            navigate(`/library/${item.id}/view`);
            return;
        }
        setViewer(item);
        setModalLoading(true);
        setModalError('');
        setEditing(startEditing);
        setNoteContent('');
        setDraft('');
        try {
            const { data } = await getDocumentContent(item.id);
            setNoteContent(data.content);
            setDraft(data.content);
        } catch (err) {
            setModalError(err.response?.data?.detail || 'Could not open this library item.');
        } finally {
            setModalLoading(false);
        }
    }

    async function saveNote() {
        setSaving(true);
        setModalError('');
        try {
            const { data } = await updateDocumentContent(viewer.id, draft);
            setNoteContent(draft);
            setItems(previous => {
                const next = previous.map(item => item.id === viewer.id ? { ...item, file_size_bytes: data.file_size_bytes } : item);
                setCachedDocuments(next);
                return next;
            });
            setEditing(false);
        } catch (err) {
            setModalError(err.response?.data?.detail || 'Could not save your note.');
        } finally {
            setSaving(false);
        }
    }

    async function removeItem(item) {
        if (!window.confirm(`Delete “${item.source || item.filename}” from your library?`)) return;
        try {
            await deleteDocument(item.id);
            setItems(previous => {
                const next = previous.filter(entry => entry.id !== item.id);
                setCachedDocuments(next);
                return next;
            });
            if (viewer?.id === item.id) closeViewer();
        } catch (err) {
            setError(err.response?.data?.detail || 'Could not delete this item.');
        }
    }

    return <div className="page-enter mx-auto max-w-6xl space-y-7 pb-12">
        <section className="flex flex-col justify-between gap-5 rounded-[1.8rem] border border-[#d8e3d4] bg-gradient-to-br from-[#f8faf5] via-[#f0f5ec] to-[#e5efe2] p-6 dark:border-slate-700 dark:from-[#1a2b23] dark:via-[#1b3027] dark:to-[#1d352a] sm:flex-row sm:items-center sm:p-9">
            <div><p className="mb-2 text-xs font-bold uppercase tracking-[.18em] text-[#62816b] dark:text-emerald-300">Your study materials</p><h1 className="text-3xl font-semibold tracking-tight text-[#193c30] dark:text-white sm:text-4xl">My Library</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-[#586d60] dark:text-slate-300">View your PDFs, read or edit pasted notes, and remove materials you no longer need.</p></div>
            <Link to="/ingest" className="inline-flex h-fit items-center justify-center gap-2 rounded-full bg-[#1f5b49] px-5 py-3 font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#174737]"><Upload size={17}/> Add materials <ArrowUpRight size={15}/></Link>
        </section>

        {error && <div role="alert" className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"><AlertCircle size={18}/>{error}<button type="button" onClick={() => { setError(''); refreshItems().catch(() => setError('Could not reload your library.')); }} className="ml-auto font-semibold underline">Retry</button></div>}
        <section className="space-y-3">
            <div className="flex items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#7f906f]">Saved items</p><h2 className="mt-1 text-xl font-semibold text-[#193c30] dark:text-white">{items.length} {items.length === 1 ? 'material' : 'materials'}</h2></div><Link to="/ingest" className="text-sm font-semibold text-[#285540] hover:underline dark:text-emerald-300">Upload or paste notes</Link></div>
            {loading ? <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#e1e7dc] bg-white/70 p-12 text-sm text-[#68796f] dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400"><Loader size={17} className="animate-spin"/> Loading your library…</div> : items.length === 0 ? <div className="rounded-2xl border border-dashed border-[#cbd9c8] bg-white/60 p-10 text-center dark:border-slate-700 dark:bg-slate-900/40"><NotebookPen size={30} className="mx-auto text-[#729279]"/><h3 className="mt-3 font-semibold">Your library is empty</h3><p className="mt-1 text-sm text-[#68796f] dark:text-slate-400">Add a PDF or paste notes to see them here.</p><Link to="/ingest" className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#1f5b49] px-4 py-2.5 text-sm font-semibold text-white"><Upload size={15}/> Add your first material</Link></div> : <div className="grid gap-3 md:grid-cols-2">{items.map(item => {
                const isPdf = item.kind === 'pdf';
                const canView = Boolean(item.viewable ?? item.summarizable);
                return <article key={item.id} className="flex min-w-0 items-start gap-4 rounded-2xl border border-[#e1e7dc] bg-white/80 p-4 shadow-sm dark:border-slate-800 dark:bg-[#172622] sm:p-5">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#e8f0e5] text-[#35674d] dark:bg-emerald-950 dark:text-emerald-200">{isPdf ? <FileText size={20}/> : <NotebookPen size={20}/>}</span>
                    <div className="min-w-0 flex-1"><h3 className="truncate font-semibold text-[#203b2f] dark:text-white" title={item.source || item.filename}>{item.source || item.filename}</h3><p className="mt-1 truncate text-xs text-[#68796f] dark:text-slate-400">{item.filename} · {isPdf ? 'PDF' : 'Pasted notes'} · {formatSize(item.file_size_bytes)}</p><p className="mt-1 text-xs text-[#829187] dark:text-slate-500">Added {new Date(item.created_at).toLocaleDateString()}</p>{!canView && <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">Original file unavailable. Re-upload it from Materials to view it.</p>}</div>
                    <div className="flex shrink-0 items-center gap-1"><button type="button" disabled={!canView} onClick={() => openItem(item)} title={isPdf ? 'View PDF' : 'Read note'} aria-label={isPdf ? 'View PDF' : 'Read note'} className="rounded-lg p-2 text-[#466a53] hover:bg-[#edf3e9] disabled:cursor-not-allowed disabled:opacity-35 dark:text-emerald-200 dark:hover:bg-slate-800"><Eye size={17}/></button>{!isPdf && canView && <button type="button" onClick={() => openItem(item, true)} title="Edit note" aria-label="Edit note" className="rounded-lg p-2 text-[#466a53] hover:bg-[#edf3e9] dark:text-emerald-200 dark:hover:bg-slate-800"><Edit3 size={16}/></button>}<button type="button" onClick={() => removeItem(item)} title="Delete material" aria-label="Delete material" className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"><Trash2 size={16}/></button></div>
                </article>;
            })}</div>}
        </section>

        {viewer && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-3 sm:p-6" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) closeViewer(); }}><section role="dialog" aria-modal="true" aria-label={viewer.source || viewer.filename} className="flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#d7e0d4] bg-white shadow-2xl dark:border-slate-700 dark:bg-[#172622]">
            <header className="flex items-center justify-between gap-3 border-b border-[#e1e7dc] px-4 py-3 dark:border-slate-700 sm:px-6"><div className="min-w-0"><h2 className="truncate font-semibold text-[#203b2f] dark:text-white">{viewer.source || viewer.filename}</h2><p className="truncate text-xs text-[#68796f] dark:text-slate-400">{viewer.filename}</p></div><div className="flex items-center gap-1">{viewer.kind !== 'pdf' && !editing && <button type="button" onClick={() => setEditing(true)} className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-[#285540] hover:bg-[#edf3e9] dark:text-emerald-200 dark:hover:bg-slate-800"><Edit3 size={15}/> Edit</button>}{editing && <button type="button" onClick={saveNote} disabled={saving || !draft.trim()} className="inline-flex items-center gap-2 rounded-lg bg-[#1f5b49] px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">{saving ? <Loader size={15} className="animate-spin"/> : <Check size={15}/>} Save</button>}<button type="button" onClick={() => removeItem(viewer)} aria-label="Delete material" title="Delete material" className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/40"><Trash2 size={17}/></button><button type="button" onClick={closeViewer} aria-label="Close viewer" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"><X size={18}/></button></div></header>
            <div className="min-h-[40vh] flex-1 overflow-auto bg-[#f7f8f5] p-3 dark:bg-[#101b18] sm:p-5">{modalLoading ? <div className="flex min-h-[40vh] items-center justify-center gap-2 text-sm text-slate-500"><Loader size={18} className="animate-spin"/> Opening material…</div> : modalError ? <div role="alert" className="m-auto flex max-w-xl items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"><AlertCircle size={18}/>{modalError}</div> : editing ? <textarea value={draft} onChange={event => setDraft(event.target.value)} maxLength={5_000_000} aria-label="Edit note text" className="min-h-[70vh] w-full resize-y rounded-xl border border-[#d7e0d4] bg-white p-5 text-sm leading-7 text-slate-800 outline-none focus:border-[#86a78c] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"/> : <pre className="mx-auto min-h-[60vh] max-w-4xl whitespace-pre-wrap rounded-xl bg-white p-5 font-sans text-sm leading-7 text-slate-800 dark:bg-slate-900 dark:text-slate-100">{noteContent}</pre>}</div>
        </section></div>}
    </div>;
}
