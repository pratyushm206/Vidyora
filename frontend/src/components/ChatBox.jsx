import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUp, BookOpen, Check, AlertCircle, Loader, Sparkles, User, Plus, PanelLeft, X, MessageSquare, Trash2 } from 'lucide-react';
import { askQuestion, DEMO_USER, getStudyConversations, saveStudyConversation, deleteStudyConversation, findStudyVisuals } from '../services/api';
import clsx from 'clsx';
import { BrandMark } from './BrandLogo';
import StudyVisual from './StudyVisual';
import StudyText from './StudyText';
import AIBrandMark from './AIBrandMark';

const suggestions = ['Explain a concept from my notes', 'Help me revise a topic', 'Give me an example'];
const createId = () => globalThis.crypto?.randomUUID?.() || 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, character => {
    const value = Math.floor(Math.random() * 16);
    return (character === 'x' ? value : (value & 3) | 8).toString(16);
});
const requestsVisual = question => /\b(diagrams?|images?|pictures?|figures?|charts?|graphs?|pyramids?|cycles?|illustrat\w*|visual\w*)\b/i.test(question);
export default function ChatBox() {
    const [conversations, setConversations] = useState([]);
    const conversationsRef = useRef([]);
    const [activeId, setActiveId] = useState(null);
    const [input, setInput] = useState('');
    const [pendingIds, setPendingIds] = useState(new Set());
    const pendingRef = useRef(new Set());
    const deletedRef = useRef(new Set());
    const saveQueues = useRef(new Map());
    const [saveErrors, setSaveErrors] = useState({});
    const [listError, setListError] = useState('');
    const [loadAttempt, setLoadAttempt] = useState(0);
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [visualRequests, setVisualRequests] = useState(new Set());
    const chatScrollRef = useRef(null);
    const activeConversation = useMemo(() => conversations.find(item => item.id === activeId), [conversations, activeId]);
    const messages = activeConversation?.messages || [];
    const loading = pendingIds.has(activeId);

    const replaceConversations = next => {
        conversationsRef.current = next;
        setConversations(next);
    };

    useEffect(() => {
        let mounted = true;
        getStudyConversations().then(({ data }) => {
            if (!mounted) return;
            const loaded = Array.isArray(data.conversations) ? data.conversations : [];
            const local = conversationsRef.current;
            const ids = new Set(local.map(item => item.id));
            replaceConversations([...local, ...loaded.filter(item => !ids.has(item.id) && !deletedRef.current.has(item.id))]);
            setListError('');
            // Opening Study always begins with an empty conversation.
        }).catch(() => {
            if (mounted) setListError('Chat history could not be loaded.');
        });
        return () => { mounted = false; };
    }, [loadAttempt]);

    const queueSave = conversation => {
        const id = conversation.id;
        const previous = saveQueues.current.get(id) || Promise.resolve();
        const next = previous.catch(() => {}).then(async () => {
            if (deletedRef.current.has(id)) return;
            try {
                await saveStudyConversation({
                    ...conversation,
                    messages: conversation.messages.slice(-200).map(message => ({
                        ...message, content: String(message.content || '').slice(0, 5000) || ' ',
                    })),
                });
                setSaveErrors(old => { const copy = { ...old }; delete copy[id]; return copy; });
            } catch {
                setSaveErrors(old => ({ ...old, [id]: true }));
            }
        });
        saveQueues.current.set(id, next);
        next.finally(() => { if (saveQueues.current.get(id) === next) saveQueues.current.delete(id); });
        return next;
    };

    const updateConversation = (id, transform, initial) => {
        if (deletedRef.current.has(id)) return;
        const current = conversationsRef.current.find(item => item.id === id) || initial;
        if (!current) return;
        const updated = { ...transform(current), updatedAt: Date.now() };
        replaceConversations([updated, ...conversationsRef.current.filter(item => item.id !== id)]);
        queueSave(updated);
    };

    const loadVisuals = async (id, messageId, question, sources) => {
        setVisualRequests(old => new Set(old).add(messageId));
        let visuals = [];
        let visualNotice = '';
        try {
            const { data } = await findStudyVisuals(question, sources.map(source => source.source));
            visuals = Array.isArray(data.visuals) ? data.visuals : [];
            if (!visuals.length) visualNotice = 'No matching illustrated page was found in the retrieved notes.';
        } catch {
            visualNotice = 'Could not load note visuals. You can try again.';
        } finally {
            updateConversation(id, chat => ({ ...chat, messages: chat.messages.map(message =>
                message.id === messageId ? { ...message, visuals, visualNotice } : message
            ) }));
            setVisualRequests(old => { const next = new Set(old); next.delete(messageId); return next; });
        }
    };

    useEffect(() => {
        const container = chatScrollRef.current;
        if (container) container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
    }, [activeId, messages.length, loading]);

    const startNewChat = () => {
        setActiveId(null);
        setInput('');
        setSidebarOpen(false);
        chatScrollRef.current?.scrollTo({ top: 0 });
    };

    const openConversation = conversation => {
        setActiveId(conversation.id);
        setInput('');
        setSidebarOpen(false);
    };

    const removeConversation = async conversation => {
        if (!window.confirm('Delete this study chat? This cannot be undone.')) return;
        const id = conversation.id;
        deletedRef.current.add(id);
        try {
            await (saveQueues.current.get(id) || Promise.resolve());
            try {
                await deleteStudyConversation(id);
            } catch (error) {
                if (error.response?.status !== 404) throw error;
            }
            replaceConversations(conversationsRef.current.filter(item => item.id !== id));
            setActiveId(current => current === id ? null : current);
            setSaveErrors(old => { const copy = { ...old }; delete copy[id]; return copy; });
            setListError('');
        } catch {
            deletedRef.current.delete(id);
            setListError('Could not delete this chat. Please try again.');
        }
    };

    const sendQuestion = async (rawQuestion, { appendUser = true, removeMessageId } = {}) => {
        const question = rawQuestion.trim();
        const id = activeId || createId();
        if (!question || pendingRef.current.has(id)) return;
        const current = conversationsRef.current.find(item => item.id === id);
        const priorMessages = current?.messages || [];
        const history = priorMessages
            .filter(message => !message.error && ['user', 'assistant'].includes(message.role))
            .map(({ role, content }) => ({ role, content }))
            .slice(-10);
        if (!appendUser && history.at(-1)?.role === 'user' && history.at(-1)?.content === question) history.pop();
        const initial = { id, title: question.slice(0, 70), messages: [] };
        if (!activeId) setActiveId(id);
        updateConversation(id, chat => ({
            ...chat,
            messages: [
                ...chat.messages.filter(message => message.id !== removeMessageId),
                ...(appendUser ? [{ id: createId(), role: 'user', content: question }] : []),
            ],
        }), initial);
        setInput('');
        pendingRef.current.add(id);
        setPendingIds(new Set(pendingRef.current));
        try {
            const { data } = await askQuestion(question, DEMO_USER, 4, 'intermediate', history);
            const failed = Boolean(data.error_code);
            const sourceList = Array.isArray(data.sources) ? data.sources : [];
            const sources = failed ? [] : [...new Map(sourceList.filter(source => source && typeof source.source === 'string').map(source => [source.source, source])).values()];
            const messageId = createId();
            updateConversation(id, chat => ({ ...chat, messages: [...chat.messages, {
                id: messageId, role: 'assistant', content: data.answer || 'No answer was returned.', sources,
                error: failed, retryQuestion: failed ? question : undefined,
            }] }));
            if (!failed && sources.length && requestsVisual(question)) loadVisuals(id, messageId, question, sources);
        } catch (error) {
            const timedOut = error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT' || error.response?.status === 504;
            const content = timedOut ? 'That took longer than expected. Please try again.' : 'I couldn’t connect to your study tutor just now. Please try again.';
            updateConversation(id, chat => ({ ...chat, messages: [...chat.messages, {
                id: createId(), role: 'assistant', content, error: true, retryQuestion: question,
            }] }));
        } finally {
            pendingRef.current.delete(id);
            setPendingIds(new Set(pendingRef.current));
        }
    };

    const handleSubmit = event => { event.preventDefault(); sendQuestion(input); };
    const recentChats = <>
        <div className="mb-3 flex items-center justify-between px-3">
            <p className="text-xs font-bold uppercase tracking-[.16em] text-[#728278] dark:text-slate-400">Chat history</p>
            <span className="text-[10px] text-[#87948b]">{conversations.length}</span>
        </div>
        <div className="space-y-1 px-2">
            {listError && <div role="alert" className="px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
                {listError} <button className="underline" onClick={() => setLoadAttempt(n => n + 1)}>Refresh history</button>
            </div>}
            {conversations.length === 0 ? <p className="rounded-xl px-3 py-3 text-xs leading-5 text-[#748279] dark:text-slate-400">Your conversations will appear here.</p> : conversations.map(conversation =>
                <div key={conversation.id} className={clsx('group flex items-center rounded-xl transition hover:bg-[#edf2e9] dark:hover:bg-slate-800', conversation.id === activeId && 'bg-[#e8efe5] text-[#204d3d] dark:bg-emerald-950/60 dark:text-emerald-100')}>
                    <button type="button" onClick={() => openConversation(conversation)} aria-current={conversation.id === activeId ? 'true' : undefined} className="flex min-w-0 flex-1 items-center gap-2.5 px-3 py-2.5 text-left text-sm">
                        <MessageSquare size={15} className="shrink-0 opacity-70"/><span className="truncate">{conversation.title || 'Study chat'}</span>
                    </button>
                    <button type="button" onClick={() => removeConversation(conversation)} aria-label={'Delete chat: ' + conversation.title} title="Delete chat" className="mr-1 rounded-lg p-2 text-[#728278] hover:bg-red-100 hover:text-red-700 dark:hover:bg-red-950 dark:hover:text-red-300"><Trash2 size={15}/></button>
                </div>
            )}
        </div>
        {Object.keys(saveErrors).length > 0 && <div role="alert" className="px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
            A chat could not be saved. <button className="underline" onClick={() => {
                conversationsRef.current.filter(chat => saveErrors[chat.id]).forEach(queueSave);
            }}>Retry saving</button>
        </div>}
    </>;

    return <section className="study-chat-canvas relative flex h-full min-h-0 overflow-hidden text-[#173b32] dark:text-slate-100">
        <aside className="hidden h-full w-[272px] shrink-0 self-start flex-col border-r border-[#dce4da] bg-[#f5f7f2] dark:border-slate-800 dark:bg-[#131f1b] md:flex">
            <div className="flex h-[72px] items-center justify-between border-b border-[#e1e7df] px-5 dark:border-slate-800"><div className="flex items-center gap-2.5"><span className="grid h-9 w-9 place-items-center rounded-xl bg-[#1f5b49] text-white"><BrandMark className="h-5 w-6"/></span><div><p className="font-bold tracking-tight">Study space</p><p className="text-[11px] text-[#738178] dark:text-slate-400">Your learning conversations</p></div></div></div>
            <button type="button" onClick={startNewChat} className="mx-3 my-4 flex items-center gap-2.5 rounded-xl border border-[#cbd8c9] bg-white px-3.5 py-3 text-sm font-semibold text-[#254c3c] shadow-sm transition hover:-translate-y-0.5 hover:border-[#99b39a] hover:shadow-md dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"><Plus size={17}/> New chat</button>
            <div className="min-h-0 flex-1 overflow-y-auto py-2">{recentChats}</div>

        </aside>

        {sidebarOpen && <div className="fixed inset-x-0 bottom-0 top-[68px] z-40 flex md:hidden"><button aria-label="Close recent chats" onClick={() => setSidebarOpen(false)} className="absolute inset-0 bg-black/30"/><aside className="relative flex w-[min(85vw,300px)] flex-col border-r border-[#dce4da] bg-[#f5f7f2] p-3 shadow-2xl dark:border-slate-700 dark:bg-[#131f1b]"><div className="flex items-center justify-between p-2"><p className="font-bold">Recent chats</p><button onClick={() => setSidebarOpen(false)} aria-label="Close sidebar" className="rounded-lg p-2 hover:bg-black/5"><X size={18}/></button></div><button type="button" onClick={startNewChat} className="my-3 flex items-center gap-2 rounded-xl border border-[#cbd8c9] bg-white px-3 py-3 text-sm font-semibold dark:border-slate-700 dark:bg-slate-900"><Plus size={17}/> New chat</button><div className="min-h-0 flex-1 overflow-y-auto">{recentChats}</div></aside></div>}

        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
                <header className="flex h-[72px] shrink-0 items-center justify-between border-b border-[#d9e2d7]/80 bg-white/55 px-4 backdrop-blur-md dark:border-slate-700/70 dark:bg-[#14211c]/50 sm:px-7">
                <div className="flex min-w-0 items-center gap-3"><button className="rounded-lg p-2 text-[#526b5d] hover:bg-[#eff3ed] dark:text-slate-300 dark:hover:bg-slate-800 md:hidden" onClick={() => setSidebarOpen(true)} aria-label="Show recent chats"><PanelLeft size={19}/></button><div className="min-w-0"><h1 className="truncate text-base font-bold tracking-tight sm:text-lg">{activeConversation?.title || 'Where should we begin?'}</h1><p className="hidden text-xs text-[#6c7c72] dark:text-slate-400 sm:block">Ask about your notes or start exploring a topic</p></div></div>
                <span className="hidden rounded-full border border-[#d5e0d3] bg-white/70 px-3 py-1.5 text-xs font-medium text-[#526b5d] dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-300 sm:inline-flex">Study companion</span>
            </header>

            <div className="relative flex min-h-0 flex-1 flex-col">
                <div ref={chatScrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-7 sm:px-8 lg:px-12 xl:px-16">
                    {messages.length === 0 ? <div className="mx-auto flex min-h-[45vh] w-full flex-1 max-w-3xl flex-col items-center justify-center pb-6 text-center"><div className="soft-float mb-6 grid h-[68px] w-[68px] place-items-center rounded-[23px] bg-gradient-to-br from-[#dfeadd] to-[#d4f26a] text-[#1f5b49] shadow-lg shadow-emerald-900/10"><Sparkles size={29}/></div><p className="mb-2 text-xs font-bold uppercase tracking-[.2em] text-[#66856d]">Vidyora study companion</p><h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Where should we begin?</h2><p className="mt-3 max-w-lg text-sm leading-6 text-[#63756a] dark:text-slate-400">Ask a question about your study materials, or choose a prompt to get started.</p><div className="mt-8 flex max-w-2xl flex-wrap justify-center gap-2.5">{suggestions.map((suggestion, index) => <button key={suggestion} type="button" onClick={() => setInput(suggestion)} className="tile-lift rounded-2xl border border-[#d7e1d4] bg-white px-4 py-3 text-left text-sm font-medium text-[#365545] shadow-sm hover:bg-[#f5f8f2] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"><span className="mb-1 block text-[10px] font-bold uppercase tracking-widest text-[#879c83]">Suggested prompt 0{index + 1}</span>{suggestion}</button>)}</div></div> : <div className="mx-auto w-full max-w-[1400px] space-y-7 pb-8">{messages.map((message, index) => <div key={message.id} className={clsx('flex items-start gap-3 sm:gap-4', message.role === 'user' && 'flex-row-reverse')}><div className={clsx('grid h-9 w-9 shrink-0 place-items-center rounded-full', message.role === 'user' ? 'bg-[#e3ecdf] text-[#285540] dark:bg-emerald-950 dark:text-emerald-200' : message.error ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200' : 'bg-[#10182f] text-white dark:bg-[#10182f]')} aria-label={message.role === 'assistant' && !message.error ? 'Vidyora AI' : undefined}>{message.role === 'user' ? <User size={17}/> : message.error ? <AlertCircle size={17}/> : <AIBrandMark/>}</div><div role={message.error ? 'alert' : undefined} className={clsx('max-w-[92%] rounded-2xl px-4 py-3.5 sm:max-w-[88%]', message.role === 'assistant' && 'w-full', message.role === 'user' ? 'rounded-tr-md bg-[#e7eee3] text-[#1d382d] dark:bg-[#254437] dark:text-white' : message.error ? 'rounded-tl-md border border-amber-200 bg-amber-50 text-slate-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-slate-100' : 'rounded-tl-md border border-[#e1e7df] bg-white text-[#273e33] shadow-[0_8px_28px_-24px_rgba(25,54,42,.5)] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100')}>
                    {message.error && <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">A brief pause</p>}{message.role === 'assistant' ? <StudyText text={message.content}/> : <p className="whitespace-pre-wrap text-sm leading-7">{message.content}</p>}
                    {message.visuals?.length > 0 && <div className="mt-4 grid gap-3 lg:grid-cols-2">{message.visuals.map(visual => <StudyVisual key={visual.document_id + '-' + visual.page} visual={visual}/>)}</div>}
                    {message.role === 'assistant' && !message.error && message.sources?.length > 0 && <div className="mt-3 text-xs text-[#53665b] dark:text-slate-300">
                        {visualRequests.has(message.id) ? <span role="status">Looking for diagrams in your notes…</span> : <button type="button" className="font-semibold underline" onClick={() => {
                            const question = messages.slice(0, index).reverse().find(item => item.role === 'user')?.content;
                            if (question) loadVisuals(activeId, message.id, question, message.sources);
                        }}>{message.visuals?.length ? 'Refresh note visuals' : 'Find visuals in notes'}</button>}
                        {message.visualNotice && <p role="status" className="mt-1">{message.visualNotice}</p>}
                    </div>}
                    {message.error && <button type="button" onClick={() => sendQuestion(message.retryQuestion, { appendUser: false, removeMessageId: message.id })} disabled={loading} className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-amber-800 shadow-sm transition hover:bg-amber-100 disabled:opacity-50 dark:bg-slate-900 dark:text-amber-200 dark:hover:bg-slate-800"><ArrowUp size={13}/> Try again</button>}
                    {message.sources?.length > 0 && <div className="mt-3 border-t border-slate-100 pt-3 dark:border-slate-700"><p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400"><BookOpen size={13}/> From your study materials</p><div className="flex flex-wrap gap-1.5">{message.sources.map(source => <span key={source.source} className="inline-flex max-w-full items-center gap-1 truncate rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600 dark:bg-slate-700 dark:text-slate-300"><Check size={11} className="shrink-0 text-emerald-600"/>{source.source}</span>)}</div></div>}
                </div></div>)}{loading && <div className="flex items-center gap-3"><div className="grid h-9 w-9 place-items-center rounded-full bg-[#10182f] text-white" aria-label="Vidyora AI"><AIBrandMark/></div><div className="rounded-2xl border border-[#e1e7df] bg-white px-4 py-3.5 text-sm text-[#63756a] shadow-sm"><span className="flex items-center gap-2"><Loader size={15} className="animate-spin text-[#527b63]"/> Thinking through your notes…</span></div></div>}</div>}
                </div>
                <form onSubmit={handleSubmit} className="shrink-0 border-t border-[#d9e2d7]/80 bg-[#f5f7f2]/95 px-4 py-4 backdrop-blur-md dark:border-slate-700/70 dark:bg-[#14211c]/50 sm:px-8 sm:py-5 lg:px-12"><div className="mx-auto max-w-[1400px]"><div className="flex items-end gap-2 rounded-[1.4rem] border border-[#c5d4c5] bg-white/80 p-2 shadow-[0_12px_36px_-24px_rgba(25,54,42,.52)] transition focus-within:border-[#86a78c] focus-within:ring-4 focus-within:ring-emerald-900/5 dark:border-slate-600 dark:bg-[#182a22]/85"><textarea value={input} maxLength={2000} onChange={event => setInput(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); handleSubmit(event); } }} placeholder="Message your study companion…" aria-label="Ask your study question" rows={1} className="max-h-36 min-h-11 flex-1 resize-y bg-transparent px-3 py-3 text-sm leading-5 text-slate-800 outline-none placeholder:text-slate-500 dark:text-white" disabled={loading}/><span className="hidden self-center pr-1 text-[10px] tabular-nums text-slate-500 sm:block">{input.length}/2000</span><button type="submit" disabled={loading || !input.trim()} aria-label="Send message" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#1f5b49] text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#174737] disabled:cursor-not-allowed disabled:opacity-35"><ArrowUp size={19}/></button></div><p className="mt-2 text-center text-[11px] text-[#53665b] dark:text-slate-400">Vidyora AI can make mistakes. Check important details against your notes.</p></div></form>
            </div>
        </div>
    </section>;
}
