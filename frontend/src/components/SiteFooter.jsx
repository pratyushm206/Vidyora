import React from 'react';
import { ArrowUpRight, Github, Linkedin, Mail } from 'lucide-react';

const projects = [
    { name: 'PrepSense', description: 'AI powered interview practice and placement readiness.', live: 'https://prepsense-mhnn.onrender.com/', repo: 'https://github.com/pratyushm206/PrepSense' },
    { name: 'NutriTrack', description: 'A personal nutrition and fitness tracking app.', live: 'https://nutri-track-sage.vercel.app/', repo: 'https://github.com/pratyushm206/NutriTrack' },
    { name: 'AI Resume Analyzer', description: 'Resume to role matching with practical feedback.', live: 'https://ai-resume-analyzer-wgqu.onrender.com/', repo: 'https://github.com/pratyushm206/AI-Resume-Analyzer' },
];

export default function SiteFooter({ full = true }) {
    if (!full) {
        return <footer className="mt-auto border-t border-stone-200 bg-[#f4f2e9] pb-[env(safe-area-inset-bottom)] text-stone-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-500">
            <div className="mx-auto flex max-w-7xl flex-col gap-2 px-6 py-4 text-xs sm:flex-row sm:items-center sm:justify-between md:px-10">
                <span>© {new Date().getFullYear()} Vidyora</span>
                <span>Designed and built by Pratyush Mishra</span>
            </div>
        </footer>;
    }

    return <footer className="mt-auto border-t border-stone-200 bg-[#f4f2e9] text-stone-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300">
        <div className="mx-auto grid max-w-7xl gap-10 px-6 py-14 md:grid-cols-[1.15fr_1.5fr_1fr] md:px-10">
            <div>
                <a href="/" className="inline-flex items-center gap-2 text-lg font-bold tracking-tight text-stone-900 dark:text-white"><span className="grid h-8 w-8 place-items-center rounded-xl bg-emerald-800 text-sm text-white">V</span> Vidyora</a>
                <p className="mt-4 max-w-xs text-sm leading-6 text-stone-600 dark:text-slate-400">A calmer way to turn your own notes into understanding, practice, and steady progress.</p>
                <a href="https://github.com/pratyushm206/Vidyora" target="_blank" rel="noreferrer" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-emerald-800 hover:underline dark:text-emerald-300">View Vidyora source <ArrowUpRight size={15}/></a>
            </div>
            <div>
                <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-800 dark:text-emerald-300">More projects</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-3 md:grid-cols-1 lg:grid-cols-3">
                    {projects.map(project => <article key={project.name} className="rounded-2xl border border-stone-200 bg-white/70 p-4 dark:border-slate-800 dark:bg-slate-900">
                        <h3 className="font-bold text-stone-900 dark:text-white">{project.name}</h3>
                        <p className="mt-2 min-h-12 text-xs leading-5 text-stone-600 dark:text-slate-400">{project.description}</p>
                        <div className="mt-3 flex gap-4 text-xs font-semibold">
                            <a href={project.live} target="_blank" rel="noreferrer" className="text-emerald-800 hover:underline dark:text-emerald-300">Live site ↗</a>
                            <a href={project.repo} target="_blank" rel="noreferrer" className="text-stone-600 hover:underline dark:text-slate-300">Source ↗</a>
                        </div>
                    </article>)}
                </div>
            </div>
            <div>
                <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-800 dark:text-emerald-300">Connect</h2>
                <div className="mt-4 space-y-3 text-sm">
                    <a className="flex items-center gap-2 hover:text-emerald-800 dark:hover:text-emerald-300" href="mailto:pratyushm206@gmail.com"><Mail size={16}/> pratyushm206@gmail.com</a>
                    <a className="flex items-center gap-2 hover:text-emerald-800 dark:hover:text-emerald-300" href="https://www.linkedin.com/in/pratyushm206" target="_blank" rel="noreferrer"><Linkedin size={16}/> LinkedIn</a>
                    <a className="flex items-center gap-2 hover:text-emerald-800 dark:hover:text-emerald-300" href="https://x.com/Pratyus35569136" target="_blank" rel="noreferrer">𝕏 X / Twitter</a>
                    <a className="flex items-center gap-2 hover:text-emerald-800 dark:hover:text-emerald-300" href="https://github.com/pratyushm206" target="_blank" rel="noreferrer"><Github size={16}/> GitHub profile</a>
                </div>
            </div>
        </div>
        <div className="border-t border-stone-200 dark:border-slate-800"><div className="mx-auto flex max-w-7xl flex-col gap-2 px-6 py-4 text-xs text-stone-500 dark:text-slate-500 sm:flex-row sm:items-center sm:justify-between md:px-10"><span>© {new Date().getFullYear()} Vidyora</span><span>Designed and built by Pratyush Mishra</span></div></div>
    </footer>;
}
