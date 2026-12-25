import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Check, ClipboardList, FileText, RefreshCw, Target, Trophy } from 'lucide-react';
import { getPlannerOverview } from '../services/api';

const panel = 'rounded-2xl border border-[#dce5d9] bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-[#1a2c24] sm:p-6';

function readPreferences(id) {
    try {
        return JSON.parse(localStorage.getItem(`vidyora.planner.${id}`) || '{}') || {};
    } catch {
        return {};
    }
}

export default function Planner() {
    const [overview, setOverview] = useState(null);
    const [preferences, setPreferences] = useState({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [storageWarning, setStorageWarning] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const { data } = await getPlannerOverview();
            setOverview(data);
            setPreferences(readPreferences(data.profile.id));
        } catch {
            setError('Your planner data could not be loaded. Please try again.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { load(); }, [load]);

    function updateWeek(week, changes) {
        const next = { ...preferences, [week]: { ...preferences[week], ...changes } };
        setPreferences(next);
        try {
            localStorage.setItem(`vidyora.planner.${overview.profile.id}`, JSON.stringify(next));
            setStorageWarning(false);
        } catch {
            setStorageWarning(true);
        }
    }

    const completed = overview?.weeks.filter(week => preferences[week.week]?.done).length || 0;
    const latest = overview?.recent_quizzes[0];

    return <div className="page-enter mx-auto max-w-6xl space-y-7 py-6 sm:py-9">
        <section className="relative overflow-hidden rounded-[1.8rem] border border-[#d8e3d4] bg-gradient-to-br from-[#f8faf5] via-[#f0f5ec] to-[#e5efe2] p-6 dark:border-slate-700 dark:from-[#1a2b23] dark:via-[#1b3027] dark:to-[#1d352a] sm:p-9">
            <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full bg-[#d4f26a]/25 blur-3xl"/>
            <div className="relative flex items-center justify-between gap-4">
                <div>
                    <p className="mb-2 text-xs font-bold uppercase tracking-[.18em] text-[#62816b] dark:text-emerald-300">Your study roadmap</p>
                    <h1 className="text-3xl font-semibold tracking-tight text-[#193c30] dark:text-white sm:text-4xl">Plan with purpose.</h1>
                    <p className="mt-3 max-w-2xl text-sm leading-6 text-[#586d60] dark:text-slate-300 sm:text-base">Build a four-week study routine around your subjects and saved materials.</p>
                </div>
                <CalendarDays className="hidden shrink-0 text-[#35674d] dark:text-emerald-200 sm:block" size={36}/>
            </div>
        </section>
        {loading && <p role="status" className={panel}>Loading your study plan…</p>}
        {error && <div role="alert" className={panel}>
            <p className="text-sm text-amber-700 dark:text-amber-300">{error}</p>
            <button onClick={load} className="mt-3 inline-flex items-center gap-2 rounded-xl bg-[#1f5b49] px-4 py-2 font-semibold text-white"><RefreshCw size={16}/> Retry</button>
        </div>}
        {overview && <>
            <div className="grid gap-4 sm:grid-cols-3">
                {[
                    { icon: Target, label: 'Weeks completed', value: `${completed} / ${overview.weeks.length}` },
                    { icon: FileText, label: 'Library materials', value: overview.document_count },
                    { icon: Trophy, label: 'Latest quiz', value: latest ? `${Math.round(latest.score / latest.total * 100)}%` : 'No quizzes yet' },
                ].map(({ icon: Icon, label, value }) => <div key={label} className={panel + ' flex items-center gap-4'}>
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#e8f0e5] text-[#35674d] dark:bg-emerald-950 dark:text-emerald-200"><Icon size={21}/></span>
                    <div><p className="text-sm text-[#65776c] dark:text-slate-400">{label}</p><p className="text-xl font-bold dark:text-white">{value}</p></div>
                </div>)}
            </div>
            <section className="space-y-4">
                <div><h2 className="flex items-center gap-2 text-xl font-semibold dark:text-white"><ClipboardList size={21}/> Four-week revision plan</h2>
                    <p className="mt-1 text-sm text-[#65776c] dark:text-slate-400">Edit each focus to fit your schedule. Check off a week when you finish it.</p></div>
                {storageWarning && <p role="alert" className="text-sm text-amber-700 dark:text-amber-300">Your browser could not save these changes locally.</p>}
                <div className="h-2 overflow-hidden rounded-full bg-[#dce5d9] dark:bg-slate-700" role="progressbar" aria-label="Plan completion" aria-valuenow={completed} aria-valuemin={0} aria-valuemax={overview.weeks.length}>
                    <div className="h-full rounded-full bg-[#32775c] transition-all" style={{ width: `${completed / overview.weeks.length * 100}%` }}/>
                </div>
                {overview.weeks.map(week => <article key={week.week} className={panel + ' flex flex-col gap-4 sm:flex-row sm:items-start'}>
                    <span className="w-fit shrink-0 rounded-full bg-[#e7f0e1] px-3 py-1 text-sm font-semibold text-[#285540] dark:bg-emerald-950 dark:text-emerald-200">Week {week.week}</span>
                    <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold uppercase tracking-widest text-[#62816b] dark:text-emerald-300">{week.phase}</p>
                        <label className="mt-2 block text-sm font-medium dark:text-slate-200">Focus
                            <input value={preferences[week.week]?.focus ?? week.focus} maxLength={120} onChange={event => updateWeek(week.week, { focus: event.target.value })} className="mt-1 block w-full rounded-lg border border-[#dce5d9] bg-[#f8faf5] px-3 py-2 text-base dark:border-slate-600 dark:bg-slate-800 dark:text-white"/>
                        </label>
                        <p className="mt-2 text-sm text-[#65776c] dark:text-slate-400">{week.details}</p>
                    </div>
                    <label className="flex shrink-0 items-center gap-2 text-sm font-medium dark:text-slate-200">
                        <input type="checkbox" checked={Boolean(preferences[week.week]?.done)} onChange={event => updateWeek(week.week, { done: event.target.checked })} className="h-4 w-4 accent-[#1f5b49]"/>
                        {preferences[week.week]?.done ? <><Check size={15}/> Completed</> : 'Mark complete'}
                    </label>
                </article>)}
            </section>
            <section className={panel}>
                <h2 className="text-lg font-semibold dark:text-white">Study resources</h2>
                <p className="mt-1 text-sm text-[#65776c] dark:text-slate-400">Open your library to review notes or take a practice quiz.</p>
                <div className="mt-4 flex flex-wrap gap-3">
                    <Link to="/library" className="rounded-xl bg-[#1f5b49] px-4 py-2 text-sm font-semibold text-white">Open library</Link>
                    <Link to="/quiz" className="rounded-xl border border-[#cbd8c9] px-4 py-2 text-sm font-semibold dark:border-slate-600">Practice quiz</Link>
                </div>
                <p className="mt-3 text-xs text-[#65776c] dark:text-slate-400">Plan edits and completion are saved in this browser.</p>
            </section>
        </>}
    </div>;
}
