import React from 'react';
import FileUploader from '../components/FileUploader';
import { BookOpen, Sparkles } from 'lucide-react';

const Ingest = () => {
    return (
        <div className="page-enter mx-auto max-w-5xl pb-8">
            <section className="relative mb-7 overflow-hidden rounded-[1.8rem] border border-[#d8e3d4] bg-gradient-to-br from-[#f8faf5] via-[#f0f5ec] to-[#e5efe2] px-6 py-7 dark:border-slate-700 dark:from-[#1a2b23] dark:via-[#1b3027] dark:to-[#1d352a] sm:mb-8 sm:px-9 sm:py-8">
                <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full bg-[#d4f26a]/25 blur-3xl dark:bg-emerald-400/10"/>
                <div className="relative flex items-center justify-between gap-6"><div><p className="mb-2 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[.18em] text-[#62816b] dark:text-emerald-300"><span className="h-px w-6 bg-[#9bb599]"/> Build your study library</p><h1 className="text-3xl font-semibold tracking-tight text-[#193c30] dark:text-white sm:text-4xl">Add study materials</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-[#586d60] dark:text-slate-300 sm:text-base">Bring your notes, course documents, or textbook excerpts into one calm place to learn from.</p></div><div className="relative hidden h-16 w-16 shrink-0 place-items-center rounded-2xl border border-white/80 bg-white/65 text-[#35674d] shadow-sm dark:border-white/10 dark:bg-white/5 dark:text-emerald-200 sm:grid"><BookOpen size={27}/><Sparkles size={13} className="absolute right-2 top-2"/></div></div>
            </section>
            <FileUploader />
        </div>
    );
};

export default Ingest;
