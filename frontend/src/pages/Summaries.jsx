import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Upload, Sparkles, BookOpen, Image as ImageIcon, Table2, Workflow, AlertCircle, Check, CheckCircle2, Loader, Library } from 'lucide-react';
import { DEMO_USER, getCachedDocuments, getDocuments, summarizeLibraryDocument, summarizePdf } from '../services/api';

const MAX_PDF_BYTES = 50 * 1024 * 1024;

const Panel = ({ children, className = '' }) => <section className={`rounded-3xl border border-[#d7e0d4] bg-white p-5 shadow-[0_22px_60px_-46px_rgba(24,56,43,.5)] dark:border-slate-700 dark:bg-[#1a2c24] sm:p-7 ${className}`}>{children}</section>;

function PagePreview({ image, page }) {
    const [failed, setFailed] = useState(false);
    if (failed) return <p role="alert" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">The page preview could not be displayed. Open the original PDF to review this page.</p>;
    return <figure className="mb-4 rounded-xl border border-slate-200 p-3 dark:border-slate-600">
        <img src={`data:image/jpeg;base64,${image}`} alt={`Original PDF page ${page}`} onError={() => setFailed(true)} className="mx-auto max-h-[42rem] max-w-full object-contain"/>
        <figcaption className="mt-2 text-center text-xs text-slate-500">Original page {page}</figcaption>
    </figure>;
}

function SummaryResult({ result }) {
    const [page, setPage] = useState(1);
    const currentPage = useMemo(() => result.pages.find(item => item.page === page), [page, result.pages]);
    const pageText = currentPage?.text || '';
    const pageCount = result.page_count;
    const visualPages = result.visuals.map(item => item.page);
    const downloadText = () => {
        const lines = [result.filename, '', result.summary.overview, '', 'Key points', ...result.summary.key_points.map(item => `• ${item}`), '', 'Key terms', ...result.summary.key_terms.map(item => `${item.term}: ${item.definition}`), '', 'Revision questions', ...result.summary.revision_questions.map(item => `• ${item}`)];
        const link = document.createElement('a');
        link.href = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/plain' }));
        link.download = `${result.filename.replace(/\.pdf$/i, '')}-study-summary.txt`;
        link.click();
        URL.revokeObjectURL(link.href);
    };

    return <div className="mt-8 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-600 dark:text-indigo-300">Study brief</p><h2 className="mt-1 text-2xl font-bold">{result.filename}</h2><p className="text-sm text-slate-500 dark:text-slate-400">{pageCount} page{pageCount === 1 ? '' : 's'} · {result.ai_used ? 'AI-assisted short outline' : 'Local extractive summary'}</p></div><button onClick={downloadText} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50 dark:border-slate-600 dark:hover:bg-slate-700">Download summary</button></div>
        <Panel className="bg-gradient-to-br from-indigo-50 to-white dark:from-indigo-950/40 dark:to-slate-800"><div className="flex items-center gap-2 text-indigo-700 dark:text-indigo-300"><Sparkles size={18}/><h3 className="font-bold">In a nutshell</h3></div><p className="mt-3 leading-7 text-slate-700 dark:text-slate-200">{result.summary.overview}</p><p className="mt-3 text-xs text-slate-500 dark:text-slate-400">{result.extraction_note}</p></Panel>
        {result.pages.some(item => item.warning) && <div role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">Some pages could not be read reliably. The summary covers only readable pages. Review the original pages below.</div>}
        <div className="grid gap-5 lg:grid-cols-[1.15fr_.85fr]"><Panel><h3 className="mb-4 flex items-center gap-2 text-lg font-bold"><BookOpen size={19} className="text-indigo-600"/> Key ideas</h3><ol className="space-y-3">{result.summary.key_points.map((point, index) => <li key={index} className="flex gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700 dark:bg-indigo-900 dark:text-indigo-200">{index + 1}</span><p className="leading-6">{point}</p></li>)}</ol></Panel><Panel><h3 className="mb-4 text-lg font-bold">Key terms</h3>{result.summary.key_terms.length ? <dl className="space-y-4">{result.summary.key_terms.map((term, index) => <div key={`${term.term}-${index}`}><dt className="font-semibold text-slate-900 dark:text-white">{term.term}</dt><dd className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-300">{term.definition}</dd></div>)}</dl> : <p className="text-sm text-slate-500">No clear glossary terms were detected in the extracted text.</p>}</Panel></div>
        {result.flow.length > 0 && <Panel><h3 className="mb-4 flex items-center gap-2 text-lg font-bold"><Workflow size={19} className="text-violet-600"/> Process and sequence cues</h3><p className="mb-4 text-sm text-slate-500 dark:text-slate-400">Source sentences that appear to describe a process, shown in reading order and linked to their page.</p><div className="flex flex-col items-stretch gap-2 md:flex-row md:items-center">{result.flow.map((item, index) => <React.Fragment key={`${item.page}-${index}`}><button onClick={() => setPage(item.page)} className="flex-1 rounded-xl border border-violet-200 bg-violet-50 p-3 text-left hover:border-violet-400 dark:border-violet-900 dark:bg-violet-950/40"><span className="text-xs font-bold uppercase tracking-wide text-violet-700 dark:text-violet-300">Step {index + 1} · p. {item.page}</span><span className="mt-1 block text-sm leading-5">{item.label}</span></button>{index < result.flow.length - 1 && <span className="self-center text-violet-400">→</span>}</React.Fragment>)}</div></Panel>}
        <Panel><h3 className="mb-4 flex items-center gap-2 text-lg font-bold"><Table2 size={19} className="text-emerald-600"/> Table-like data</h3>{result.tables.length ? <div className="space-y-4">{result.tables.map((row, index) => <div key={`${row.page}-${index}`}><p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">Extracted row · page {row.page}</p><div className="overflow-x-auto"><table className="min-w-full border-collapse text-sm"><tbody><tr>{row.cells.map((cell, cellIndex) => <td key={cellIndex} className={`border border-slate-200 px-3 py-2 dark:border-slate-600 ${cellIndex === 0 ? 'font-medium' : ''}`}>{cell}</td>)}</tr></tbody></table></div></div>)}</div> : <p className="text-sm text-slate-500 dark:text-slate-400">No aligned table rows were detected in the extracted PDF text. The original pages remain available below.</p>}</Panel>
        <Panel><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h3 className="flex items-center gap-2 text-lg font-bold"><ImageIcon size={19} className="text-amber-600"/> {result.source_type === 'notes' ? 'Source notes' : 'Original notes and visuals'}</h3><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{result.source_type === 'notes' ? 'Review the saved note text used to create this study brief.' : 'Review the original page for charts, labeled figures, and complex diagrams. PDF layout is preserved.'}</p></div><div className="flex items-center gap-2"><button onClick={() => setPage(Math.max(1, page - 1))} disabled={page <= 1} className="rounded-lg border px-3 py-1.5 text-sm disabled:opacity-40 dark:border-slate-600">Previous</button><span className="text-sm tabular-nums">Page {page} / {pageCount}</span><button onClick={() => setPage(Math.min(pageCount, page + 1))} disabled={page >= pageCount} className="rounded-lg border px-3 py-1.5 text-sm disabled:opacity-40 dark:border-slate-600">Next</button></div></div>
            {currentPage?.image_data && <PagePreview key={page} image={currentPage.image_data} page={page}/>}
            {currentPage?.method === 'ocr' && <p className="mb-3 text-sm text-slate-500 dark:text-slate-400">Text below was read from the page image using OCR. Check it against the original.</p>}
            {currentPage?.warning && <p role="alert" className="mb-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{currentPage.warning}</p>}
            {visualPages.includes(page) && <div className="mb-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-100">This page contains an embedded visual: {result.visuals.filter(item => item.page === page).map(item => item.label).join(', ')}. The source page preserves the visual.</div>}
            {result.visuals.filter(item => item.page === page && item.image_data).map((item, index) => <figure key={index} className="mb-4 rounded-xl border border-slate-200 p-3 dark:border-slate-600"><img className="mx-auto max-h-[32rem] max-w-full object-contain" src={`data:image/${item.image_data.startsWith('iVBOR') ? 'png' : 'jpeg'};base64,${item.image_data}`} alt={item.label}/><figcaption className="mt-2 text-center text-xs text-slate-500">{item.label} · extracted from source page {page}</figcaption></figure>)}
            {pageText ? <pre className="max-h-[34rem] overflow-auto whitespace-pre-wrap rounded-xl bg-slate-50 p-5 font-sans text-sm leading-6 text-slate-700 dark:bg-slate-900 dark:text-slate-200">{pageText}</pre> : <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center dark:border-slate-600"><ImageIcon className="mx-auto mb-2 text-slate-400"/><p className="font-medium">No selectable text on this page</p><p className="mt-1 text-sm text-slate-500">It may be a scanned page or vector-based diagram. Embedded images appear above when extractable. If OCR could not read the page, try a clearer copy of the PDF.</p></div>}</Panel>
        <Panel><h3 className="mb-3 text-lg font-bold">Check your understanding</h3><ol className="list-decimal space-y-2 pl-5">{result.summary.revision_questions.map((question, index) => <li key={index} className="leading-6">{question}</li>)}</ol></Panel>
    </div>;
}

export default function Summaries() {
    const cachedItems = getCachedDocuments() || [];
    const [file, setFile] = useState(null);
    const [libraryItems, setLibraryItems] = useState(cachedItems);
    const [libraryLoading, setLibraryLoading] = useState(() => getCachedDocuments() === null);
    const [sourceMode, setSourceMode] = useState('library');
    const [selectedDocumentIds, setSelectedDocumentIds] = useState([]);
    const [level, setLevel] = useState('intermediate');
    const [useAi, setUseAi] = useState(true);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [results, setResults] = useState([]);
    const selectedDocuments = libraryItems.filter(item => selectedDocumentIds.some(id => String(id) === String(item.id)));
    const canMakeSummary = sourceMode === 'library'
        ? selectedDocuments.length > 0 && selectedDocuments.every(item => item.summarizable || item.viewable)
        : Boolean(file);

    useEffect(() => {
        let mounted = true;
        getDocuments(DEMO_USER)
            .then(({ data }) => {
                if (!mounted) return;
                const items = Array.isArray(data.documents) ? data.documents : [];
                setLibraryItems(items);
                setSelectedDocumentIds(current => current.filter(id => items.some(item => String(item.id) === String(id) && (item.summarizable || item.viewable))));
            })
            .catch(() => {
                if (mounted) setError('Could not load your study library. You can still choose a PDF from your device.');
            })
            .finally(() => { if (mounted) setLibraryLoading(false); });
        return () => { mounted = false; };
    }, []);

    async function handleSubmit(event) {
        event.preventDefault();
        if (sourceMode === 'library' && !canMakeSummary) return;
        if (sourceMode === 'upload' && !file) return;
        setLoading(true);
        setError('');
        setResults([]);
        try {
            if (sourceMode === 'library') {
                const completed = [];
                for (const document of selectedDocuments) {
                    const response = await summarizeLibraryDocument(document.id, level, useAi);
                    completed.push(response.data);
                    setResults([...completed]);
                }
            } else {
                const response = await summarizePdf((() => {
                    const data = new FormData();
                    data.append('file', file);
                    data.append('level', level);
                    data.append('use_ai', String(useAi));
                    return data;
                })());
                setResults([response.data]);
            }
        } catch (err) {
            setError(err.response?.data?.detail || 'Could not summarize this study material. Please try again.');
        } finally {
            setLoading(false);
        }
    }

    const chooseMode = mode => { setSourceMode(mode); setError(''); setResults([]); };

    return <div className="page-enter mx-auto max-w-5xl space-y-7 pb-10">
        <section className="relative overflow-hidden rounded-[1.8rem] border border-[#d8e3d4] bg-gradient-to-br from-[#f8faf5] via-[#f0f5ec] to-[#e5efe2] px-6 py-7 dark:border-slate-700 dark:from-[#1a2b23] dark:via-[#1b3027] dark:to-[#1d352a] sm:px-9 sm:py-9">
            <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full bg-[#d4f26a]/25 blur-3xl dark:bg-emerald-400/10"/><div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-center"><div className="max-w-3xl"><p className="mb-2 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[.18em] text-[#62816b] dark:text-emerald-300"><span className="h-px w-6 bg-[#9bb599]"/> Learn from your notes</p><h1 className="text-3xl font-semibold tracking-tight text-[#193c30] dark:text-white md:text-4xl">Structured study summaries</h1><p className="mt-3 max-w-3xl text-sm leading-6 text-[#586d60] dark:text-slate-300 sm:text-base sm:leading-7">Create a brief from a PDF or notes already in your study library, or choose a new PDF.</p></div><div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl border border-white/80 bg-white/65 text-[#35674d] shadow-sm dark:border-white/10 dark:bg-white/5 dark:text-emerald-200"><Sparkles size={27}/></div></div>
            <div className="relative mt-6 flex flex-wrap gap-2"><span className="rounded-full border border-[#ceddca] bg-white/65 px-3 py-1.5 text-xs font-semibold text-[#45614e] dark:border-slate-600 dark:bg-black/10 dark:text-slate-200">Local PDF extraction</span><span className="rounded-full border border-[#ceddca] bg-white/65 px-3 py-1.5 text-xs font-semibold text-[#45614e] dark:border-slate-600 dark:bg-black/10 dark:text-slate-200">Optional Gemini outline</span><span className="rounded-full border border-[#ceddca] bg-white/65 px-3 py-1.5 text-xs font-semibold text-[#45614e] dark:border-slate-600 dark:bg-black/10 dark:text-slate-200">Up to 50 MB per PDF</span></div>
        </section>
        <Panel><div className="mb-5 flex items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#e8f0e5] text-[#35674d] dark:bg-emerald-950 dark:text-emerald-200"><Upload size={19}/></span><div><h2 className="text-lg font-semibold text-[#1d3c30] dark:text-white">Create a study brief</h2><p className="mt-1 text-sm text-[#64766b] dark:text-slate-400">Choose a library item or a new PDF, then set the reading level.</p></div></div>
            <form onSubmit={handleSubmit} className="grid gap-5 md:grid-cols-[1fr_auto] md:items-end">
                <div className="space-y-4">
                    <div className="flex flex-wrap gap-2" role="group" aria-label="Summary source">
                        <button type="button" onClick={() => chooseMode('library')} className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold ${sourceMode === 'library' ? 'border-[#579174] bg-[#e9f2e7] text-[#204f40] dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-200' : 'border-[#dce4d9] text-[#52645a] dark:border-slate-700 dark:text-slate-300'}`}><Library size={16}/> From my library</button>
                        <button type="button" onClick={() => chooseMode('upload')} className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold ${sourceMode === 'upload' ? 'border-[#579174] bg-[#e9f2e7] text-[#204f40] dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-200' : 'border-[#dce4d9] text-[#52645a] dark:border-slate-700 dark:text-slate-300'}`}><Upload size={16}/> Upload a new PDF</button>
                    </div>
                    {sourceMode === 'library' ? <div>
                        <p className="mb-2 text-sm font-semibold text-[#304b3c] dark:text-slate-200">Your saved PDFs and notes</p>
                        {libraryLoading ? <p className="rounded-xl border border-dashed border-[#cbd9c8] p-5 text-sm text-[#65776c] dark:border-slate-600 dark:text-slate-400">Loading your library…</p> : libraryItems.length ? <div className="max-h-56 space-y-2 overflow-y-auto rounded-xl border border-[#dce4d9] p-2 dark:border-slate-700">{libraryItems.map(item => {
                            const canSummarize = Boolean(item.summarizable || item.viewable);
                            const selected = selectedDocumentIds.some(id => String(id) === String(item.id));
                            return <button key={item.id} type="button" disabled={!canSummarize} aria-pressed={selected} onClick={() => { setSelectedDocumentIds(current => selected ? current.filter(id => String(id) !== String(item.id)) : [...current, item.id]); setResults([]); setError(''); }} className={`flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition disabled:cursor-not-allowed disabled:opacity-50 ${selected ? 'border-[#579174] bg-[#e9f2e7] text-[#204f40] ring-2 ring-[#579174]/25 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-200' : 'border-transparent hover:bg-[#f4f7f1] dark:text-slate-200 dark:hover:bg-slate-800'}`}><span className={`grid h-6 w-6 shrink-0 place-items-center rounded-md border ${selected ? 'border-[#32775c] bg-[#32775c] text-white' : 'border-[#aab9aa] bg-white/70 text-transparent dark:border-slate-500 dark:bg-slate-800'}`}><Check size={15}/></span><FileText size={16} className="shrink-0"/><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{item.source || item.filename}</span><span className="block truncate text-xs opacity-70">{item.filename} · {item.kind === 'pdf' ? 'PDF' : 'Notes'}</span></span><span className="shrink-0 text-xs font-semibold">{selected ? 'Selected' : canSummarize ? 'Select' : 'Unavailable'}</span></button>;
                        })}</div> : <p className="rounded-xl border border-dashed border-[#cbd9c8] p-5 text-sm text-[#65776c] dark:border-slate-600 dark:text-slate-400">Your library is empty. <Link to="/ingest" className="font-semibold text-[#1f5b49] underline dark:text-emerald-300">Add study material</Link> first.</p>}
                    </div> : <label className="block"><span className="mb-2 block text-sm font-semibold text-[#304b3c] dark:text-slate-200">New study PDF</span><span className="group flex min-h-[94px] cursor-pointer items-center gap-4 rounded-2xl border-2 border-dashed border-[#cbd9c8] bg-[#f8faf6] p-5 transition hover:border-[#8eae91] hover:bg-[#f1f6ed] dark:border-slate-600 dark:bg-[#14231d] dark:hover:border-emerald-700 dark:hover:bg-[#192b23]"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#e6efe2] text-[#35674d] transition group-hover:scale-105 dark:bg-emerald-950 dark:text-emerald-200"><Upload size={20}/></span><span className="min-w-0"><span className="block truncate font-semibold text-[#294538] dark:text-slate-100">{file?.name || 'Select a PDF from your device'}</span><span className="mt-1 block text-xs text-[#65776c] dark:text-slate-400">PDF only · Up to 50 MB</span></span><input type="file" accept="application/pdf,.pdf" className="sr-only" onChange={event => { const selected = event.target.files?.[0] || null; setResults([]); if (selected && selected.size > MAX_PDF_BYTES) { setFile(null); setError('PDFs must be 50 MB or smaller.'); event.target.value = ''; } else { setFile(selected); setError(''); } }}/></span></label>}
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-3"><label className="flex items-center gap-2 text-sm"><span className="font-medium text-[#304b3c] dark:text-slate-200">Level</span><select value={level} onChange={event => setLevel(event.target.value)} className="rounded-xl border border-[#cbd9c8] bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800"><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select></label><label className="flex items-center gap-2 text-sm text-[#40574a] dark:text-slate-300"><input type="checkbox" checked={useAi} onChange={event => setUseAi(event.target.checked)} className="h-4 w-4 accent-[#1f5b49]"/><span>Use Gemini for the short outline <span className="text-[#718076] dark:text-slate-400">(optional)</span></span></label></div>
                </div>
                <button type="submit" disabled={loading || !canMakeSummary} className={`flex h-12 items-center justify-center gap-2 rounded-xl px-6 font-semibold text-white transition disabled:cursor-not-allowed ${canMakeSummary && !loading ? 'bg-[#1f5b49] shadow-[0_0_0_3px_rgba(87,145,116,.14)] hover:-translate-y-0.5 hover:bg-[#174737] hover:shadow-lg' : 'bg-[#65736b] opacity-55'}`}>{loading ? <><Loader size={18} className="animate-spin"/> Preparing {sourceMode === 'library' ? `(${selectedDocuments.length})` : ''}…</> : <><FileText size={18}/> Make summary{sourceMode === 'library' && selectedDocuments.length > 1 ? ` (${selectedDocuments.length})` : ''}</>}</button>
            </form>
            {error && <div role="alert" className="mt-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200"><AlertCircle size={18}/>{error}</div>}
            {results.length > 0 && <div role="status" className="mt-4 flex items-center gap-2 text-sm font-medium text-emerald-800 dark:text-emerald-300"><CheckCircle2 size={17}/> {results.length === 1 ? 'Summary ready to review.' : `${results.length} summaries ready to review.`}</div>}
        </Panel>
        {results.map((result, index) => <SummaryResult key={`${result.filename}-${index}`} result={result}/>)}
    </div>;
}
