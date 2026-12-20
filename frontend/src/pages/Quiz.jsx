import React, { useState } from 'react';
import { CheckCircle, RotateCcw, Sparkles, Brain, Target, BookOpen, Loader2, ArrowRight } from 'lucide-react';
import QuizCard from '../components/QuizCard';
import { DEMO_USER, generateQuiz, submitQuiz } from '../services/api';

const Quiz = () => {
    const [started, setStarted] = useState(false);
    const [loading, setLoading] = useState(false);
    const [quizData, setQuizData] = useState([]);
    const [answers, setAnswers] = useState({}); // { questionIndex: optionIndex }
    const [submitted, setSubmitted] = useState(false);
    const [score, setScore] = useState(null);
    const [topic, setTopic] = useState('General');
    const [numQuestions, setNumQuestions] = useState(5);
    const [quizSources, setQuizSources] = useState([]);
    const [quizNotesStatus, setQuizNotesStatus] = useState('not_uploaded');
    const [errorMessage, setErrorMessage] = useState('');

    const handleStart = async () => {
        setLoading(true);
        setErrorMessage('');
        try {
            const res = await generateQuiz(DEMO_USER, topic.trim() || 'General', numQuestions);
            setQuizData(res.data.quiz);
            setQuizSources(res.data.sources || []);
            setQuizNotesStatus(res.data.notes_status || 'not_uploaded');
            setStarted(true);
            setAnswers({});
            setSubmitted(false);
            setScore(null);
        } catch (error) {
            console.error("Failed to start quiz", error);
            setErrorMessage(error.response?.data?.detail || 'We could not create your quiz just now. Please try again in a moment.');
        } finally {
            setLoading(false);
        }
    };

    const handleSelect = (qIndex, optionIndex) => {
        setAnswers(prev => ({ ...prev, [qIndex]: optionIndex }));
    };

    const handleSubmit = async () => {
        setLoading(true);
        try {
            const res = await submitQuiz(DEMO_USER, quizData, answers);
            setScore(res.data);
            setSubmitted(true);
        } catch (error) {
            console.error("Failed to submit quiz", error);
        } finally {
            setLoading(false);
        }
    };

    if (!started) {
        return (
            <div className="page-enter mx-auto max-w-5xl py-5 sm:py-9">
                <div className="mb-6 sm:mb-8"><p className="mb-2 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[.18em] text-[#62816b] dark:text-emerald-300"><span className="h-px w-6 bg-[#9bb599]"/> Recall practice</p><h1 className="text-3xl font-semibold tracking-tight text-[#193c30] dark:text-white sm:text-4xl">Make learning <span className="text-[#668b6c] dark:text-[#a8d8b4]">stick.</span></h1><p className="mt-2 max-w-2xl text-sm leading-6 text-[#586d60] dark:text-slate-300 sm:text-base">Turn your study materials into a focused practice round and see what you already know.</p></div>
                <section className="relative overflow-hidden rounded-[1.8rem] border border-[#d6e0d3] bg-white shadow-[0_24px_70px_-45px_rgba(31,64,45,.45)] dark:border-slate-700 dark:bg-[#172622]">
                    <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-[#d4f26a]/25 blur-3xl dark:bg-emerald-400/10"/><div className="pointer-events-none absolute -bottom-28 left-1/4 h-64 w-64 rounded-full bg-[#dcebdd]/70 blur-3xl dark:bg-emerald-900/20"/>
                    <div className="relative grid lg:grid-cols-[.9fr_1.1fr]">
                        <div className="flex flex-col justify-between border-b border-[#e5ebe2] bg-gradient-to-br from-[#f5f8f1] via-[#f3f6ef] to-[#e8f0e5] p-6 dark:border-slate-700 dark:from-[#1b3027] dark:via-[#192b23] dark:to-[#172622] sm:p-9 lg:border-b-0 lg:border-r">
                            <div><div className="relative mb-8 flex h-36 items-center justify-center overflow-hidden rounded-2xl border border-white/80 bg-white/55 dark:border-white/5 dark:bg-black/10"><div className="absolute h-28 w-28 rounded-full border border-[#adc4a9]/70"/><div className="absolute h-20 w-20 rounded-full border border-[#adc4a9]/60"/><div className="absolute h-12 w-12 rounded-full bg-[#d4f26a]/70 blur-xl"/><span className="relative grid h-14 w-14 place-items-center rounded-2xl bg-[#1f5b49] text-white shadow-lg shadow-emerald-950/20"><Brain size={27}/></span><span className="absolute left-[24%] top-7 grid h-9 w-9 place-items-center rounded-xl bg-white text-[#527b63] shadow-md dark:bg-slate-800"><Sparkles size={16}/></span><span className="absolute bottom-6 right-[24%] grid h-9 w-9 place-items-center rounded-xl bg-[#e6efdf] text-[#527b63] shadow-md dark:bg-emerald-950 dark:text-emerald-200"><Target size={17}/></span></div><p className="text-xs font-bold uppercase tracking-[.15em] text-[#68836b] dark:text-emerald-300">A quick check-in</p><h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#1b3d30] dark:text-white">Practice with purpose.</h2><p className="mt-2 max-w-sm text-sm leading-6 text-[#5d7163] dark:text-slate-300">Vidyora uses matching study notes when available, or general knowledge for your chosen topic.</p></div>
                            <div className="mt-8 grid grid-cols-2 gap-3"><div className="rounded-xl border border-[#d9e3d5] bg-white/65 p-3 dark:border-slate-700 dark:bg-slate-900/40"><div className="flex items-center gap-2 text-[#315b43]"><BookOpen size={15}/><span className="text-sm font-semibold">{numQuestions} questions</span></div><p className="mt-1 text-xs text-[#718076] dark:text-slate-400">Your chosen length</p></div><div className="rounded-xl border border-[#d9e3d5] bg-white/65 p-3 dark:border-slate-700 dark:bg-slate-900/40"><div className="flex items-center gap-2 text-[#315b43]"><CheckCircle size={15}/><span className="text-sm font-semibold">Your pace</span></div><p className="mt-1 text-xs text-[#718076] dark:text-slate-400">No timer pressure</p></div></div>
                        </div>
                        <div className="relative flex flex-col justify-center p-6 sm:p-9 lg:p-11"><div className="mb-7"><p className="text-xs font-bold uppercase tracking-[.15em] text-[#81917f] dark:text-slate-400">Quiz setup <span className="ml-1 text-[#a3b19f]">/ 01</span></p><h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#193c30] dark:text-white">What are you studying?</h2><p className="mt-2 text-sm leading-6 text-[#63756a] dark:text-slate-300">Pick a topic or leave it general to review across your materials.</p></div>
                            <label htmlFor="quiz-topic" className="mb-2 block text-sm font-semibold text-[#294538] dark:text-slate-200">Quiz topic <span className="font-normal text-[#78887e]">(optional)</span></label><div className="relative"><BookOpen size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#78907a]"/><input id="quiz-topic" type="text" value={topic} onChange={event => setTopic(event.target.value)} className="w-full rounded-xl border border-[#ccd9ca] bg-[#fafcf8] py-3.5 pl-11 pr-4 text-sm text-[#203b2f] outline-none transition placeholder:text-[#849188] focus:border-[#7fa185] focus:bg-white focus:ring-4 focus:ring-[#b7d0b6]/30 dark:border-slate-600 dark:bg-[#12201a] dark:text-white dark:focus:border-emerald-700" placeholder="e.g. Photosynthesis, World War II" />{topic && <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-[#7b8e7e]">Ready</span>}</div>
                            <label htmlFor="quiz-count" className="mb-2 mt-5 block text-sm font-semibold text-[#294538] dark:text-slate-200">Number of questions</label><select id="quiz-count" value={numQuestions} onChange={event => setNumQuestions(Number(event.target.value))} className="w-full rounded-xl border border-[#ccd9ca] bg-[#fafcf8] px-4 py-3.5 text-sm text-[#203b2f] outline-none transition focus:border-[#7fa185] focus:bg-white focus:ring-4 focus:ring-[#b7d0b6]/30 dark:border-slate-600 dark:bg-[#12201a] dark:text-white"><option value={3}>3 questions</option><option value={5}>5 questions</option><option value={7}>7 questions</option><option value={10}>10 questions</option></select>
                            {errorMessage && <p role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">{errorMessage}</p>}
                            <button onClick={handleStart} disabled={loading} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#1f5b49] px-5 py-3.5 text-sm font-bold text-white shadow-md shadow-emerald-950/10 transition hover:-translate-y-0.5 hover:bg-[#174737] hover:shadow-lg disabled:cursor-wait disabled:opacity-70">{loading ? <><Loader2 size={18} className="animate-spin"/> Building your quiz…</> : <>Create my quiz <ArrowRight size={17}/></>}</button><p className="mt-3 text-center text-xs text-[#78877e] dark:text-slate-400">Questions use matching study notes when available; otherwise they use general knowledge.</p>
                        </div>
                    </div>
                </section>
            </div>
        );
    }

    return (
        <div className="page-enter max-w-3xl mx-auto">
            <div className="flex justify-between items-center mb-6">
                <div><h1 className="text-2xl font-bold">Quiz: {topic || 'General review'}</h1><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{quizSources.length ? `Based on: ${quizSources.join(', ')}` : quizNotesStatus === 'retrieval_failed' ? 'Notes could not be loaded; this quiz uses general knowledge.' : 'No matching notes; this quiz uses general knowledge.'}</p></div>
                {submitted && (
                    <div className="bg-green-100 text-green-800 px-4 py-2 rounded-full font-bold flex items-center gap-2">
                        <CheckCircle size={20} />
                        Score: {score.score}/{score.total}
                    </div>
                )}
            </div>

            <div className="space-y-6">
                {quizData.map((item, idx) => (
                    <QuizCard
                        key={idx}
                        question={item.question}
                        options={item.options}
                        selectedOption={answers[idx]}
                        onSelect={(optIdx) => handleSelect(idx, optIdx)}
                        showResult={submitted}
                        correctIndex={item.answer_index}
                    />
                ))}
            </div>

            <div className="mt-8 flex justify-end gap-4">
                {submitted ? (
                    <button
                        onClick={() => setStarted(false)}
                        className="flex items-center gap-2 px-6 py-3 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 rounded-lg font-semibold transition-colors"
                    >
                        <RotateCcw size={20} /> Start New Quiz
                    </button>
                ) : (
                    <button
                        onClick={handleSubmit}
                        disabled={loading || Object.keys(answers).length < quizData.length}
                        className="px-8 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                    >
                        {loading ? 'Submitting...' : 'Submit Answers'}
                    </button>
                )}
            </div>
        </div>
    );
};

export default Quiz;
