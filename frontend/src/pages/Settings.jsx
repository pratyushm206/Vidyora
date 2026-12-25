import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, CalendarDays, BarChart3, Moon, Plus, Sun, UserRound, X } from 'lucide-react';
import { getLearnerProfile, updateLearnerProfile } from '../services/api';

const panel = 'rounded-2xl border border-[#dce5d9] bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-[#1a2c24] sm:p-7';
const field = 'mt-2 w-full rounded-xl border border-[#cbd8c9] bg-[#f8faf5] px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-600 dark:border-slate-600 dark:bg-slate-800 dark:text-white';

export default function Settings({ darkMode, toggleTheme }) {
    const [profile, setProfile] = useState(null);
    const [subject, setSubject] = useState('');
    const [status, setStatus] = useState('');
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        let active = true;
        getLearnerProfile().then(({ data }) => {
            if (active) { setProfile(data); setError(''); }
        }).catch(() => { if (active) setError('Could not load your profile. Please retry.'); });
        return () => { active = false; };
    }, [attempt]);

    const change = (key, value) => {
        setProfile(current => ({ ...current, [key]: value }));
        setStatus('');
    };
    const addSubject = () => {
        const value = subject.trim();
        if (!value || profile.subjects.length >= 20) return;
        if (!profile.subjects.some(item => item.toLowerCase() === value.toLowerCase())) {
            change('subjects', [...profile.subjects, value]);
        }
        setSubject('');
    };
    const save = async event => {
        event.preventDefault();
        setSaving(true);
        setError('');
        setStatus('');
        const subjects = [...profile.subjects];
        if (subject.trim() && subjects.length < 20 && !subjects.some(item => item.toLowerCase() === subject.trim().toLowerCase())) subjects.push(subject.trim());
        try {
            const { data } = await updateLearnerProfile({
                name: profile.name, grade: profile.grade, academic_detail: profile.academic_detail, subjects,
            });
            setProfile(data);
            setSubject('');
            setStatus('Profile settings saved.');
            window.dispatchEvent(new CustomEvent('vidyora-profile-updated', { detail: data }));
        } catch {
            setError('Could not save your profile. Please try again.');
        } finally { setSaving(false); }
    };

    return <div className="mx-auto max-w-4xl space-y-6 pb-10">
        <section className="rounded-[1.8rem] border border-[#d8e3d4] bg-gradient-to-br from-[#f8faf5] to-[#e5efe2] p-6 dark:border-slate-700 dark:from-[#1a2b23] dark:to-[#1d352a] sm:p-9">
            <p className="text-xs font-bold uppercase tracking-[.18em] text-[#62816b] dark:text-emerald-300">Your workspace</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight dark:text-white">Profile settings</h1>
            <p className="mt-2 text-sm text-[#586d60] dark:text-slate-300">Manage your learner details, subjects, and study preferences.</p>
        </section>
        {error && <div role="alert" className={panel}>
            <p className="text-sm text-amber-700 dark:text-amber-300">{error}</p>
            {!profile && <button className="mt-2 font-semibold underline" onClick={() => { setError(''); setAttempt(n => n + 1); }}>Retry</button>}
        </div>}
        {!profile && !error && <p role="status" className={panel}>Loading profile…</p>}
        {profile && <form onSubmit={save} className={panel + ' space-y-5'}>
            <h2 className="flex items-center gap-2 text-xl font-semibold dark:text-white"><UserRound size={21}/> Learner profile</h2>
            <label className="block text-sm font-semibold dark:text-slate-200">Display name
                <input required maxLength={100} value={profile.name || ''} onChange={event => change('name', event.target.value)} className={field}/>
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-semibold dark:text-slate-200">Grade or study path
                    <input maxLength={80} value={profile.grade || ''} onChange={event => change('grade', event.target.value)} className={field} placeholder="e.g. UG"/>
                </label>
                <label className="block text-sm font-semibold dark:text-slate-200">Course or academic detail
                    <input maxLength={120} value={profile.academic_detail || ''} onChange={event => change('academic_detail', event.target.value)} className={field} placeholder="e.g. B.Tech."/>
                </label>
            </div>
            <div>
                <label htmlFor="subject" className="text-sm font-semibold dark:text-slate-200">Study subjects</label>
                <div className="mt-1 flex gap-2">
                    <input id="subject" maxLength={100} value={subject} onChange={event => setSubject(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); addSubject(); } }} className={field + ' mt-0'} placeholder="Add a subject"/>
                    <button type="button" disabled={!subject.trim() || profile.subjects.length >= 20} onClick={addSubject} className="inline-flex items-center gap-1 rounded-xl border border-[#cbd8c9] px-3 text-sm font-semibold disabled:opacity-50 dark:border-slate-600 dark:text-white"><Plus size={16}/> Add</button>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">{profile.subjects.map((item, index) => <span key={item + index} className="inline-flex items-center gap-2 rounded-full bg-[#e7f0e1] px-3 py-1.5 text-sm text-[#285540] dark:bg-emerald-950 dark:text-emerald-200">
                    {item}<button type="button" aria-label={'Remove ' + item} onClick={() => change('subjects', profile.subjects.filter((_, i) => i !== index))}><X size={14}/></button>
                </span>)}</div>
            </div>
            <button disabled={saving || !profile.name?.trim()} className="rounded-xl bg-[#1f5b49] px-5 py-2.5 font-semibold text-white disabled:opacity-50">{saving ? 'Saving…' : 'Save profile'}</button>
            {status && <p role="status" className="text-sm text-emerald-700 dark:text-emerald-300">{status}</p>}
        </form>}
        <section className={panel}>
            <h2 className="text-xl font-semibold dark:text-white">Study records</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {[{ to: '/library', icon: BookOpen, label: 'Study library' }, { to: '/planner', icon: CalendarDays, label: 'Study planner' }, { to: '/progress', icon: BarChart3, label: 'Progress' }].map(({ to, icon: Icon, label }) =>
                    <Link key={to} to={to} className="flex items-center gap-2 rounded-xl border border-[#dce5d9] p-3 text-sm font-semibold hover:bg-[#f0f5ec] dark:border-slate-600 dark:text-white dark:hover:bg-slate-800"><Icon size={17}/> {label}</Link>)}
            </div>
        </section>
        <section className={panel + ' flex items-center justify-between gap-4'}>
            <div><h2 className="text-lg font-semibold dark:text-white">Appearance</h2><p className="text-sm text-[#65776c] dark:text-slate-400">Current theme {darkMode ? 'Dark' : 'Light'}</p></div>
            <button onClick={toggleTheme} className="inline-flex items-center gap-2 rounded-xl border border-[#cbd8c9] px-4 py-2 text-sm font-semibold dark:border-slate-600 dark:text-white">{darkMode ? <Sun size={16}/> : <Moon size={16}/>} {darkMode ? 'Light mode' : 'Dark mode'}</button>
        </section>
    </div>;
}
