import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, Leaf, Loader, LockKeyhole } from 'lucide-react';

const courseSuggestions = {
    UG: ['B.A.', 'B.Sc.', 'B.Com.', 'BBA', 'BCA', 'B.Tech.', 'B.E.', 'MBBS', 'BDS', 'B.Pharm.', 'B.Arch.', 'LLB', 'B.Ed.', 'BFA', 'B.Des.', 'BHM', 'BSW', 'B.Sc. Nursing', 'BVSc', 'BPT', 'BAMS', 'BHMS', 'B.Voc.', 'Integrated Law'],
    PG: ['M.A.', 'M.Sc.', 'M.Com.', 'MBA', 'MCA', 'M.Tech.', 'M.E.', 'MD', 'MS', 'MDS', 'M.Pharm.', 'M.Arch.', 'LLM', 'M.Ed.', 'MPH', 'MPA', 'M.Des.', 'MFA', 'M.Sc. Nursing', 'MPT', 'PhD'],
    exam: ['UPSC Civil Services', 'State PSC', 'JEE Main', 'JEE Advanced', 'NEET UG', 'NEET PG', 'CAT', 'GATE', 'CUET UG', 'CUET PG', 'CLAT', 'AILET', 'NDA', 'CDS', 'SSC CGL', 'SSC CHSL', 'IBPS PO', 'IBPS Clerk', 'SBI PO', 'RBI Grade B', 'UGC NET', 'CSIR NET', 'CA', 'CMA', 'CFA', 'NIFT', 'NID', 'NATA', 'GMAT', 'GRE', 'IELTS', 'TOEFL'],
};


function AuthShell({ children, eyebrow, title, intro, compact = false }) {
    const shellClass = compact
        ? 'flex min-h-[calc(100dvh-114px)] items-center justify-center bg-[#f7f6ef] px-4 py-3 text-[#173b32] dark:bg-[#101b18] dark:text-[#eaf3ed] sm:px-6'
        : 'min-h-[78vh] bg-[#f7f6ef] px-4 py-10 text-[#173b32] dark:bg-[#101b18] dark:text-[#eaf3ed] sm:px-6 sm:py-16';
    return <main className={shellClass}>
        <div className="mx-auto grid max-w-5xl overflow-hidden rounded-[2rem] border border-[#e0e6dc] bg-white shadow-[0_28px_80px_-45px_rgba(23,59,50,.35)] dark:border-slate-800 dark:bg-slate-900 md:grid-cols-[.9fr_1.1fr]">
            <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#dfeadd] p-10 dark:bg-[#19352c] md:flex"><div className="absolute -right-16 -top-12 h-64 w-64 rounded-full bg-[#d4f26a]/50 blur-3xl"/><div className="relative"><Link to="/" className="inline-flex items-center gap-2 font-bold"><span className="grid h-9 w-9 place-items-center rounded-2xl bg-[#1f5b49] text-white"><Leaf size={18}/></span>Vidyora</Link><div className="mt-24 max-w-sm"><p className="text-xs font-bold uppercase tracking-[.18em] text-[#718c47]">A little more clarity</p><h2 className="mt-3 text-4xl font-semibold leading-tight tracking-tight">Your learning, in one thoughtful place.</h2><p className="mt-4 leading-7 text-[#587166] dark:text-slate-300">Keep your notes close. Ask better questions. Make progress you can see.</p></div></div><div className="relative flex items-center gap-3 rounded-2xl border border-white/80 bg-white/60 p-4 text-sm font-medium dark:border-slate-700 dark:bg-slate-900/50"><BookOpen size={19} className="text-[#31614f]"/> Notes become a path forward.</div></aside>
            <section className="p-6 sm:p-10 md:p-12"><Link to="/" className="inline-flex items-center gap-2 font-bold md:hidden"><span className="grid h-8 w-8 place-items-center rounded-xl bg-[#1f5b49] text-white"><Leaf size={16}/></span>Vidyora</Link><p className="mt-8 text-xs font-bold uppercase tracking-[.18em] text-[#718c47] md:mt-1">{eyebrow}</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">{title}</h1><p className="mt-2 text-sm leading-6 text-[#68796f] dark:text-slate-400">{intro}</p>{children}</section>
        </div>
    </main>;
}

function getConfig() {
    const url = import.meta.env.VITE_SUPABASE_URL?.replace(/\/$/, '');
    const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
    return url && key ? { url, key } : null;
}

async function authRequest(path, body) {
    const config = getConfig();
    if (!config) throw new Error('Account sign-in is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to frontend/.env, then restart the app.');
    const response = await fetch(`${config.url}/auth/v1/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: config.key }, body: JSON.stringify(body) });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.msg || data.message || data.error_description || 'Could not complete sign-in. Please check the details and try again.');
    return data;
}

function saveSession(session) {
    if (session.access_token) {
        localStorage.setItem('vidyora.auth.session', JSON.stringify(session));
        window.dispatchEvent(new Event('vidyora-auth-updated'));
    }
}

export function LoginPage() {
    const navigate = useNavigate(); const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
    async function submit(event) { event.preventDefault(); setBusy(true); setError(''); try { const session = await authRequest('token?grant_type=password', { email: email.trim(), password }); saveSession(session); navigate('/app'); } catch (err) { setError(err.message); } finally { setBusy(false); } }
    return <AuthShell compact eyebrow="Welcome back" title="Sign in to Vidyora" intro="Pick up where you left off and keep your study momentum going."><form onSubmit={submit} className="mt-7 space-y-4"><label className="block text-sm font-semibold">Email<input required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} className="mt-1.5 w-full rounded-xl border border-[#dce4d9] bg-[#fbfcf8] px-4 py-3 outline-none focus:border-[#579174] focus:ring-2 focus:ring-[#579174]/20 dark:border-slate-700 dark:bg-slate-800" placeholder="you@example.com"/></label><label className="block text-sm font-semibold">Password<input required type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} className="mt-1.5 w-full rounded-xl border border-[#dce4d9] bg-[#fbfcf8] px-4 py-3 outline-none focus:border-[#579174] focus:ring-2 focus:ring-[#579174]/20 dark:border-slate-700 dark:bg-slate-800" placeholder="Your password"/></label>{error&&<p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800 dark:bg-rose-950/40 dark:text-rose-200">{error}</p>}<button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1f5b49] px-5 py-3.5 font-bold text-white hover:bg-[#174737] disabled:opacity-60">{busy?<Loader className="animate-spin" size={18}/>:<LockKeyhole size={17}/>} Sign in <ArrowRight size={16}/></button><p className="pt-2 text-center text-sm text-[#68796f] dark:text-slate-400">New to Vidyora? <Link className="font-bold text-[#1f5b49] hover:underline dark:text-emerald-300" to="/signup">Create an account</Link></p></form></AuthShell>;
}

export function SignupPage() {
    const navigate = useNavigate();
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [grade, setGrade] = useState('');
    const [academicDetail, setAcademicDetail] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');

    const needsAcademicDetail = ['UG', 'PG', 'Other (competitive exam preparation)'].includes(grade);
    const detailLabel = grade.startsWith('Other') ? 'Which exam are you preparing for?' : 'What course are you studying?';
    const suggestions = grade === 'UG' ? courseSuggestions.UG : grade === 'PG' ? courseSuggestions.PG : courseSuggestions.exam;

    async function submit(event) {
        event.preventDefault();
        const detail = academicDetail.trim();
        if (needsAcademicDetail && (!detail || detail.length < 2 || detail.length > 80 || !/[a-z]/i.test(detail) || /(.)\1{5,}/i.test(detail) || /\b(abcd|efgh|qwer|asdf|zxcv)\b/i.test(detail))) {
            setError('Enter a course or exam name between 2 and 80 characters.');
            return;
        }
        setBusy(true);
        setError('');
        setNotice('');
        try {
            const session = await authRequest('signup', {
                email: email.trim(),
                password,
                data: { full_name: name.trim(), grade, academic_detail: needsAcademicDetail ? detail : null },
            });
            if (session.access_token) {
                saveSession(session);
                navigate('/app');
            } else {
                setNotice('Check your email to confirm your account, then sign in.');
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    }

    return <AuthShell eyebrow="Your study space starts here" title="Create your account" intro="A few details help Vidyora shape a more relevant study experience.">
        <form onSubmit={submit} className="mt-6 space-y-3.5">
            <label className="block text-sm font-semibold">Student name<input required maxLength={80} autoComplete="name" value={name} onChange={event => setName(event.target.value)} className="mt-1.5 w-full rounded-xl border border-[#dce4d9] bg-[#fbfcf8] px-4 py-2.5 outline-none focus:border-[#579174] dark:border-slate-700 dark:bg-slate-800" placeholder="Your name"/></label>
            <label className="block text-sm font-semibold">Email<input required type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} className="mt-1.5 w-full rounded-xl border border-[#dce4d9] bg-[#fbfcf8] px-4 py-2.5 outline-none focus:border-[#579174] dark:border-slate-700 dark:bg-slate-800" placeholder="you@example.com"/></label>
            <label className="block text-sm font-semibold">Create password<input required type="password" minLength={8} autoComplete="new-password" value={password} onChange={event => setPassword(event.target.value)} className="mt-1.5 w-full rounded-xl border border-[#dce4d9] bg-[#fbfcf8] px-4 py-2.5 outline-none focus:border-[#579174] dark:border-slate-700 dark:bg-slate-800" placeholder="At least 8 characters"/></label>
            <label className="block text-sm font-semibold">Grade or study path<select required value={grade} onChange={event => { setGrade(event.target.value); setAcademicDetail(''); }} className="mt-1.5 w-full rounded-xl border border-[#dce4d9] bg-[#fbfcf8] px-4 py-2.5 outline-none focus:border-[#579174] dark:border-slate-700 dark:bg-slate-800">
                <option value="">Choose your grade or path</option>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(value => <option key={value}>Grade {value}</option>)}
                <option>UG</option>
                <option>PG</option>
                <option>Other (competitive exam preparation)</option>
            </select></label>
            {needsAcademicDetail && <label className="block text-sm font-semibold">{detailLabel}<input required minLength={2} maxLength={80} list="vidyora-academic-suggestions" value={academicDetail} onChange={event => setAcademicDetail(event.target.value)} className="mt-1.5 w-full rounded-xl border border-[#dce4d9] bg-[#fbfcf8] px-4 py-2.5 outline-none focus:border-[#579174] dark:border-slate-700 dark:bg-slate-800" placeholder="Choose a suggestion or type your own"/><datalist id="vidyora-academic-suggestions">{suggestions.map(item => <option key={item} value={item}/>)}</datalist></label>}
            {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800 dark:bg-rose-950/40 dark:text-rose-200">{error}</p>}
            {notice && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">{notice}</p>}
            <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1f5b49] px-5 py-3 font-bold text-white hover:bg-[#174737] disabled:opacity-60">{busy ? <Loader className="animate-spin" size={18}/> : null}Create account <ArrowRight size={16}/></button>
            <p className="text-center text-sm text-[#68796f] dark:text-slate-400">Already have an account? <Link className="font-bold text-[#1f5b49] hover:underline dark:text-emerald-300" to="/login">Sign in</Link></p>
        </form>
    </AuthShell>;
}
