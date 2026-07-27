import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FiMenu, FiX, FiCpu, FiUser, FiLogOut, FiLayout, FiUpload, FiSettings } from 'react-icons/fi';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path;

  const linkClass = (path) => 
    `flex items-center space-x-2 px-3 py-1.5 rounded-xl transition-all text-sm font-medium ${
      isActive(path) 
        ? 'text-indigo-400 bg-indigo-500/10 border border-indigo-500/20' 
        : 'text-gray-300 hover:text-white hover:bg-white/5 border border-transparent'
    }`;

  return (
    <nav className="sticky top-0 z-50 bg-[#08090d]/80 backdrop-blur-xl border-b border-white/5 py-4 px-6 md:px-12 shadow-xl shadow-black/20">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center space-x-3 text-white hover:opacity-90 transition-all">
          <div className="relative flex items-center justify-center">
            <div className="absolute -inset-1 rounded-lg bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 opacity-60 blur-md animate-pulse"></div>
            <div className="relative flex items-center justify-center bg-[#0d0f17] rounded-xl p-2 border border-white/10">
              <FiCpu className="w-5 h-5 text-indigo-400" />
            </div>
          </div>
          <span className="font-black text-xl tracking-wider bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent drop-shadow-lg">
            ResumeAI
          </span>
        </Link>

        {/* Desktop Menu */}
        <div className="hidden md:flex items-center space-x-4">
          {user ? (
            <>
              <Link to="/dashboard" className={linkClass('/dashboard')}>
                <FiLayout className="w-4 h-4" />
                <span>Dashboard</span>
              </Link>
              <Link to="/upload" className={linkClass('/upload')}>
                <FiUpload className="w-4 h-4" />
                <span>Analyze Resume</span>
              </Link>
              <Link to="/profile" className={linkClass('/profile')}>
                <FiUser className="w-4 h-4" />
                <span>Profile</span>
              </Link>
              {user.role === 'admin' && (
                <Link to="/admin" className={linkClass('/admin')}>
                  <FiSettings className="w-4 h-4" />
                  <span>Admin Panel</span>
                </Link>
              )}
              <button
                onClick={handleLogout}
                className="flex items-center space-x-1.5 bg-red-950/20 hover:bg-red-900/40 border border-red-500/20 hover:border-red-500/40 text-red-300 hover:text-red-200 px-4 py-1.5 rounded-xl transition-all text-sm font-medium"
              >
                <FiLogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-gray-300 hover:text-white transition-colors text-sm font-medium px-3 py-1.5">
                Login
              </Link>
              <Link
                to="/register"
                className="btn-premium text-white px-5 py-2 rounded-xl shadow-lg shadow-indigo-500/15 hover:shadow-indigo-500/25 transition-all text-sm font-semibold"
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <div className="md:hidden">
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="text-gray-400 hover:text-white focus:outline-none p-1.5 bg-white/5 border border-white/10 rounded-xl"
          >
            {isOpen ? <FiX className="h-6 w-6" /> : <FiMenu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {isOpen && (
        <div className="md:hidden mt-4 pt-4 border-t border-white/5 space-y-2 px-2 animate-fadeIn">
          {user ? (
            <>
              <Link
                to="/dashboard"
                onClick={() => setIsOpen(false)}
                className="flex items-center space-x-3 text-gray-300 hover:text-white p-2.5 rounded-xl hover:bg-white/5 transition-all text-sm font-medium"
              >
                <FiLayout className="w-4 h-4 text-indigo-400" />
                <span>Dashboard</span>
              </Link>
              <Link
                to="/upload"
                onClick={() => setIsOpen(false)}
                className="flex items-center space-x-3 text-gray-300 hover:text-white p-2.5 rounded-xl hover:bg-white/5 transition-all text-sm font-medium"
              >
                <FiUpload className="w-4 h-4 text-indigo-400" />
                <span>Analyze Resume</span>
              </Link>
              <Link
                to="/profile"
                onClick={() => setIsOpen(false)}
                className="flex items-center space-x-3 text-gray-300 hover:text-white p-2.5 rounded-xl hover:bg-white/5 transition-all text-sm font-medium"
              >
                <FiUser className="w-4 h-4 text-indigo-400" />
                <span>Profile</span>
              </Link>
              {user.role === 'admin' && (
                <Link
                  to="/admin"
                  onClick={() => setIsOpen(false)}
                  className="flex items-center space-x-3 text-indigo-400 hover:text-indigo-300 p-2.5 rounded-xl hover:bg-indigo-500/10 transition-all text-sm font-medium"
                >
                  <FiSettings className="w-4 h-4" />
                  <span>Admin Panel</span>
                </Link>
              )}
              <button
                onClick={() => {
                  handleLogout();
                  setIsOpen(false);
                }}
                className="w-full text-left flex items-center space-x-3 text-red-300 hover:text-red-200 p-2.5 rounded-xl hover:bg-red-500/5 transition-all text-sm font-medium"
              >
                <FiLogOut className="w-4 h-4 text-red-400" />
                <span>Logout</span>
              </button>
            </>
          ) : (
            <div className="flex flex-col space-y-2 pt-2">
              <Link
                to="/login"
                onClick={() => setIsOpen(false)}
                className="text-gray-300 hover:text-white text-center py-2.5 rounded-xl hover:bg-white/5 transition-all text-sm font-medium"
              >
                Login
              </Link>
              <Link
                to="/register"
                onClick={() => setIsOpen(false)}
                className="btn-premium text-white text-center py-2.5 rounded-xl shadow-lg transition-all text-sm font-semibold"
              >
                Get Started
              </Link>
            </div>
          )}
        </div>
      )}
    </nav>
  );
}
