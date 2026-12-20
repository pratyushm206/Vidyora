import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowRight, BookOpen, Brain, Check, FileText, Leaf, Sparkles, Upload, BarChart3 } from 'lucide-react';

const features = [
    { icon: Upload, title: 'Bring your own notes', text: 'Add class notes as text or a text based PDF. Your library becomes the starting point for study.' },
    { icon: Brain, title: 'Ask until it clicks', text: 'Explore a difficult idea, ask for an example, and connect explanations to your materials.' },
    { icon: BookOpen, title: 'Practice with purpose', text: 'Make short quizzes from a topic, then review your score and keep building momentum.' },
    { icon: BarChart3, title: 'See your progress', text: 'Keep quiz history and learning signals together so you know what to revisit next.' },
];

export default function LandingPage() {
    return <div className="min-h-screen bg-[#f7f6ef] text-[#173b32] dark:bg-[#101b18] dark:text-[#eaf3ed]">
        <header className="border-b border-[#dfe5d8] dark:border-slate-800">
                <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-6 md:px-10">
                <a href="#top" className="flex items-center gap-2.5 font-bold tracking-tight"><span className="grid h-9 w-9 place-items-center rounded-2xl bg-[#1f5b49] text-lg text-white"><Leaf size={19}/></span><span className="text-xl">Vidyora</span></a>
                <nav className="hidden items-center gap-8 text-sm font-medium text-[#547066] md:flex dark:text-slate-300"><a href="#features" className="hover:text-emerald-800">What you can do</a><a href="#method" className="hover:text-emerald-800">How it works</a><a href="#projects" className="hover:text-emerald-800">More projects</a></nav>
                <div className="flex items-center gap-3"><Link to="/login" className="hidden text-sm font-semibold text-[#375a4c] hover:underline sm:inline dark:text-slate-200">Sign in</Link><Link to="/signup" className="rounded-full bg-[#1f5b49] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#174737]">Get started <ArrowRight size={15} className="ml-1 inline"/></Link></div>
            </div>
        </header>

        <main id="top">
            <section className="mx-auto max-w-7xl px-6 pb-16 pt-10 md:px-10 md:pb-24 md:pt-14">
                <div className="overflow-hidden rounded-[2rem] bg-[#dfeadd] dark:bg-[#19352c]">
                    <div className="grid min-h-[490px] items-center gap-10 px-7 py-10 sm:px-12 md:grid-cols-[1.05fr_.95fr] md:px-16 md:py-14">
                        <div>
                            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#bdd0bd] bg-[#f7f6ef]/70 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[#28614e] dark:border-emerald-900 dark:bg-slate-900/50 dark:text-emerald-200"><Sparkles size={14}/> Your notes, made useful</div>
                            <h1 className="max-w-2xl text-5xl font-semibold leading-[1.04] tracking-[-0.045em] sm:text-6xl lg:text-7xl">Learn from what you already have.</h1>
                            <p className="mt-6 max-w-xl text-base leading-7 text-[#4b685d] sm:text-lg dark:text-slate-300">Vidyora turns your study notes into a personal learning space: ask questions, make practice quizzes, and see what you’ve learned over time.</p>
                            <div className="mt-8 flex flex-wrap items-center gap-4"><Link to="/signup" className="rounded-full bg-[#d4f26a] px-6 py-3.5 font-bold text-[#183a30] shadow-sm transition hover:bg-[#c6e756]">Start studying <ArrowRight size={17} className="ml-2 inline"/></Link><a href="#method" className="inline-flex items-center gap-2 px-2 py-3 text-sm font-semibold text-[#375a4c] hover:underline dark:text-slate-200">See how it works <ArrowDown size={15}/></a></div>
                            <div className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-xs font-medium text-[#557166]"><span className="inline-flex items-center gap-1.5"><Check size={14}/> Text and PDF notes</span><span className="inline-flex items-center gap-1.5"><Check size={14}/> Practice and review</span><span className="inline-flex items-center gap-1.5"><Check size={14}/> Local-first study library</span></div>
                        </div>
                        <div className="relative mx-auto w-full max-w-[460px]">
                            <div className="absolute -right-8 -top-8 h-36 w-36 rounded-full bg-[#d4f26a]/70 blur-2xl"/><div className="absolute -bottom-8 -left-8 h-40 w-40 rounded-full bg-[#a9cdb9]/80 blur-2xl"/>
                            <div className="relative rotate-1 rounded-[1.7rem] border border-white/80 bg-[#fbfcf6] p-5 shadow-[0_30px_80px_-35px_rgba(26,63,50,.42)] sm:p-7 dark:border-slate-700 dark:bg-slate-900">
                                <div className="flex items-center justify-between border-b border-[#e7ebe2] pb-4 dark:border-slate-700"><div className="flex items-center gap-2 text-sm font-bold"><span className="grid h-8 w-8 place-items-center rounded-xl bg-[#e9f1df] text-[#31614f]"><FileText size={16}/></span> Biology · Cell energy</div><span className="rounded-full bg-[#eff5df] px-2.5 py-1 text-[10px] font-bold text-[#476847]">STUDY SET</span></div>
                                <div className="py-5"><p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#789084]">A question from your notes</p><p className="mt-2 text-xl font-semibold leading-snug">What role does chlorophyll play in photosynthesis?</p><div className="mt-4 rounded-2xl bg-[#edf3e9] p-4 text-sm leading-6 text-[#466356] dark:bg-slate-800 dark:text-slate-300">It captures light energy, which the plant uses to convert water and carbon dioxide into glucose.</div></div>
                                <div className="flex items-center justify-between rounded-2xl border border-[#e6eadf] px-4 py-3 dark:border-slate-700"><div className="flex items-center gap-2 text-xs font-semibold text-[#537064]"><span className="grid h-7 w-7 place-items-center rounded-full bg-[#d4f26a] text-[#294639]"><Check size={14}/></span> Your quiz streak is growing</div><span className="text-xs font-bold text-[#49715d]">04 days</span></div>
                            </div>
                            <div className="absolute -bottom-7 right-3 flex items-center gap-2 rounded-2xl border border-[#e4eadf] bg-white px-4 py-3 text-xs font-bold shadow-lg dark:border-slate-700 dark:bg-slate-800"><span className="grid h-8 w-8 place-items-center rounded-xl bg-[#f3edcf] text-[#91722f]"><BookOpen size={16}/></span> Ready for a quick review?</div>
                        </div>
                    </div>
                </div>
            </section>

            <section id="features" className="mx-auto max-w-7xl px-6 pb-20 md:px-10 md:pb-28">
                <div className="max-w-2xl"><p className="text-xs font-bold uppercase tracking-[.18em] text-[#718c47]">A study flow that stays yours</p><h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">From scattered notes to a steady study habit.</h2><p className="mt-4 leading-7 text-[#64766b] dark:text-slate-400">Keep the material you trust at the center, then build understanding one question and one review at a time.</p></div>
                <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{features.map(({icon: Icon,title,text},i)=><article key={title} className="rounded-[1.5rem] border border-[#e3e7dc] bg-white/75 p-6 dark:border-slate-800 dark:bg-slate-900"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#e8f0df] text-[#32614e] dark:bg-emerald-950 dark:text-emerald-200"><Icon size={21}/></span><p className="mt-5 text-xs font-bold tracking-widest text-[#91a183]">0{i+1}</p><h3 className="mt-2 text-lg font-bold">{title}</h3><p className="mt-2 text-sm leading-6 text-[#68796f] dark:text-slate-400">{text}</p></article>)}</div>
            </section>

            <section id="method" className="bg-[#e9eee4] py-16 dark:bg-[#14251f] md:py-20"><div className="mx-auto grid max-w-7xl gap-10 px-6 md:grid-cols-[.85fr_1.15fr] md:px-10"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#718c47]">How it works</p><h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">A simple loop. Better recall.</h2><p className="mt-4 max-w-md leading-7 text-[#64766b] dark:text-slate-400">Bring your material in, explore it in your own words, then use short quizzes and progress history to decide what comes next.</p><Link to="/app" className="mt-7 inline-flex items-center gap-2 font-bold text-[#1f5b49] hover:underline dark:text-emerald-300">Go to your study space <ArrowRight size={16}/></Link></div><div className="divide-y divide-[#ced8ca] dark:divide-slate-700">{[{t:'Add your material',d:'Paste notes or upload a text based PDF to create a personal study library.'},{t:'Ask and explore',d:'Chat about a concept, request a clearer explanation, or connect ideas in your notes.'},{t:'Practice and reflect',d:'Take a topic quiz and review your results in the learning progress page.'}].map((item,i)=><div key={item.t} className="flex gap-5 py-5 first:pt-0 last:pb-0"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[#b5c5ad] text-sm font-bold text-[#527248] dark:border-slate-600 dark:text-emerald-300">0{i+1}</span><div><h3 className="font-bold">{item.t}</h3><p className="mt-1 text-sm leading-6 text-[#68796f] dark:text-slate-400">{item.d}</p></div></div>)}</div></div></section>

            <section id="projects" className="mx-auto max-w-7xl px-6 py-16 md:px-10 md:py-20"><div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#718c47]">From the same maker</p><h2 className="mt-3 text-3xl font-semibold tracking-tight">More things I’ve been building.</h2></div><a href="https://github.com/pratyushm206" target="_blank" rel="noreferrer" className="text-sm font-semibold text-[#1f5b49] hover:underline dark:text-emerald-300">Explore GitHub <ArrowRight size={15} className="ml-1 inline"/></a></div><p className="mt-3 max-w-2xl text-sm leading-6 text-[#68796f] dark:text-slate-400">Vidyora is part of a growing set of practical tools for learning, wellbeing, and work.</p></section>
        </main>
    </div>;
}
