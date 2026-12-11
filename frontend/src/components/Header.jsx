import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Sun, Moon, BookOpen, Upload, Brain, Calendar, BarChart, FileText } from 'lucide-react';
import clsx from 'clsx';

const NavLink = ({ to, icon: Icon, children }) => {
    const location = useLocation();
    const isActive = location.pathname === to;

    return (
        <Link
            to={to}
            className={clsx(
                "flex items-center gap-2 px-3 py-2 rounded-md transition-colors",
                isActive
                    ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300"
                    : "hover:bg-gray-100 dark:hover:bg-gray-800"
            )}
        >
            <Icon size={18} />
            <span>{children}</span>
        </Link>
    );
};

const Header = ({ toggleTheme, darkMode }) => {
    return (
        <header className="bg-white dark:bg-gray-800 shadow-sm sticky top-0 z-50">
            <div className="container mx-auto px-4 h-16 flex items-center justify-between">
                <Link to="/" className="flex items-center gap-2 font-bold text-xl text-indigo-600 dark:text-indigo-400">
                    <Brain size={24} />
                    <span>Vidyora</span>
                </Link>

                <nav className="hidden md:flex items-center gap-1">
                    <NavLink to="/" icon={BookOpen}>Dashboard</NavLink>
                    <NavLink to="/ingest" icon={Upload}>Ingest</NavLink>
                    <NavLink to="/study" icon={Brain}>Study</NavLink>
                    <NavLink to="/summaries" icon={FileText}>Summaries</NavLink>
                    <NavLink to="/quiz" icon={BookOpen}>Quiz</NavLink>
                    <NavLink to="/planner" icon={Calendar}>Planner</NavLink>
                    <NavLink to="/progress" icon={BarChart}>Progress</NavLink>
                </nav>

                <button
                    onClick={toggleTheme}
                    className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                    aria-label="Toggle Theme"
                >
                    {darkMode ? <Sun size={20} /> : <Moon size={20} />}
                </button>
            </div>
        </header>
    );
};

export default Header;
