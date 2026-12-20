import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Upload, Brain, BookOpen, Calendar, BarChart3, ArrowRight, Sparkles, Leaf, FileText, Library as LibraryIcon } from 'lucide-react';
import { DEMO_USER, getCachedDocuments, getDocuments } from '../services/api';

const actions = [
    { to: '/ingest', icon: Upload, eyebrow: 'BUILD YOUR LIBRARY', title: 'Add study material', description: 'Bring in notes or a PDF and make them ready to explore.', tint: 'bg-[#e9f1df] text-[#32614e]', mark: '01' },
    { to: '/study', icon: Brain, eyebrow: 'ASK & EXPLORE', title: 'Study with a tutor', description: 'Ask about a hard idea and get a clear explanation.', tint: 'bg-[#e5eee9] text-[#32614e]', mark: '02' },
    { to: '/quiz', icon: BookOpen, eyebrow: 'PRACTICE RECALL', title: 'Take a quick quiz', description: 'Turn a topic into a short practice round.', tint: 'bg-[#f2efd8] text-[#807039]', mark: '03' },
    { to: '/summaries', icon: FileText, eyebrow: 'MAKE IT CLEAR', title: 'Create a summary', description: 'Pull key ideas and revision prompts from a PDF.', tint: 'bg-[#f0e9df] text-[#8a6740]', mark: '04' },
    { to: '/planner', icon: Calendar, eyebrow: 'PLAN YOUR WEEK', title: 'Open your planner', description: 'See a manageable path through your revision.', tint: 'bg-[#e8ebdf] text-[#5e734d]', mark: '05' },
    { to: '/progress', icon: BarChart3, eyebrow: 'NOTICE YOUR GROWTH', title: 'Review progress', description: 'Look back at quiz scores and your learning rhythm.', tint: 'bg-[#e1eee9] text-[#356b58]', mark: '06' },
];

function ActionTile({ item }) {
    const Icon = item.icon;
    return <Link to={item.to} className="tile-lift group relative flex min-h-[220px] flex-col overflow-hidden rounded-[1.6rem] border border-[#e1e7dc] bg-[#fffefa] p-6 shadow-[0_14px_40px_-34px_rgba(23,59,50,.42)] dark:border-slate-800 dark:bg-[#172622]">
        <span className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-[#d4f26a]/20 blur-2xl transition group-hover:bg-[#d4f26a]/40"/>
        <div className="relative flex items-start justify-between"><span className={`grid h-12 w-12 place-items-center rounded-2xl ${item.tint}`}><Icon size={21}/></span><span className="font-mono text-xs font-bold tracking-widest text-[#a0ad9e]">{item.mark}</span></div>
        <div className="relative mt-auto pt-8"><p className="text-[10px] font-bold tracking-[.16em] text-[#7f906f]">{item.eyebrow}</p><h3 className="mt-2 text-xl font-semibold tracking-tight">{item.title}</h3><p className="mt-2 max-w-xs text-sm leading-6 text-[#68796f] dark:text-slate-400">{item.description}</p></div>
        <ArrowRight className="absolute bottom-6 right-6 text-[#729279] transition group-hover:translate-x-1 group-hover:text-[#1f5b49]" size={18}/>
    </Link>;
}

export default function Dashboard() {
    const [libraryItems, setLibraryItems] = useState(() => (getCachedDocuments() || []).slice(0, 4));
    useEffect(() => {
        let active = true;
        getDocuments(DEMO_USER).then(({ data }) => {
            if (active) setLibraryItems(Array.isArray(data.documents) ? data.documents.slice(0, 4) : []);
        }).catch(() => {});
        return () => { active = false; };
    }, []);

    return <div className="page-enter mx-auto max-w-7xl space-y-10 pb-12 pt-3 sm:space-y-12">
        <section className="relative overflow-hidden rounded-[2rem] bg-[#dfeadd] px-7 py-9 dark:bg-[#19352c] sm:px-10 sm:py-12 lg:px-14">
            <div className="absolute -right-10 -top-20 h-72 w-72 rounded-full bg-[#d4f26a]/45 blur-3xl"/><div className="absolute -bottom-24 right-1/4 h-52 w-52 rounded-full bg-white/30 blur-3xl"/>
            <div className="relative grid items-end gap-8 md:grid-cols-[1fr_auto]">
                <div><p className="inline-flex items-center gap-2 rounded-full border border-[#bfd0bc] bg-white/45 px-3 py-1.5 text-[10px] font-bold tracking-[.15em] text-[#42634f] dark:border-slate-600 dark:bg-slate-900/30 dark:text-emerald-200"><Sparkles size={13}/> YOUR STUDY SPACE</p><h1 className="mt-5 max-w-3xl text-4xl font-semibold leading-[1.06] tracking-[-.04em] sm:text-5xl lg:text-6xl">Small steps. <span className="text-[#527b63] dark:text-[#a8d8b4]">Stronger understanding.</span></h1><p className="mt-5 max-w-2xl text-base leading-7 text-[#587166] dark:text-slate-300">Bring your notes, find clarity in a tricky concept, and practice at your pace. Your next useful study session is one click away.</p></div>
                <Link to="/ingest" className="inline-flex h-fit items-center justify-center gap-2 rounded-full bg-[#d4f26a] px-5 py-3 font-bold text-[#183a30] shadow-sm transition hover:-translate-y-1 hover:shadow-lg"><Upload size={17}/> Add your notes</Link>
            </div>
            <div className="relative mt-9 flex flex-wrap gap-3">{[{icon:Leaf,text:'Made for your materials'},{icon:Brain,text:'Learn by asking'},{icon:BookOpen,text:'Practice what matters'}].map(({icon:Icon,text})=><span key={text} className="inline-flex items-center gap-2 rounded-full border border-white/60 bg-white/35 px-3.5 py-2 text-xs font-semibold text-[#527064] dark:border-slate-600 dark:bg-slate-900/30 dark:text-slate-200"><Icon size={14}/>{text}</span>)}</div>
        </section>
        <section><div className="mb-5 flex items-end justify-between gap-4"><div><p className="text-[10px] font-bold tracking-[.18em] text-[#7f906f]">YOUR TOOLKIT</p><h2 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">Where would you like to begin?</h2></div><span className="hidden text-sm text-[#829187] sm:block">Choose a next step →</span></div><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{actions.map(item=><ActionTile key={item.to} item={item}/>)}</div></section>
        <section className="flex flex-col items-start justify-between gap-5 rounded-[1.6rem] border border-[#e1e7dc] bg-white/65 p-6 dark:border-slate-800 dark:bg-slate-900/70 sm:flex-row sm:items-center sm:px-8"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#7f906f]">A gentle reminder</p><p className="mt-2 text-lg font-semibold">Consistency beats cramming.</p><p className="mt-1 text-sm text-[#68796f] dark:text-slate-400">Even a short review can help ideas stick.</p></div><Link to="/planner" className="inline-flex items-center gap-2 rounded-full border border-[#b9cbb8] px-4 py-2.5 text-sm font-bold text-[#285540] hover:bg-[#e9f1df] dark:text-emerald-200 dark:hover:bg-emerald-950/40">Make a study plan <ArrowRight size={16}/></Link></section>
        <section className="rounded-[1.6rem] border border-[#e1e7dc] bg-white/65 p-6 dark:border-slate-800 dark:bg-slate-900/70 sm:p-8">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#7f906f]">YOUR MATERIALS</p><h2 className="mt-1 text-2xl font-semibold tracking-tight">My Library</h2><p className="mt-1 text-sm text-[#68796f] dark:text-slate-400">Pick up with notes and PDFs you have saved.</p></div><Link to="/library" className="inline-flex items-center gap-2 rounded-full border border-[#b9cbb8] px-4 py-2.5 text-sm font-bold text-[#285540] hover:bg-[#e9f1df] dark:text-emerald-200 dark:hover:bg-emerald-950/40">Open library <ArrowRight size={16}/></Link></div>
            {libraryItems.length ? <div className="grid gap-3 sm:grid-cols-2">{libraryItems.map(item => <Link key={item.id} to="/library" className="flex min-w-0 items-center gap-3 rounded-xl border border-[#e1e7dc] bg-white/70 p-4 transition hover:border-[#9cb89f] hover:bg-[#f5f8f2] dark:border-slate-700 dark:bg-[#172622] dark:hover:bg-slate-800"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#e8f0e5] text-[#35674d] dark:bg-emerald-950 dark:text-emerald-200">{item.kind === 'pdf' ? <FileText size={19}/> : <LibraryIcon size={19}/>}</span><span className="min-w-0 flex-1"><span className="block truncate font-semibold text-[#203b2f] dark:text-white">{item.source || item.filename}</span><span className="mt-1 block text-xs text-[#68796f] dark:text-slate-400">{item.kind === 'pdf' ? 'PDF' : 'Pasted notes'} · Open in library</span></span><ArrowRight size={16} className="shrink-0 text-[#729279]"/></Link>)}</div> : <div className="rounded-xl border border-dashed border-[#cbd9c8] p-6 text-center dark:border-slate-700"><p className="text-sm text-[#68796f] dark:text-slate-400">Your saved PDFs and notes will show up here.</p><Link to="/ingest" className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-[#285540] hover:underline dark:text-emerald-300"><Upload size={15}/> Add material</Link></div>}
        </section>
    </div>;
}
