import React from 'react';
import ChatBox from '../components/ChatBox';

const Study = () => {
    return (
        <div className="max-w-4xl mx-auto">
            <div className="mb-6">
                <h1 className="text-3xl font-bold mb-2">Study Companion</h1>
                <p className="text-gray-600 dark:text-gray-400">
                    Ask questions, request summaries, or clarify doubts from your uploaded materials.
                </p>
            </div>
            <ChatBox />
        </div>
    );
};

export default Study;
