import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Sun, Moon, BookOpen, Upload, Brain, Calendar, BarChart, FileText, Menu, X, Leaf, UserRound, LogOut, Library } from 'lucide-react';
import clsx from 'clsx';
import { signOut } from '../services/api';

const links = [
    { to: '/app', icon: BookOpen, label: 'Home' }, { to: '/library', icon: Library, label: 'Library' }, { to: '/ingest', icon: Upload, label: 'Materials' },
    { to: '/study', icon: Brain, label: 'Study' }, { to: '/summaries', icon: FileText, label: 'Summaries' },
    { to: '/quiz', icon: BookOpen, label: 'Quiz' }, { to: '/planner', icon: Calendar, label: 'Planner' },
    { to: '/progress', icon: BarChart, label: 'Progress' },
];

function NavItem({ item, onClick }) {
    const active = useLocation().pathname === item.to;
    return <Link onClick={onClick} to={item.to} className={clsx('inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium transition', active ? 'bg-[#e7f0e1] text-[#1f5b49] dark:bg-emerald-950/60 dark:text-emerald-200' : 'text-[#62766b] hover:bg-[#f0f3eb] hover:text-[#1f5b49] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white')}><item.icon size={16}/><span>{item.label}</span></Link>;
}

export default function Header({ toggleTheme, darkMode }) {
    const navigate = useNavigate();
    const location = useLocation();
    const isAuthPage = ['/login', '/signup'].includes(location.pathname);
    const [menuOpen, setMenuOpen] = useState(false);
    const [profileOpen, setProfileOpen] = useState(false);
    const [session, setSession] = useState(() => {
        try { return JSON.parse(localStorage.getItem('vidyora.auth.session') || 'null'); } catch { return null; }
    });
    useEffect(() => {
        const syncSession = () => {
            try { setSession(JSON.parse(localStorage.getItem('vidyora.auth.session') || 'null')); }
            catch { setSession(null); }
        };
        window.addEventListener('storage', syncSession);
        window.addEventListener('vidyora-auth-updated', syncSession);
        return () => {
            window.removeEventListener('storage', syncSession);
            window.removeEventListener('vidyora-auth-updated', syncSession);
        };
    }, []);
    const email = session?.user?.email || '';
    const name = session?.user?.user_metadata?.full_name || email.split('@')[0] || 'Student';
    return <header className="sticky top-0 z-50 border-b border-[#e2e7dd]/90 bg-[#f7f6ef]/90 shadow-[0_5px_25px_-20px_rgba(23,59,50,.45)] backdrop-blur-xl dark:border-slate-800/90 dark:bg-[#101b18]/90">
        <div className="mx-auto flex min-h-[68px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
            <Link to={isAuthPage ? '/' : '/app'} className="flex shrink-0 items-center gap-2.5 font-bold tracking-tight text-[#173b32] dark:text-white"><span className="grid h-9 w-9 place-items-center rounded-2xl bg-[#1f5b49] text-white shadow-sm"><Leaf size={19}/></span><span className="text-lg">Vidyora</span></Link>
            {!isAuthPage && <nav className="hidden items-center gap-0.5 lg:flex">{links.map(item=><NavItem key={item.to} item={item}/>)}</nav>}
            {!isAuthPage && <div className="flex items-center gap-2">
                <div className="relative">
                    <button onClick={()=>setProfileOpen(value=>!value)} className="flex h-10 items-center gap-2 rounded-full border border-[#dfe6db] bg-white/70 px-1.5 pr-2.5 text-[#426454] shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-700 dark:bg-slate-900 dark:text-white" aria-label="Open student profile" aria-expanded={profileOpen}>
                        <span className="grid h-7 w-7 place-items-center rounded-full bg-[#dcebdd] text-[#285540] dark:bg-emerald-950 dark:text-emerald-200"><UserRound size={16}/></span><span className="hidden max-w-28 truncate text-sm font-semibold sm:inline">{name}</span>
                    </button>
                    {profileOpen && <div className="absolute right-0 top-full z-[60] mt-3 w-64 overflow-hidden rounded-2xl border border-[#d8e1d5] bg-white p-2 text-[#203b2f] shadow-[0_22px_65px_-25px_rgba(14,38,27,.35)] dark:border-slate-700 dark:bg-[#172622] dark:text-slate-100">
                        <div className="flex items-center gap-3 rounded-xl bg-[#f3f6f0] p-3 dark:bg-slate-800"><span className="grid h-10 w-10 place-items-center rounded-full bg-[#dcebdd] font-bold text-[#285540] dark:bg-emerald-950 dark:text-emerald-200">{name.slice(0, 1).toUpperCase()}</span><div className="min-w-0"><p className="text-sm font-semibold">{name}</p><p className="truncate text-xs text-[#63756a] dark:text-slate-400">{email || 'Not signed in'}</p></div></div>
                        <button onClick={()=>{toggleTheme();setProfileOpen(false);}} className="mt-2 flex w-full items-center justify-between rounded-xl px-3 py-3 text-sm font-medium hover:bg-[#f0f4ed] dark:hover:bg-slate-800"><span className="flex items-center gap-2.5">{darkMode?<Sun size={17}/>:<Moon size={17}/>} Appearance</span><span className="text-xs text-[#718076] dark:text-slate-400">{darkMode?'Light mode':'Dark mode'}</span></button>
                        {session?.access_token ? <button onClick={async()=>{await signOut();setProfileOpen(false);navigate('/login');}} className="mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-3 text-sm font-medium text-rose-700 hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-950/40"><LogOut size={16}/> Sign out</button> : <Link to="/login" onClick={()=>setProfileOpen(false)} className="mt-1 block rounded-xl px-3 py-3 text-sm font-semibold text-[#1f5b49] hover:bg-[#f0f4ed] dark:text-emerald-300 dark:hover:bg-slate-800">Sign in</Link>}
                    </div>}
                </div>
                <button onClick={()=>setMenuOpen(v=>!v)} className="grid h-10 w-10 place-items-center rounded-full border border-[#dfe6db] bg-white/70 text-[#426454] dark:border-slate-700 dark:bg-slate-900 dark:text-white lg:hidden" aria-label={menuOpen?'Close navigation':'Open navigation'} aria-expanded={menuOpen}>{menuOpen?<X size={18}/>:<Menu size={18}/>}</button>
            </div>}
        </div>
        {!isAuthPage && menuOpen&&<nav className="grid grid-cols-2 gap-1 border-t border-[#e2e7dd] px-4 py-3 dark:border-slate-800 sm:grid-cols-4 lg:hidden">{links.map(item=><NavItem key={item.to} item={item} onClick={()=>setMenuOpen(false)}/>)}</nav>}
    </header>;
}
