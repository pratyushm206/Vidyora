import React, { useState, useEffect, useCallback } from 'react';
import { DEMO_USER, getDocuments, deleteDocument, getStudentData } from '../services/api';
import { Trash2, FileText, Calendar, User, TrendingUp, AlertCircle, CheckCircle, Sparkles, BookOpen } from 'lucide-react';

const Planner = () => {
    const [documents, setDocuments] = useState([]);
    const [studentData, setStudentData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Hardcoded for now, but should come from auth context
    const userEmail = DEMO_USER;

    const fetchData = useCallback(async () => {
        try {
            setLoading(true);
            const [docsRes, studentRes] = await Promise.all([
                getDocuments(userEmail),
                getStudentData(userEmail)
            ]);

            if (docsRes.data.status === 'ok') {
                setDocuments(docsRes.data.documents);
            }
            setStudentData(studentRes.data);
        } catch (err) {
            console.error("Failed to fetch data:", err);
            setError("Failed to load planner data.");
        } finally {
            setLoading(false);
        }
    }, [userEmail]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleDeleteDocument = async (docId) => {
        if (!window.confirm("Are you sure you want to delete this document?")) return;
        try {
            await deleteDocument(docId);
            setDocuments(prev => prev.filter(doc => doc.id !== docId));
        } catch (err) {
            console.error("Failed to delete document:", err);
            alert("Failed to delete document.");
        }
    };

    if (loading) return <div className="text-center py-10">Loading planner...</div>;
    if (error) return <div className="text-center py-10 text-red-500">{error}</div>;

    return (
        <div className="page-enter max-w-6xl mx-auto py-6 sm:py-9 px-4 space-y-7 sm:space-y-8">
            <section className="relative overflow-hidden rounded-[1.8rem] border border-[#d8e3d4] bg-gradient-to-br from-[#f8faf5] via-[#f0f5ec] to-[#e5efe2] p-6 dark:border-slate-700 dark:from-[#1a2b23] dark:via-[#1b3027] dark:to-[#1d352a] sm:p-9">
                <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full bg-[#d4f26a]/25 blur-3xl dark:bg-emerald-400/10"/>
                <div className="relative flex items-center justify-between gap-5"><div><p className="mb-2 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[.18em] text-[#62816b] dark:text-emerald-300"><span className="h-px w-6 bg-[#9bb599]"/> Your study roadmap</p><h1 className="text-3xl font-semibold tracking-tight text-[#193c30] dark:text-white sm:text-4xl">Plan with purpose.</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-[#586d60] dark:text-slate-300 sm:text-base">A clear view of your strengths, focus areas, revision plan, and study resources.</p></div><div className="relative hidden h-16 w-16 shrink-0 place-items-center rounded-2xl border border-white/80 bg-white/65 text-[#35674d] shadow-sm dark:border-white/10 dark:bg-white/5 dark:text-emerald-200 sm:grid"><BookOpen size={27}/><Sparkles size={13} className="absolute right-2 top-2"/></div></div>
            </section>

            {/* Student Profile Section */}
            {studentData && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Profile Card */}
                    <div className="tile-lift bg-white dark:bg-[#1a2c24] rounded-2xl shadow-sm p-6 border border-gray-100 dark:border-gray-700">
                        <div className="flex items-center gap-4 mb-4">
                            <div className="p-3 bg-[#e8f0e5] dark:bg-emerald-950/60 rounded-full">
                                <User className="w-6 h-6 text-[#35674d] dark:text-emerald-200" />
                            </div>
                            <div>
                                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">{studentData.profile.name}</h2>
                                <p className="text-gray-500 dark:text-gray-400">Class {studentData.profile.class}</p>
                            </div>
                        </div>
                        <div className="space-y-2">
                            <h3 className="font-medium text-gray-700 dark:text-gray-300">Subjects:</h3>
                            <div className="flex flex-wrap gap-2">
                                {studentData.profile.subjects.map(sub => (
                                    <span key={sub} className="px-2.5 py-1.5 bg-[#f0f4ed] dark:bg-[#24392e] text-gray-700 dark:text-gray-300 text-sm rounded-lg">
                                        {sub}
                                    </span>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Exam Data Card */}
                    <div className="tile-lift bg-white dark:bg-[#1a2c24] rounded-2xl shadow-sm p-6 border border-gray-100 dark:border-gray-700 md:col-span-2">
                        <div className="flex justify-between items-start mb-4">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-[#e8f0e5] dark:bg-emerald-950/60 rounded-lg">
                                    <TrendingUp className="w-5 h-5 text-[#35674d] dark:text-emerald-200" />
                                </div>
                                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Half Yearly Performance</h2>
                            </div>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
                            {Object.entries(studentData.exam_data.half_yearly).map(([subject, marks]) => (
                                <div key={subject} className="text-center p-3.5 bg-[#f3f7f0] dark:bg-[#14231d] rounded-xl border border-[#e4ebe1] dark:border-slate-700/70">
                                    <div className="text-2xl font-bold text-[#35674d] dark:text-emerald-200">{marks}</div>
                                    <div className="text-xs text-gray-500 uppercase tracking-wide mt-1">{subject}</div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* Analysis Section */}
            {studentData && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-white dark:bg-[#1a2c24] rounded-2xl shadow-sm p-6 border border-gray-100 dark:border-gray-700">
                        <h3 className="text-lg font-semibold text-amber-700 dark:text-amber-300 mb-4 flex items-center gap-2">
                            <AlertCircle size={20} /> Weak Topics (Focus Areas)
                        </h3>
                        <ul className="space-y-3">
                            {studentData.analysis.weak_topics.map((item, idx) => (
                                <li key={idx} className="flex items-start gap-3 p-3.5 bg-[#faf5e9] dark:bg-[#2a2b20] rounded-xl border border-[#f0e5ca] dark:border-amber-900/40">
                                    <span className="font-medium text-gray-900 dark:text-gray-200 min-w-[100px]">{item.subject}:</span>
                                    <span className="text-gray-600 dark:text-gray-400">{item.topic}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                    <div className="bg-white dark:bg-[#1a2c24] rounded-2xl shadow-sm p-6 border border-gray-100 dark:border-gray-700">
                        <h3 className="text-lg font-semibold text-[#35674d] dark:text-emerald-300 mb-4 flex items-center gap-2">
                            <CheckCircle size={20} /> Strong Topics
                        </h3>
                        <ul className="space-y-3">
                            {studentData.analysis.strong_topics.map((item, idx) => (
                                <li key={idx} className="flex items-start gap-3 p-3.5 bg-[#eef5eb] dark:bg-[#193329] rounded-xl border border-[#dce9d8] dark:border-emerald-900/40">
                                    <span className="font-medium text-gray-900 dark:text-gray-200 min-w-[100px]">{item.subject}:</span>
                                    <span className="text-gray-600 dark:text-gray-400">{item.topic}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            )}

            {/* Revision Plan */}
            {studentData && (
                <div className="bg-white dark:bg-[#1a2c24] rounded-2xl shadow-sm p-6 border border-gray-100 dark:border-gray-700">
                    <h2 className="text-xl font-semibold mb-6 flex items-center gap-2 text-gray-900 dark:text-white">
                        <Calendar className="text-[#527b63] dark:text-emerald-300" /> 1-Month Revision Plan
                    </h2>
                    <div className="grid gap-4">
                        {studentData.revision_plan.map((plan) => (
                            <div key={plan.week} className="flex flex-col sm:flex-row gap-4 p-4 border border-gray-200 dark:border-gray-700 rounded-xl bg-[#fcfdfa] dark:bg-[#172820] hover:border-[#9eb79d] dark:hover:border-emerald-800 transition-colors">
                                <div className="sm:w-32 flex-shrink-0">
                                    <span className="inline-block px-3 py-1 bg-[#e7f0e1] dark:bg-emerald-950/60 text-[#285540] dark:text-emerald-200 rounded-full text-sm font-semibold">
                                        Week {plan.week}
                                    </span>
                                </div>
                                <div>
                                    <h4 className="font-semibold text-gray-900 dark:text-white mb-1">{plan.focus}</h4>
                                    <p className="text-gray-600 dark:text-gray-400 text-sm">{plan.details}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Documents Section */}
            <div className="bg-white dark:bg-[#1a2c24] rounded-2xl shadow-sm p-6 border border-gray-100 dark:border-gray-700">
                <h2 className="text-xl font-semibold mb-4 flex items-center gap-2 text-gray-900 dark:text-white">
                    <FileText className="text-[#527b63] dark:text-emerald-300" />
                    Uploaded Documents
                </h2>

                {documents.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                        No documents uploaded yet. Go to the Ingest page to add some!
                    </div>
                ) : (
                    <div className="space-y-4">
                        {documents.map((doc) => (
                            <div key={doc.id} className="flex items-center justify-between p-4 border border-[#e3e9e1] rounded-xl dark:border-gray-700 bg-[#fcfdfa] dark:bg-[#172820] hover:bg-[#f4f7f1] dark:hover:bg-[#1d3328] transition-colors">
                                <div className="flex-1 min-w-0 mr-4">
                                    <h3 className="font-medium text-gray-900 dark:text-gray-100 truncate" title={doc.filename}>
                                        {doc.filename}
                                    </h3>
                                    <p className="text-sm text-gray-500 flex items-center gap-2 mt-1">
                                        <span className="bg-[#e7f0e1] text-[#285540] text-xs px-2 py-0.5 rounded-full dark:bg-emerald-950 dark:text-emerald-200">
                                            {doc.source}
                                        </span>
                                        <span className="flex items-center gap-1">
                                            <Calendar size={12} />
                                            {new Date(doc.created_at).toLocaleDateString()}
                                        </span>
                                    </p>
                                </div>
                                <button
                                    onClick={() => handleDeleteDocument(doc.id)}
                                    className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full transition-colors"
                                    title="Delete document"
                                >
                                    <Trash2 size={18} />
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default Planner;
