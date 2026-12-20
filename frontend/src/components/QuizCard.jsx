import React from 'react';
const QuizCard = ({ question, options, selectedOption, onSelect, showResult, correctIndex }) => {
    return (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-4">
            <h3 className="text-lg font-semibold mb-4">{question}</h3>
            <div className="space-y-2">
                {options.map((option, idx) => {
                    let optionClass = "w-full text-left p-3 rounded-md border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ";

                    if (showResult) {
                        if (idx === correctIndex) {
                            optionClass += "bg-green-100 border-green-500 text-green-800 dark:bg-green-900 dark:text-green-200";
                        } else if (idx === selectedOption && idx !== correctIndex) {
                            optionClass += "bg-red-100 border-red-500 text-red-800 dark:bg-red-900 dark:text-red-200";
                        } else {
                            optionClass += "border-gray-200 dark:border-gray-700 opacity-50";
                        }
                    } else {
                        if (idx === selectedOption) {
                            optionClass += "bg-indigo-50 border-indigo-500 text-indigo-800 hover:bg-indigo-100 dark:bg-indigo-900 dark:text-indigo-100 dark:hover:bg-indigo-800 dark:hover:text-white";
                        } else {
                            optionClass += "border-gray-200 bg-white text-gray-800 hover:bg-gray-100 hover:text-gray-950 dark:border-gray-700 dark:bg-transparent dark:text-gray-100 dark:hover:bg-gray-700 dark:hover:text-white";
                        }
                    }

                    return (
                        <button
                            key={idx}
                            type="button"
                            onClick={() => !showResult && onSelect(idx)}
                            className={optionClass}
                            disabled={showResult}
                        >
                            <span className="font-bold mr-2">{String.fromCharCode(65 + idx)}.</span>
                            {option}
                        </button>
                    );
                })}
            </div>
        </div>
    );
};

export default QuizCard;
