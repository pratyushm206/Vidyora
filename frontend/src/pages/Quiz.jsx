import React, { useState } from 'react';
import { Play, CheckCircle, RotateCcw } from 'lucide-react';
import QuizCard from '../components/QuizCard';
import { generateQuiz, submitQuiz } from '../services/api';

const Quiz = () => {
    const [started, setStarted] = useState(false);
    const [loading, setLoading] = useState(false);
    const [quizData, setQuizData] = useState([]);
    const [answers, setAnswers] = useState({}); // { questionIndex: optionIndex }
    const [submitted, setSubmitted] = useState(false);
    const [score, setScore] = useState(null);
    const [topic, setTopic] = useState('General');

    const handleStart = async () => {
        setLoading(true);
        try {
            const res = await generateQuiz('rohan@genai.tutor', topic);
            setQuizData(res.data.quiz);
            setStarted(true);
            setAnswers({});
            setSubmitted(false);
            setScore(null);
        } catch (error) {
            console.error("Failed to start quiz", error);
            alert("Failed to generate quiz. Please try again.");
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
            const res = await submitQuiz('rohan@genai.tutor', quizData, answers);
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
            <div className="max-w-2xl mx-auto text-center py-12">
                <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8">
                    <div className="w-20 h-20 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center mx-auto mb-6">
                        <Play size={40} className="ml-1" />
                    </div>
                    <h1 className="text-3xl font-bold mb-4">Ready to Test Your Knowledge?</h1>
                    <p className="text-gray-600 dark:text-gray-400 mb-8">
                        Generate a personalized quiz based on your uploaded materials.
                    </p>

                    <div className="mb-6">
                        <label className="block text-left text-sm font-medium mb-2">Quiz Topic (Optional)</label>
                        <input
                            type="text"
                            value={topic}
                            onChange={(e) => setTopic(e.target.value)}
                            className="w-full p-3 rounded-lg border dark:bg-gray-700 dark:border-gray-600"
                            placeholder="e.g., Photosynthesis, World War II"
                        />
                    </div>

                    <button
                        onClick={handleStart}
                        disabled={loading}
                        className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-4 rounded-xl transition-colors disabled:opacity-70"
                    >
                        {loading ? 'Generating Quiz...' : 'Start Quiz'}
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-3xl mx-auto">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold">Quiz: {topic}</h1>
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
