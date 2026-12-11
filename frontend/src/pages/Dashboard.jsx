import React from 'react';
import { Link } from 'react-router-dom';
import { Upload, Brain, BookOpen, Calendar, BarChart, ArrowRight } from 'lucide-react';

const FeatureCard = ({ to, icon: Icon, title, description, color }) => (
    <Link
        to={to}
        className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md hover:shadow-lg transition-all transform hover:-translate-y-1 group"
    >
        <div className={`w-12 h-12 rounded-lg flex items-center justify-center mb-4 ${color}`}>
            <Icon size={24} className="text-white" />
        </div>
        <h3 className="text-xl font-bold mb-2 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">{title}</h3>
        <p className="text-gray-600 dark:text-gray-400 mb-4">{description}</p>
        <div className="flex items-center text-sm font-medium text-indigo-600 dark:text-indigo-400">
            Get Started <ArrowRight size={16} className="ml-1 group-hover:translate-x-1 transition-transform" />
        </div>
    </Link>
);

const Dashboard = () => {
    return (
        <div className="max-w-6xl mx-auto">
            <div className="text-center mb-12">
                <h1 className="text-4xl md:text-5xl font-extrabold mb-4 bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600 dark:from-indigo-400 dark:to-purple-400">
                    Master Any Subject with GenAI
                </h1>
                <p className="text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
                    Your personal AI tutor that turns your study materials into interactive lessons, quizzes, and personalized study plans.
                </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                <FeatureCard
                    to="/ingest"
                    icon={Upload}
                    title="Ingest Materials"
                    description="Upload PDFs or paste text to build your personal knowledge base."
                    color="bg-blue-500"
                />
                <FeatureCard
                    to="/study"
                    icon={Brain}
                    title="Interactive Study"
                    description="Chat with your AI tutor to understand complex concepts deeply."
                    color="bg-purple-500"
                />
                <FeatureCard
                    to="/quiz"
                    icon={BookOpen}
                    title="Adaptive Quizzes"
                    description="Test your knowledge with AI-generated quizzes tailored to your level."
                    color="bg-emerald-500"
                />
                <FeatureCard
                    to="/planner"
                    icon={Calendar}
                    title="Study Planner"
                    description="Get a personalized schedule to reach your learning goals on time."
                    color="bg-orange-500"
                />
                <FeatureCard
                    to="/progress"
                    icon={BarChart}
                    title="Track Progress"
                    description="Visualize your learning journey and identify areas for improvement."
                    color="bg-pink-500"
                />
            </div>
        </div>
    );
};

export default Dashboard;
