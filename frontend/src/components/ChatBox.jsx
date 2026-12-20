import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUp, BookOpen, Bot, Check, AlertCircle, Loader, Sparkles, User, Plus, PanelLeft, X, MessageSquare, GraduationCap } from 'lucide-react';
import { askQuestion, DEMO_USER, getStudyConversations, saveStudyConversation } from '../services/api';
import clsx from 'clsx';

const suggestions = ['Explain a concept from my notes', 'Help me revise a topic', 'Give me an example'];
const createId = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
const getSessionUser = () => {
    try { return JSON.parse(localStorage.getItem('vidyora.auth.session') || 'null')?.user || null; }
    catch { return null; }
};
export default function ChatBox() {
    const [sessionUser] = useState(getSessionUser);
    const [conversations, setConversations] = useState([]);
    const [activeId, setActiveId] = useState(null);
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const messagesEndRef = useRef(null);
    const activeConversation = useMemo(() => conversations.find(item => item.id === activeId), [conversations, activeId]);

    useEffect(() => {
        let active = true;
        getStudyConversations().then(({ data }) => {
            if (!active) return;
            const loaded = Array.isArray(data.conversations) ? data.conversations : [];
            setConversations(loaded);
            if (loaded.length) {
                setActiveId(loaded[0].id);
                setMessages(loaded[0].messages || []);
            }
        }).catch(() => {});
        return () => { active = false; };
    }, []);
    useEffect(() => {
        if (!activeId || !messages.length) return;
        setConversations(previous => {
            const current = previous.find(item => item.id === activeId);
            const firstPrompt = messages.find(item => item.role === 'user')?.content || 'New study chat';
            const next = { id: activeId, title: firstPrompt.slice(0, 48), updatedAt: Date.now(), messages };
            return [next, ...previous.filter(item => item.id !== activeId)].slice(0, 30);
        });
    }, [messages, activeId]);
    useEffect(() => {
        const conversation = conversations.find(item => item.id === activeId);
        if (!conversation?.messages?.length) return undefined;
        const timer = setTimeout(() => { saveStudyConversation(conversation).catch(() => {}); }, 250);
        return () => clearTimeout(timer);
    }, [conversations, activeId]);
    useEffect(() => { messagesEndRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'end' }); }, [messages, loading]);

    const startNewChat = () => {
        setActiveId(null);
        setMessages([]);
        setInput('');
        setSidebarOpen(false);
    };
    const openConversation = (conversation) => {
        setActiveId(conversation.id);
        setMessages(conversation.messages);
        setInput('');
        setSidebarOpen(false);
    };

    const sendQuestion = async (rawQuestion, { appendUser = true, removeMessageId } = {}) => {
        const question = rawQuestion.trim();
        if (!question || loading) return;
        let conversationId = activeId;
        if (appendUser && !conversationId) {
            conversationId = createId();
            setActiveId(conversationId);
        }
        if (appendUser) setMessages(previous => [...previous, { id: createId(), role: 'user', content: question }]);
        if (removeMessageId) setMessages(previous => previous.filter(message => message.id !== removeMessageId));
        setInput('');
        setLoading(true);
        try {
            const history = messages
                .filter(message => !message.error && ['user', 'assistant'].includes(message.role))
                .map(({ role, content }) => ({ role, content }))
                .slice(-10);
            if (!appendUser && history.at(-1)?.role === 'user' && history.at(-1)?.content === question) {
                history.pop();
            }
            const { data } = await askQuestion(question, DEMO_USER, 4, 'intermediate', history);
            const failed = Boolean(data.error_code);
            const sourceList = Array.isArray(data.sources) ? data.sources : [];
            const sources = failed ? [] : [...new Map(sourceList.filter(source => source && typeof source.source === 'string').map(source => [source.source, source])).values()];
            setMessages(previous => [...previous, { id: createId(), role: 'assistant', content: data.answer, sources, error: failed, retryQuestion: failed ? question : undefined }]);
        } catch (error) {
            const timedOut = error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT' || error.response?.status === 504;
            const content = timedOut ? 'That took longer than expected. Your question is still here; try again, or make it a little shorter.' : 'I couldn’t connect to your study tutor just now. Your question is still here; please try again in a moment.';
            setMessages(previous => [...previous, { id: createId(), role: 'assistant', content, error: true, retryQuestion: question }]);
        } finally { setLoading(false); }
    };

    const handleSubmit = event => { event.preventDefault(); sendQuestion(input); };
    const recentChats = <>
        <div className="mb-3 flex items-center justify-between px-3"><p className="text-xs font-bold uppercase tracking-[.16em] text-[#728278] dark:text-slate-400">Recent chats</p><span className="text-[10px] text-[#87948b]">{conversations.length}</span></div>
        <div className="space-y-1 overflow-y-auto px-2">
            {conversations.length === 0 ? <p className="rounded-xl px-3 py-3 text-xs leading-5 text-[#748279] dark:text-slate-400">Your conversations will appear here.</p> : conversations.map(conversation => <button key={conversation.id} type="button" onClick={() => openConversation(conversation)} className={clsx('flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm transition hover:bg-[#edf2e9] dark:hover:bg-slate-800', conversation.id === activeId ? 'bg-[#e8efe5] font-semibold text-[#204d3d] dark:bg-emerald-950/60 dark:text-emerald-100' : 'text-[#52645a] dark:text-slate-300')}><MessageSquare size={15} className="shrink-0 opacity-70"/><span className="truncate">{conversation.title}</span></button>)}
        </div>
    </>;

    return <section className="study-chat-canvas relative flex h-full min-h-0 overflow-hidden text-[#173b32] dark:text-slate-100">
        <aside className="hidden w-[272px] shrink-0 flex-col border-r border-[#dce4da] bg-[#f5f7f2] dark:border-slate-800 dark:bg-[#131f1b] md:flex">
            <div className="flex h-[72px] items-center justify-between border-b border-[#e1e7df] px-5 dark:border-slate-800"><div className="flex items-center gap-2.5"><span className="grid h-9 w-9 place-items-center rounded-xl bg-[#1f5b49] text-white"><GraduationCap size={19}/></span><div><p className="font-bold tracking-tight">Study space</p><p className="text-[11px] text-[#738178] dark:text-slate-400">Your learning conversations</p></div></div></div>
            <button type="button" onClick={startNewChat} className="mx-3 my-4 flex items-center gap-2.5 rounded-xl border border-[#cbd8c9] bg-white px-3.5 py-3 text-sm font-semibold text-[#254c3c] shadow-sm transition hover:-translate-y-0.5 hover:border-[#99b39a] hover:shadow-md dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"><Plus size={17}/> New chat</button>
            <div className="min-h-0 flex-1 py-2">{recentChats}</div>
            <div className="border-t border-[#e1e7df] p-4 dark:border-slate-800"><div className="flex items-center gap-3 rounded-xl bg-white/70 p-3 dark:bg-slate-900/60"><span className="grid h-9 w-9 place-items-center rounded-full bg-[#dcebdd] font-bold text-[#285540] dark:bg-emerald-950 dark:text-emerald-200">{(sessionUser?.user_metadata?.full_name || sessionUser?.email || 'S').slice(0, 1).toUpperCase()}</span><div className="min-w-0"><p className="truncate text-sm font-semibold">{sessionUser?.user_metadata?.full_name || sessionUser?.email?.split('@')[0] || 'Student'}</p><p className="truncate text-xs text-[#738178] dark:text-slate-400">{sessionUser?.email || 'Your study account'}</p></div></div></div>
        </aside>

        {sidebarOpen && <div className="absolute inset-0 z-30 flex md:hidden"><button aria-label="Close recent chats" onClick={() => setSidebarOpen(false)} className="absolute inset-0 bg-black/30"/><aside className="relative flex w-[min(85vw,300px)] flex-col border-r border-[#dce4da] bg-[#f5f7f2] p-3 shadow-2xl dark:border-slate-700 dark:bg-[#131f1b]"><div className="flex items-center justify-between p-2"><p className="font-bold">Recent chats</p><button onClick={() => setSidebarOpen(false)} aria-label="Close sidebar" className="rounded-lg p-2 hover:bg-black/5"><X size={18}/></button></div><button type="button" onClick={startNewChat} className="my-3 flex items-center gap-2 rounded-xl border border-[#cbd8c9] bg-white px-3 py-3 text-sm font-semibold dark:border-slate-700 dark:bg-slate-900"><Plus size={17}/> New chat</button><div className="min-h-0 flex-1">{recentChats}</div><div className="flex items-center gap-2 border-t border-[#e1e7df] p-3"><span className="grid h-8 w-8 place-items-center rounded-full bg-[#dcebdd] font-bold text-[#285540]">{(sessionUser?.user_metadata?.full_name || sessionUser?.email || 'S').slice(0, 1).toUpperCase()}</span><span className="truncate text-sm font-semibold">{sessionUser?.user_metadata?.full_name || sessionUser?.email?.split('@')[0] || 'Student'}</span></div></aside></div>}

        <div className="flex min-w-0 flex-1 flex-col">
                <header className="flex h-[72px] shrink-0 items-center justify-between border-b border-[#d9e2d7]/80 bg-white/55 px-4 backdrop-blur-md dark:border-slate-700/70 dark:bg-[#14211c]/50 sm:px-7">
                <div className="flex min-w-0 items-center gap-3"><button className="rounded-lg p-2 text-[#526b5d] hover:bg-[#eff3ed] dark:text-slate-300 dark:hover:bg-slate-800 md:hidden" onClick={() => setSidebarOpen(true)} aria-label="Show recent chats"><PanelLeft size={19}/></button><div className="min-w-0"><h1 className="truncate text-base font-bold tracking-tight sm:text-lg">{activeConversation?.title || 'Where should we begin?'}</h1><p className="hidden text-xs text-[#6c7c72] dark:text-slate-400 sm:block">Ask about your notes or start exploring a topic</p></div></div>
                <span className="hidden rounded-full border border-[#d5e0d3] bg-white/70 px-3 py-1.5 text-xs font-medium text-[#526b5d] dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-300 sm:inline-flex">Study companion</span>
            </header>

            <div className="relative flex min-h-0 flex-1 flex-col">
                <div className="min-h-0 flex-1 overflow-y-auto px-4 py-7 sm:px-8 lg:px-12">
                    {messages.length === 0 ? <div className="mx-auto flex h-full max-w-3xl flex-col items-center justify-center pb-6 text-center"><div className="soft-float mb-6 grid h-[68px] w-[68px] place-items-center rounded-[23px] bg-gradient-to-br from-[#dfeadd] to-[#d4f26a] text-[#1f5b49] shadow-lg shadow-emerald-900/10"><Sparkles size={29}/></div><p className="mb-2 text-xs font-bold uppercase tracking-[.2em] text-[#66856d]">Vidyora study companion</p><h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Where should we begin?</h2><p className="mt-3 max-w-lg text-sm leading-6 text-[#63756a] dark:text-slate-400">Ask a question about your study materials, or choose a prompt to get started.</p><div className="mt-8 flex max-w-2xl flex-wrap justify-center gap-2.5">{suggestions.map((suggestion, index) => <button key={suggestion} type="button" onClick={() => setInput(suggestion)} className="tile-lift rounded-2xl border border-[#d7e1d4] bg-white px-4 py-3 text-left text-sm font-medium text-[#365545] shadow-sm hover:bg-[#f5f8f2] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"><span className="mb-1 block text-[10px] font-bold uppercase tracking-widest text-[#879c83]">Suggested prompt 0{index + 1}</span>{suggestion}</button>)}</div></div> : <div className="mx-auto max-w-3xl space-y-7 pb-8">{messages.map(message => <div key={message.id} className={clsx('flex items-start gap-3 sm:gap-4', message.role === 'user' && 'flex-row-reverse')}><div className={clsx('grid h-9 w-9 shrink-0 place-items-center rounded-full', message.role === 'user' ? 'bg-[#e3ecdf] text-[#285540] dark:bg-emerald-950 dark:text-emerald-200' : message.error ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200' : 'bg-[#dcefe8] text-[#276751] dark:bg-teal-950 dark:text-teal-200')}>{message.role === 'user' ? <User size={17}/> : message.error ? <AlertCircle size={17}/> : <Bot size={18}/>}</div><div role={message.error ? 'alert' : undefined} className={clsx('max-w-[88%] rounded-2xl px-4 py-3.5 sm:max-w-[78%]', message.role === 'user' ? 'rounded-tr-md bg-[#e7eee3] text-[#1d382d] dark:bg-[#254437] dark:text-white' : message.error ? 'rounded-tl-md border border-amber-200 bg-amber-50 text-slate-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-slate-100' : 'rounded-tl-md border border-[#e1e7df] bg-white text-[#273e33] shadow-[0_8px_28px_-24px_rgba(25,54,42,.5)] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100')}>
                    {message.error && <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">A brief pause</p>}<p className="whitespace-pre-wrap text-sm leading-7">{message.content}</p>
                    {message.error && <button type="button" onClick={() => sendQuestion(message.retryQuestion, { appendUser: false, removeMessageId: message.id })} disabled={loading} className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-amber-800 shadow-sm transition hover:bg-amber-100 disabled:opacity-50 dark:bg-slate-900 dark:text-amber-200 dark:hover:bg-slate-800"><ArrowUp size={13}/> Try again</button>}
                    {message.sources?.length > 0 && <div className="mt-3 border-t border-slate-100 pt-3 dark:border-slate-700"><p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400"><BookOpen size={13}/> From your study materials</p><div className="flex flex-wrap gap-1.5">{message.sources.map(source => <span key={source.source} className="inline-flex max-w-full items-center gap-1 truncate rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600 dark:bg-slate-700 dark:text-slate-300"><Check size={11} className="shrink-0 text-emerald-600"/>{source.source}</span>)}</div></div>}
                </div></div>)}{loading && <div className="flex items-center gap-3"><div className="grid h-9 w-9 place-items-center rounded-full bg-[#dcefe8] text-[#276751]"><Bot size={18}/></div><div className="rounded-2xl border border-[#e1e7df] bg-white px-4 py-3.5 text-sm text-[#63756a] shadow-sm"><span className="flex items-center gap-2"><Loader size={15} className="animate-spin text-[#527b63]"/> Thinking through your notes…</span></div></div>}<div ref={messagesEndRef}/></div>}
                </div>
                <form onSubmit={handleSubmit} className="shrink-0 border-t border-[#d9e2d7]/80 bg-white/50 px-4 py-4 backdrop-blur-md dark:border-slate-700/70 dark:bg-[#14211c]/50 sm:px-8 sm:py-5 lg:px-12"><div className="mx-auto max-w-3xl"><div className="flex items-end gap-2 rounded-[1.4rem] border border-[#c5d4c5] bg-white/80 p-2 shadow-[0_12px_36px_-24px_rgba(25,54,42,.52)] transition focus-within:border-[#86a78c] focus-within:ring-4 focus-within:ring-emerald-900/5 dark:border-slate-600 dark:bg-[#182a22]/85"><textarea value={input} maxLength={2000} onChange={event => setInput(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); handleSubmit(event); } }} placeholder="Message your study companion…" aria-label="Ask your study question" rows={1} className="max-h-36 min-h-11 flex-1 resize-y bg-transparent px-3 py-3 text-sm leading-5 text-slate-800 outline-none placeholder:text-slate-500 dark:text-white" disabled={loading}/><span className="hidden self-center pr-1 text-[10px] tabular-nums text-slate-500 sm:block">{input.length}/2000</span><button type="submit" disabled={loading || !input.trim()} aria-label="Send message" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#1f5b49] text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#174737] disabled:cursor-not-allowed disabled:opacity-35"><ArrowUp size={19}/></button></div><p className="mt-2 text-center text-[11px] text-[#53665b] dark:text-slate-400">Answers can make mistakes. Check important details against your notes.</p></div></form>
            </div>
        </div>
    </section>;
}
