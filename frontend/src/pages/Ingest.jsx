import React from 'react';
import FileUploader from '../components/FileUploader';

const Ingest = () => {
    return (
        <div className="max-w-4xl mx-auto">
            <div className="mb-8">
                <h1 className="text-3xl font-bold mb-2">Add Study Materials</h1>
                <p className="text-gray-600 dark:text-gray-400">
                    Upload your course documents, notes, or textbooks. The AI will analyze them to help you learn.
                </p>
            </div>
            <FileUploader />
        </div>
    );
};

export default Ingest;
