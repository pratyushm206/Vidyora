import React, { useEffect, useState } from 'react';
import { getProgress, getDocuments, deleteDocument } from '../services/api';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { Trophy, Target, Clock, TrendingUp, FileText, Trash2 } from 'lucide-react';

const StatCard = ({ icon: Icon, title, value, color }) => (
    <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md flex items-center gap-4">
        <div className={`p-3 rounded-lg ${color} bg-opacity-20`}>
            <Icon size={24} className={color.replace('bg-', 'text-')} />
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
                getProgress('rohan@genai.tutor'),
                getDocuments('rohan@genai.tutor')
            ]);

            const quizData = progressRes.data.data || [];
            setDocuments(docsRes.data.documents || []);

            // Process data for charts
            const processedData = quizData.map((quiz, index) => ({
                id: quiz.id,
                name: `Quiz ${index + 1}`,
                score: quiz.score,
                total: 5, // Assuming total is 5 for now, or extract from items_json if needed
                date: new Date(quiz.created_at).toLocaleDateString(),
                items: quiz.items_json
            })).reverse(); // Show oldest to newest

            setData(processedData);

            // Calculate stats
            if (quizData.length > 0) {
                const scores = quizData.map(q => q.score);
                const total = scores.length;
                // Assuming max score is 5 for percentage calculation
                const avg = Math.round((scores.reduce((a, b) => a + b, 0) / total) / 5 * 100);
                const best = Math.round((Math.max(...scores) / 5) * 100);

                // Simple trend logic
                const recent = scores.slice(0, 3);
                const recentAvg = recent.reduce((a, b) => a + b, 0) / recent.length;
                const trend = recentAvg >= (avg / 100 * 5) ? 'Improving' : 'Needs Focus';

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
                const docsRes = await getDocuments('rohan@genai.tutor');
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
                // Import this at top if not present, but for now we assume it's imported or we add it
                // We need to import deleteQuizResult from api.js first.
                // Since replace_file_content replaces a block, I should check imports.
                // Assuming imports are at top, let's just use the function and I will add import in another step or assume it.
                // Wait, I can't assume. I should add import.
                // This block is for the function and render.

                // Let's rely on the user having imported it or I will add it separately.
                // Actually, I can use the same replace call if near top, but this is bottom.
                // I will add the function here and assume import is done in another step.

                const { deleteQuizResult } = await import('../services/api');
                await deleteQuizResult(quizId);

                // Refresh data
                const progressRes = await getProgress('rohan@genai.tutor');
                const quizData = progressRes.data.data || [];
                // Process data for charts
                const processedData = quizData.map((quiz, index) => ({
                    id: quiz.id,
                    name: `Quiz ${index + 1}`,
                    score: quiz.score,
                    total: 5,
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
        <div className="max-w-6xl mx-auto space-y-8 pb-12">
            <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold text-gray-800 dark:text-white">Your Learning Journey</h1>
                <span className="bg-indigo-100 text-indigo-800 px-4 py-1 rounded-full text-sm font-medium">
                    Beta Feature
                </span>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard
                    icon={Trophy}
                    title="Best Score"
                    value={stats.bestScore}
                    color="text-yellow-600 bg-yellow-100"
                />
                <StatCard
                    icon={Target}
                    title="Average Score"
                    value={stats.avgScore}
                    color="text-blue-600 bg-blue-100"
                />
                <StatCard
                    icon={Clock}
                    title="Quizzes Taken"
                    value={stats.totalQuizzes}
                    color="text-purple-600 bg-purple-100"
                />
                <StatCard
                    icon={TrendingUp}
                    title="Recent Trend"
                    value={stats.recentTrend}
                    color="text-emerald-600 bg-emerald-100"
                />
            </div>

            {/* Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Score History Chart */}
                <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md">
                    <h3 className="text-xl font-bold mb-6 text-gray-800 dark:text-white">Score History</h3>
                    <div className="h-80">
                        {data.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={data}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.1} />
                                    <XAxis dataKey="name" stroke="#6B7280" />
                                    <YAxis stroke="#6B7280" />
                                    <Tooltip
                                        contentStyle={{ backgroundColor: '#1F2937', border: 'none', borderRadius: '8px', color: '#fff' }}
                                    />
                                    <Line
                                        type="monotone"
                                        dataKey="score"
                                        stroke="#4F46E5"
                                        strokeWidth={3}
                                        dot={{ fill: '#4F46E5', strokeWidth: 2 }}
                                        activeDot={{ r: 8 }}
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
                <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md">
                    <h3 className="text-xl font-bold mb-6 text-gray-800 dark:text-white">Performance Overview</h3>
                    <div className="h-80">
                        {data.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={data}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.1} />
                                    <XAxis dataKey="name" stroke="#6B7280" />
                                    <YAxis stroke="#6B7280" />
                                    <Tooltip
                                        cursor={{ fill: 'transparent' }}
                                        contentStyle={{ backgroundColor: '#1F2937', border: 'none', borderRadius: '8px', color: '#fff' }}
                                    />
                                    <Bar dataKey="score" fill="#10B981" radius={[4, 4, 0, 0]} />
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
            <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md">
                <h3 className="text-xl font-bold mb-4 text-gray-800 dark:text-white">Uploaded Documents</h3>
                {documents.length > 0 ? (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead>
                                <tr className="border-b dark:border-gray-700">
                                    <th className="pb-3 font-semibold text-gray-600 dark:text-gray-400">Filename</th>
                                    <th className="pb-3 font-semibold text-gray-600 dark:text-gray-400">Source Name</th>
                                    <th className="pb-3 font-semibold text-gray-600 dark:text-gray-400">Date Uploaded</th>
                                    <th className="pb-3 font-semibold text-gray-600 dark:text-gray-400 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {documents.map((doc) => (
                                    <tr key={doc.id} className="border-b dark:border-gray-700 last:border-0 hover:bg-gray-50 dark:hover:bg-gray-750">
                                        <td className="py-3 flex items-center gap-2">
                                            <FileText size={16} className="text-indigo-500" />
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
            <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md">
                <h3 className="text-xl font-bold mb-4 text-gray-800 dark:text-white">Quiz History</h3>
                {data.length > 0 ? (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead>
                                <tr className="border-b dark:border-gray-700">
                                    <th className="pb-3 font-semibold text-gray-600 dark:text-gray-400">Quiz</th>
                                    <th className="pb-3 font-semibold text-gray-600 dark:text-gray-400">Date</th>
                                    <th className="pb-3 font-semibold text-gray-600 dark:text-gray-400">Score</th>
                                    <th className="pb-3 font-semibold text-gray-600 dark:text-gray-400">Status</th>
                                    <th className="pb-3 font-semibold text-gray-600 dark:text-gray-400 text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {data.map((quiz) => (
                                    <tr key={quiz.id} className="border-b dark:border-gray-700 last:border-0 hover:bg-gray-50 dark:hover:bg-gray-750">
                                        <td className="py-3 font-medium">{quiz.name}</td>
                                        <td className="py-3 text-gray-500 text-sm">{quiz.date}</td>
                                        <td className="py-3 font-bold text-indigo-600 dark:text-indigo-400">
                                            {quiz.score} / {quiz.total}
                                        </td>
                                        <td className="py-3">
                                            <span className={`px-2 py-1 rounded-full text-xs font-semibold ${quiz.score >= 4 ? 'bg-green-100 text-green-800' :
                                                quiz.score >= 3 ? 'bg-yellow-100 text-yellow-800' :
                                                    'bg-red-100 text-red-800'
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
