import React, { useState, useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import Header from './components/Header';
import Dashboard from './pages/Dashboard';
import Ingest from './pages/Ingest';
import Study from './pages/Study';
import Quiz from './pages/Quiz';
import Planner from './pages/Planner';
import Progress from './pages/Progress';
import Summaries from './pages/Summaries';

function App() {
    const [darkMode, setDarkMode] = useState(() => {
        return localStorage.getItem('theme') === 'dark';
    });

    useEffect(() => {
        if (darkMode) {
            document.documentElement.classList.add('dark');
            localStorage.setItem('theme', 'dark');
        } else {
            document.documentElement.classList.remove('dark');
            localStorage.setItem('theme', 'light');
        }
    }, [darkMode]);

    const toggleTheme = () => setDarkMode(!darkMode);

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 transition-colors duration-200">
            <Header toggleTheme={toggleTheme} darkMode={darkMode} />
            <main className="container mx-auto px-4 py-8">
                <Routes>
                    <Route path="/" element={<Dashboard />} />
                    <Route path="/ingest" element={<Ingest />} />
                    <Route path="/study" element={<Study />} />
                    <Route path="/summaries" element={<Summaries />} />
                    <Route path="/quiz" element={<Quiz />} />
                    <Route path="/planner" element={<Planner />} />
                    <Route path="/progress" element={<Progress />} />
                </Routes>
            </main>
        </div>
    );
}

export default App;
