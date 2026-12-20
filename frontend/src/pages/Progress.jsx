import React, { useEffect, useState } from 'react';
import { DEMO_USER } from '../services/api';
import { getProgress, getDocuments, deleteDocument, deleteQuizResult } from '../services/api';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { Trophy, Target, Clock, TrendingUp, FileText, Trash2 } from 'lucide-react';

const StatCard = ({ icon: Icon, title, value, iconClass, tintClass }) => (
    <div className="tile-lift border border-[#dce5d9] bg-white dark:border-slate-700 dark:bg-[#1a2c24] p-5 sm:p-6 rounded-2xl shadow-[0_18px_50px_-40px_rgba(25,54,42,.5)] flex items-center gap-4">
        <div className={`p-3 rounded-xl ${tintClass}`}>
            <Icon size={22} className={iconClass} />
        </div>
        <div>
            <p className="text-gray-500 dark:text-gray-400 text-sm">{title}</p>
            <h3 className="text-2xl font-bold text-gray-800 dark:text-white">{value}</h3>
        </div>
    </div>
);

const Progress = () => {
    const [data, setData] = useState([]);
    const [documents, setDocuments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({
        totalQuizzes: 0,
        avgScore: 0,
        bestScore: 0,
        recentTrend: 'Stable'
    });

    const fetchAllData = async () => {
        try {
            // Fetching progress for Rohan
            const [progressRes, docsRes] = await Promise.all([
                getProgress(DEMO_USER),
                getDocuments(DEMO_USER)
            ]);

            const quizData = progressRes.data.data || [];
            setDocuments(docsRes.data.documents || []);

            // Process data for charts
            const processedData = quizData.map((quiz, index) => ({
                id: quiz.id,
                name: `Quiz ${index + 1}`,
                score: quiz.score,
                total: Array.isArray(quiz.items_json) ? quiz.items_json.length : (JSON.parse(quiz.items_json || '[]').length || 5),
                date: new Date(quiz.created_at).toLocaleDateString(),
                items: quiz.items_json
            })).reverse(); // Show oldest to newest

            setData(processedData);

            // Calculate stats
            if (quizData.length > 0) {
                const scores = quizData.map(q => q.score);
                const total = scores.length;
                const totals = quizData.map(q => Array.isArray(q.items_json) ? q.items_json.length : (JSON.parse(q.items_json || '[]').length || 5));
                const percentages = quizData.map((q, index) => totals[index] ? (q.score / totals[index]) * 100 : 0);
                const avg = Math.round(percentages.reduce((a, b) => a + b, 0) / total);
                const best = Math.round(Math.max(...percentages));

                // Simple trend logic
                const recent = scores.slice(0, 3);
                const recentAverage = recent.length
                    ? quizData.slice(0, 3).reduce((sum, quiz, index) => sum + percentages[index], 0) / recent.length
                    : avg;
                const trend = recentAverage >= avg ? 'Improving' : 'Needs Focus';

                setStats({
                    totalQuizzes: total,
                    avgScore: `${avg}%`,
                    bestScore: `${best}%`,
                    recentTrend: trend
                });
            }
        } catch (error) {
            console.error("Failed to fetch data:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAllData();
    }, []);

    const handleDeleteDoc = async (docId) => {
        if (window.confirm("Are you sure you want to delete this document?")) {
            try {
                await deleteDocument(docId);
                // Refresh list
                const docsRes = await getDocuments(DEMO_USER);
                setDocuments(docsRes.data.documents || []);
            } catch (error) {
                console.error("Failed to delete document:", error);
                alert("Failed to delete document.");
            }
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center h-96">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
            </div>
        );
    }

    const handleDeleteQuiz = async (quizId) => {
        if (window.confirm("Are you sure you want to delete this quiz results?")) {
            try {
                await deleteQuizResult(quizId);

                // Refresh data
                const progressRes = await getProgress(DEMO_USER);
                const quizData = progressRes.data.data || [];
                // Process data for charts
                const processedData = quizData.map((quiz, index) => ({
                    id: quiz.id,
                    name: `Quiz ${index + 1}`,
                    score: quiz.score,
                    total: Array.isArray(quiz.items_json) ? quiz.items_json.length : (JSON.parse(quiz.items_json || '[]').length || 5),
                    date: new Date(quiz.created_at).toLocaleDateString(),
                    items: quiz.items_json
                })).reverse();
                setData(processedData);

            } catch (error) {
                console.error("Failed to delete quiz:", error);
                alert("Failed to delete quiz.");
            }
        }
    };

    return (
        <div className="page-enter max-w-7xl mx-auto space-y-7 sm:space-y-8 pb-12">
            <section className="relative overflow-hidden rounded-[1.8rem] border border-[#d8e3d4] bg-gradient-to-br from-[#f8faf5] via-[#f0f5ec] to-[#e5efe2] p-6 dark:border-slate-700 dark:from-[#1a2b23] dark:via-[#1b3027] dark:to-[#1d352a] sm:p-9">
                <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full bg-[#d4f26a]/25 blur-3xl dark:bg-emerald-400/10"/><div className="relative flex flex-wrap items-end justify-between gap-5"><div><p className="mb-2 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[.18em] text-[#62816b] dark:text-emerald-300"><span className="h-px w-6 bg-[#9bb599]"/> Progress at a glance</p><h1 className="text-3xl font-semibold tracking-tight text-[#193c30] dark:text-white sm:text-4xl">Your learning journey</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-[#586d60] dark:text-slate-300 sm:text-base">See how your practice is adding up and where your next steps can take you.</p></div><span className="rounded-full border border-[#cbdcc8] bg-white/70 px-3.5 py-2 text-xs font-semibold text-[#46664f] dark:border-slate-600 dark:bg-black/10 dark:text-slate-200">Learning insights</span></div>
            </section>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard
                    icon={Trophy}
                    title="Best Score"
                    value={stats.bestScore}
                    iconClass="text-[#8a7139] dark:text-amber-200" tintClass="bg-[#f5f1de] dark:bg-amber-950/50"
                />
                <StatCard
                    icon={Target}
                    title="Average Score"
                    value={stats.avgScore}
                    iconClass="text-[#527b63] dark:text-emerald-200" tintClass="bg-[#e9f1df] dark:bg-emerald-950/50"
                />
                <StatCard
                    icon={Clock}
                    title="Quizzes Taken"
                    value={stats.totalQuizzes}
                    iconClass="text-[#527b63] dark:text-emerald-200" tintClass="bg-[#e5eee9] dark:bg-teal-950/50"
                />
                <StatCard
                    icon={TrendingUp}
                    title="Recent Trend"
                    value={stats.recentTrend}
                    iconClass="text-[#35674d] dark:text-emerald-200" tintClass="bg-[#e1eee9] dark:bg-emerald-950/50"
                />
            </div>

            {/* Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Score History Chart */}
                <div className="tile-lift border border-[#dce5d9] bg-white dark:border-slate-700 dark:bg-[#1a2c24] p-5 sm:p-6 rounded-2xl shadow-[0_18px_50px_-40px_rgba(25,54,42,.5)]">
                    <div className="mb-5"><h3 className="text-lg font-semibold text-[#203b2f] dark:text-white">Score history</h3><p className="mt-1 text-xs text-[#6c7d72] dark:text-slate-400">Your quiz results over time</p></div>
                    <div className="h-80">
                        {data.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={data}>
                                    <CartesianGrid strokeDasharray="3 5" stroke="var(--chart-grid)" vertical={false} />
                                    <XAxis dataKey="name" stroke="var(--chart-text)" tickLine={false} axisLine={false} />
                                    <YAxis stroke="var(--chart-text)" tickLine={false} axisLine={false} />
                                    <Tooltip
                                        contentStyle={{ backgroundColor: 'var(--surface)', border: '1px solid var(--line)', borderRadius: '12px', color: 'var(--ink)', boxShadow: '0 12px 30px rgba(0,0,0,.12)' }}
                                    />
                                    <Line
                                        type="monotone"
                                        dataKey="score"
                                        stroke="#5b8b69"
                                        strokeWidth={3}
                                        dot={{ fill: '#5b8b69', strokeWidth: 2, r: 4 }}
                                        activeDot={{ r: 7, fill: '#d4f26a', stroke: '#1f5b49', strokeWidth: 2 }}
                                    />
                                </LineChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="h-full flex items-center justify-center text-gray-400">
                                No quiz data available yet. Take a quiz to see your progress!
                            </div>
                        )}
                    </div>
                </div>

                {/* Performance Bar Chart */}
                <div className="tile-lift border border-[#dce5d9] bg-white dark:border-slate-700 dark:bg-[#1a2c24] p-5 sm:p-6 rounded-2xl shadow-[0_18px_50px_-40px_rgba(25,54,42,.5)]">
                    <div className="mb-5"><h3 className="text-lg font-semibold text-[#203b2f] dark:text-white">Performance overview</h3><p className="mt-1 text-xs text-[#6c7d72] dark:text-slate-400">Questions answered in each quiz</p></div>
                    <div className="h-80">
                        {data.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={data}>
                                    <CartesianGrid strokeDasharray="3 5" stroke="var(--chart-grid)" vertical={false} />
                                    <XAxis dataKey="name" stroke="var(--chart-text)" tickLine={false} axisLine={false} />
                                    <YAxis stroke="var(--chart-text)" tickLine={false} axisLine={false} />
                                    <Tooltip
                                        cursor={{ fill: 'transparent' }}
                                        contentStyle={{ backgroundColor: 'var(--surface)', border: '1px solid var(--line)', borderRadius: '12px', color: 'var(--ink)', boxShadow: '0 12px 30px rgba(0,0,0,.12)' }}
                                    />
                                    <Bar dataKey="score" fill="#5b8b69" radius={[8, 8, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="h-full flex items-center justify-center text-gray-400">
                                No data to display.
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Documents Section */}
            <div className="border border-[#dce5d9] bg-white dark:border-slate-700 dark:bg-[#1a2c24] p-5 sm:p-6 rounded-2xl shadow-[0_18px_50px_-40px_rgba(25,54,42,.5)]">
                <h3 className="text-lg font-semibold mb-1 text-[#203b2f] dark:text-white">Uploaded documents</h3><p className="mb-4 text-xs text-[#6c7d72] dark:text-slate-400">Study materials currently in your library</p>
                {documents.length > 0 ? (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead>
                                <tr className="border-b border-[#e1e8df] dark:border-gray-700">
                                    <th className="pb-3 font-semibold text-gray-600 dark:text-gray-400">Filename</th>
                                    <th className="pb-3 font-semibold text-gray-600 dark:text-gray-400">Source Name</th>
                                    <th className="pb-3 font-semibold text-gray-600 dark:text-gray-400">Date Uploaded</th>
                                    <th className="pb-3 font-semibold text-gray-600 dark:text-gray-400 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {documents.map((doc) => (
                                    <tr key={doc.id} className="border-b border-[#e8ede6] dark:border-gray-700 last:border-0 hover:bg-[#f6f8f4] dark:hover:bg-[#20352b] transition-colors">
                                        <td className="py-3 flex items-center gap-2">
                                            <FileText size={16} className="text-[#527b63] dark:text-emerald-300" />
                                            {doc.filename}
                                        </td>
                                        <td className="py-3 text-gray-600 dark:text-gray-300">{doc.source}</td>
                                        <td className="py-3 text-gray-500 text-sm">
                                            {new Date(doc.created_at).toLocaleDateString()}
                                        </td>
                                        <td className="py-3 text-right">
                                            <button
                                                onClick={() => handleDeleteDoc(doc.id)}
                                                className="text-red-500 hover:text-red-700 p-2 rounded-full hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                                                title="Delete Document"
                                            >
                                                <Trash2 size={18} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <p className="text-gray-500 dark:text-gray-400 italic">No documents uploaded yet.</p>
                )}
            </div>

            {/* Quiz History Table */}
            <div className="border border-[#dce5d9] bg-white dark:border-slate-700 dark:bg-[#1a2c24] p-5 sm:p-6 rounded-2xl shadow-[0_18px_50px_-40px_rgba(25,54,42,.5)]">
                <h3 className="text-lg font-semibold mb-1 text-[#203b2f] dark:text-white">Quiz history</h3><p className="mb-4 text-xs text-[#6c7d72] dark:text-slate-400">Review results and clear attempts you no longer need</p>
                {data.length > 0 ? (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead>
                                <tr className="border-b border-[#e1e8df] dark:border-gray-700">
                                    <th className="pb-3 font-semibold text-gray-600 dark:text-gray-400">Quiz</th>
                                    <th className="pb-3 font-semibold text-gray-600 dark:text-gray-400">Date</th>
                                    <th className="pb-3 font-semibold text-gray-600 dark:text-gray-400">Score</th>
                                    <th className="pb-3 font-semibold text-gray-600 dark:text-gray-400">Status</th>
                                    <th className="pb-3 font-semibold text-gray-600 dark:text-gray-400 text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {data.map((quiz) => (
                                    <tr key={quiz.id} className="border-b border-[#e8ede6] dark:border-gray-700 last:border-0 hover:bg-[#f6f8f4] dark:hover:bg-[#20352b] transition-colors">
                                        <td className="py-3 font-medium">{quiz.name}</td>
                                        <td className="py-3 text-gray-500 text-sm">{quiz.date}</td>
                                        <td className="py-3 font-bold text-[#35674d] dark:text-emerald-200">
                                            {quiz.score} / {quiz.total}
                                        </td>
                                        <td className="py-3">
                                            <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${quiz.score >= 4 ? 'bg-[#e6f1e2] text-[#285540] dark:bg-emerald-950 dark:text-emerald-200' :
                                                quiz.score >= 3 ? 'bg-[#f5f0dc] text-[#75602d] dark:bg-amber-950/60 dark:text-amber-200' :
                                                    'bg-rose-50 text-rose-800 dark:bg-rose-950/50 dark:text-rose-200'
                                                }`}>
                                                {quiz.score >= 4 ? 'Excellent' : quiz.score >= 3 ? 'Good' : 'Needs Practice'}
                                            </span>
                                        </td>
                                        <td className="py-3 text-right">
                                            <button
                                                onClick={() => handleDeleteQuiz(quiz.id)}
                                                className="text-red-500 hover:text-red-700 p-2 rounded-full hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                                                title="Delete Quiz"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <p className="text-gray-500 dark:text-gray-400 italic">No quizzes taken yet.</p>
                )}
            </div>
        </div>
    );
};

export default Progress;
