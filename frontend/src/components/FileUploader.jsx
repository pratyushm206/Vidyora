import React, { useState } from 'react';
import { Upload, FileText, CheckCircle, AlertCircle } from 'lucide-react';
import { ingestPdf, ingestText } from '../services/api';

const FileUploader = () => {
    const [activeTab, setActiveTab] = useState('pdf');
    const [file, setFile] = useState(null);
    const [text, setText] = useState('');
    const [source, setSource] = useState('');
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState(null); // { type: 'success' | 'error', message: '' }

    const handleFileChange = (e) => {
        if (e.target.files) {
            setFile(e.target.files[0]);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setStatus(null);

        try {
            if (activeTab === 'pdf' && file) {
                const formData = new FormData();
                formData.append('file', file);

                if (source) formData.append('source', source);
                formData.append('user_id', 'rohan@genai.tutor');

                await ingestPdf(formData);
                setStatus({ type: 'success', message: `Successfully ingested ${file.name}` });
                setFile(null);
            } else if (activeTab === 'text' && text) {
                await ingestText(text, source || 'Manual Entry', 'rohan@genai.tutor');
                setStatus({ type: 'success', message: 'Successfully ingested text' });
                setText('');
            }
        } catch (error) {
            console.error(error);
            setStatus({ type: 'error', message: 'Failed to ingest content. See console for details.' });
        } finally {
            setLoading(false);
            setSource('');
        }
    };

    return (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 max-w-2xl mx-auto">
            <div className="flex gap-4 mb-6 border-b dark:border-gray-700 pb-2">
                <button
                    className={`pb-2 px-1 ${activeTab === 'pdf' ? 'border-b-2 border-indigo-500 text-indigo-600 dark:text-indigo-400' : 'text-gray-500'}`}
                    onClick={() => setActiveTab('pdf')}
                >
                    Upload PDF
                </button>
                <button
                    className={`pb-2 px-1 ${activeTab === 'text' ? 'border-b-2 border-indigo-500 text-indigo-600 dark:text-indigo-400' : 'text-gray-500'}`}
                    onClick={() => setActiveTab('text')}
                >
                    Paste Text
                </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label className="block text-sm font-medium mb-1">Source Name (Optional)</label>
                    <input
                        type="text"
                        value={source}
                        onChange={(e) => setSource(e.target.value)}
                        className="w-full p-2 rounded border dark:bg-gray-700 dark:border-gray-600"
                        placeholder="e.g., Chapter 1, Article Title"
                    />
                </div>

                {activeTab === 'pdf' ? (
                    <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-8 text-center hover:bg-gray-50 dark:hover:bg-gray-750 transition-colors">
                        <input
                            type="file"
                            accept=".pdf"
                            onChange={handleFileChange}
                            className="hidden"
                            id="pdf-upload"
                        />
                        <label htmlFor="pdf-upload" className="cursor-pointer flex flex-col items-center gap-2">
                            <Upload size={32} className="text-gray-400" />
                            <span className="text-sm text-gray-500">
                                {file ? file.name : "Click to upload PDF"}
                            </span>
                        </label>
                    </div>
                ) : (
                    <div>
                        <textarea
                            value={text}
                            onChange={(e) => setText(e.target.value)}
                            className="w-full h-40 p-2 rounded border dark:bg-gray-700 dark:border-gray-600"
                            placeholder="Paste your study material here..."
                        />
                    </div>
                )}

                <button
                    type="submit"
                    disabled={loading || (activeTab === 'pdf' && !file) || (activeTab === 'text' && !text)}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-2 rounded-md disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                    {loading ? 'Ingesting...' : 'Ingest Content'}
                </button>

                {status && (
                    <div className={`p-3 rounded-md flex items-center gap-2 ${status.type === 'success' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'}`}>
                        {status.type === 'success' ? <CheckCircle size={18} /> : <AlertCircle size={18} />}
                        {status.message}
                    </div>
                )}
            </form>
        </div>
    );
};

export default FileUploader;
