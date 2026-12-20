import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Upload, CheckCircle, AlertCircle, FileText, ClipboardPaste, Sparkles } from 'lucide-react';
import { DEMO_USER, getDocuments, getStorageUsage, ingestPdf, ingestText } from '../services/api';

const MAX_PDF_BYTES = 50 * 1024 * 1024;
const USER_STORAGE_BYTES = 100 * 1024 * 1024;

const formatMegabytes = bytes => `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

const FileUploader = () => {
    const [activeTab, setActiveTab] = useState('pdf');
    const [file, setFile] = useState(null);
    const [text, setText] = useState('');
    const [source, setSource] = useState('');
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState(null);
    const [storageUsage, setStorageUsage] = useState(null);
    const fileInputRef = useRef(null);

    const refreshStorageUsage = useCallback(async () => {
        try {
            const response = await getStorageUsage(DEMO_USER);
            setStorageUsage(response.data);
        } catch {
            // Upload remains usable if the informational meter is unavailable.
        }
    }, []);

    useEffect(() => { refreshStorageUsage(); }, [refreshStorageUsage]);

    const handleFileChange = event => {
        const selected = event.target.files?.[0];
        if (selected && selected.size > MAX_PDF_BYTES) {
            setFile(null);
            setStatus({ type: 'error', message: 'PDFs must be 50 MB or smaller.' });
            event.target.value = '';
            return;
        }
        if (selected) { setFile(selected); setStatus(null); }
    };

    const handleSubmit = async event => {
        event.preventDefault();
        setLoading(true);
        setStatus(null);
        try {
            if (activeTab === 'pdf' && file) {
                const formData = new FormData();
                formData.append('file', file);
                if (source.trim()) formData.append('source', source.trim());
                formData.append('user_id', DEMO_USER);
                await ingestPdf(formData);
                getDocuments(DEMO_USER).catch(() => {});
                setStatus({ type: 'success', message: `Added “${file.name}” to your study library.` });
                await refreshStorageUsage();
                setFile(null);
                if (fileInputRef.current) fileInputRef.current.value = '';
            } else if (activeTab === 'text' && text.trim()) {
                await ingestText(text.trim(), source.trim() || 'Manual Entry', DEMO_USER);
                getDocuments(DEMO_USER).catch(() => {});
                setStatus({ type: 'success', message: 'Your notes are ready in the study library.' });
                await refreshStorageUsage();
                setText('');
            }
        } catch (error) {
            const detail = error.response?.data?.detail;
            const message = typeof detail === 'string'
                ? detail
                : error.response?.status === 422
                    ? 'This PDF has no selectable text. It may be scanned; paste its text or use a text based PDF.'
                    : 'Could not reach the study service. Check that the backend is running, then try again.';
            setStatus({ type: 'error', message });
        } finally { setLoading(false); setSource(''); }
    };

    return <section className="mx-auto max-w-3xl overflow-hidden rounded-[1.8rem] border border-[#d7e1d4] bg-white shadow-[0_24px_70px_-45px_rgba(31,64,45,.45)] dark:border-slate-700 dark:bg-[#1a2c24]">
        <div className="border-b border-[#e5ebe2] bg-gradient-to-r from-[#f6f9f3] to-[#edf4e9] px-6 py-5 dark:border-slate-700 dark:from-[#1b3027] dark:to-[#1a2c24] sm:px-8"><div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#1f5b49] text-white shadow-sm"><Sparkles size={18}/></span><div><h2 className="font-semibold text-[#1d3c30] dark:text-white">Add to your study library</h2><p className="mt-0.5 text-xs text-[#64766b] dark:text-slate-400">Give your notes a source, then upload or paste them.</p></div></div></div>
        <div className="p-5 sm:p-8">
            <div className="mb-6 inline-flex rounded-xl border border-[#e0e8dd] bg-[#f4f7f1] p-1 dark:border-slate-700 dark:bg-[#14231d]" role="tablist" aria-label="Material input type">
                <button type="button" role="tab" aria-selected={activeTab === 'pdf'} onClick={() => { setActiveTab('pdf'); setStatus(null); }} className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${activeTab === 'pdf' ? 'bg-white text-[#285540] shadow-sm dark:bg-[#263c30] dark:text-emerald-200' : 'text-[#6a7b70] hover:text-[#285540] dark:text-slate-400 dark:hover:text-white'}`}><Upload size={15}/> Upload PDF</button>
                <button type="button" role="tab" aria-selected={activeTab === 'text'} onClick={() => { setActiveTab('text'); setStatus(null); }} className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${activeTab === 'text' ? 'bg-white text-[#285540] shadow-sm dark:bg-[#263c30] dark:text-emerald-200' : 'text-[#6a7b70] hover:text-[#285540] dark:text-slate-400 dark:hover:text-white'}`}><ClipboardPaste size={15}/> Paste text</button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-5">
                <label className="block"><span className="mb-2 block text-sm font-semibold text-[#304b3c] dark:text-slate-200">Source name <span className="font-normal text-[#78887e]">(optional)</span></span><input type="text" value={source} onChange={event => setSource(event.target.value)} className="w-full rounded-xl border border-[#cfdccd] bg-[#fbfcf9] px-4 py-3 text-sm text-[#203b2f] outline-none transition placeholder:text-[#87948b] focus:border-[#86a78c] focus:bg-white focus:ring-4 focus:ring-[#b7d0b6]/25 dark:border-slate-600 dark:bg-[#14231d] dark:text-white dark:focus:border-emerald-700" placeholder="e.g. Biology · Chapter 4"/></label>

                {activeTab === 'pdf' ? <div><input ref={fileInputRef} type="file" accept="application/pdf,.pdf" onChange={handleFileChange} className="sr-only" id="study-pdf-upload"/><label htmlFor="study-pdf-upload" className="group flex min-h-[176px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#c8d8c7] bg-[#f8faf6] px-5 py-7 text-center transition hover:border-[#7fa185] hover:bg-[#f0f6ec] dark:border-slate-600 dark:bg-[#14231d] dark:hover:border-emerald-700 dark:hover:bg-[#192b23]"><span className="mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-[#e5efe1] text-[#35674d] transition group-hover:-translate-y-0.5 group-hover:shadow-md dark:bg-emerald-950 dark:text-emerald-200">{file ? <FileText size={22}/> : <Upload size={22}/>}</span><span className="max-w-full truncate text-sm font-semibold text-[#294538] dark:text-slate-100">{file ? file.name : 'Choose a PDF to upload'}</span><span className="mt-1.5 text-xs text-[#68796f] dark:text-slate-400">{file ? `${(file.size / (1024 * 1024)).toFixed(2)} MB · Click to choose another file` : 'Click to browse · PDF files only · Up to 50 MB per file'}</span><span className="mt-4 rounded-full border border-[#d8e3d4] bg-white/80 px-3 py-1 text-[11px] font-medium text-[#617466] dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300">Your notes stay associated with your study library</span></label>{storageUsage && <div className="mt-3 rounded-xl border border-[#dce5d9] bg-[#f7faf5] p-3 dark:border-slate-700 dark:bg-slate-900/40"><div className="mb-2 flex justify-between gap-3 text-xs"><span className="font-semibold text-[#365545] dark:text-slate-200">Library storage</span><span className="tabular-nums text-[#68796f] dark:text-slate-400">{formatMegabytes(storageUsage.used_bytes)} / {formatMegabytes(storageUsage.limit_bytes || USER_STORAGE_BYTES)}</span></div><div className="h-2 overflow-hidden rounded-full bg-[#e0e8dd] dark:bg-slate-700"><div className="h-full rounded-full bg-[#579174] transition-all" style={{ width: `${Math.min(100, (storageUsage.used_bytes / (storageUsage.limit_bytes || USER_STORAGE_BYTES)) * 100)}%` }}/></div></div>}</div> : <label className="block"><span className="mb-2 block text-sm font-semibold text-[#304b3c] dark:text-slate-200">Study notes</span><textarea value={text} onChange={event => { setText(event.target.value); setStatus(null); }} className="min-h-44 w-full resize-y rounded-2xl border border-[#cfdccd] bg-[#fbfcf9] p-4 text-sm leading-6 text-[#203b2f] outline-none transition placeholder:text-[#87948b] focus:border-[#86a78c] focus:bg-white focus:ring-4 focus:ring-[#b7d0b6]/25 dark:border-slate-600 dark:bg-[#14231d] dark:text-white dark:focus:border-emerald-700" placeholder="Paste a lesson, notes, or textbook excerpt here…"/></label>}

                <div className="flex flex-col gap-3 border-t border-[#e7ece5] pt-5 dark:border-slate-700 sm:flex-row sm:items-center sm:justify-between"><p className="text-xs leading-5 text-[#718076] dark:text-slate-400">Vidyora will make your material available for study and review.</p><button type="submit" disabled={loading || (activeTab === 'pdf' ? !file : !text.trim())} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#1f5b49] px-6 text-sm font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#174737] hover:shadow-md disabled:cursor-not-allowed disabled:opacity-40">{loading ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"/> Adding material…</> : <><Upload size={16}/> Add material</>}</button></div>
                {status && <div role={status.type === 'error' ? 'alert' : 'status'} className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-sm leading-5 ${status.type === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-100' : 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-100'}`}>{status.type === 'success' ? <CheckCircle size={18} className="mt-0.5 shrink-0"/> : <AlertCircle size={18} className="mt-0.5 shrink-0"/>}{status.message}</div>}
            </form>
        </div>
    </section>;
};

export default FileUploader;
