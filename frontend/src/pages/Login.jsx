import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { FiMail, FiLock, FiArrowRight } from 'react-icons/fi';
import axios from 'axios';

export default function Login() {
  const { login, API_URL } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [showForgot, setShowForgot] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetting, setResetting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.email || !formData.password) {
      return toast.error('Please enter both email and password');
    }

    setLoading(true);
    const res = await login(formData.email, formData.password);
    setLoading(false);

    if (res.success) {
      toast.success('Logged in successfully!');
      navigate('/dashboard');
    } else {
      toast.error(res.message);
    }
  };

  const handleForgot = async (e) => {
    e.preventDefault();
    if (!resetEmail) return toast.error('Please enter your email');

    setResetting(true);
    try {
      const res = await axios.post(`${API_URL}/auth/forgot-password`, { email: resetEmail });
      toast.success(res.data.message);
      setShowForgot(false);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to submit reset request.');
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex flex-col justify-center items-center px-4 py-12 relative overflow-hidden">
      {/* Background blobs */}
      <div className="absolute top-1/4 left-1/4 w-80 h-80 bg-purple-600/10 rounded-full blur-3xl -z-10"></div>
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-indigo-600/10 rounded-full blur-3xl -z-10"></div>

      <div className="w-full max-w-md glass-panel rounded-3xl p-8 shadow-2xl relative">
        {!showForgot ? (
          <>
            <h2 className="text-3xl font-extrabold text-white text-center mb-2 tracking-tight">Welcome Back</h2>
            <p className="text-gray-400 text-center mb-8 text-sm font-medium">Log in to check your resume score</p>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Email Address</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-500">
                    <FiMail />
                  </span>
                  <input
                    type="email"
                    className="w-full bg-[#11131b] border border-white/5 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500/80 rounded-xl py-3 pl-11 pr-4 text-white placeholder-gray-500 focus:outline-none transition-all"
                    placeholder="name@company.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider">Password</label>
                  <button
                    type="button"
                    onClick={() => setShowForgot(true)}
                    className="text-xs text-indigo-400 hover:text-indigo-300 font-medium transition-colors"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-500">
                    <FiLock />
                  </span>
                  <input
                    type="password"
                    className="w-full bg-[#11131b] border border-white/5 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500/80 rounded-xl py-3 pl-11 pr-4 text-white placeholder-gray-500 focus:outline-none transition-all"
                    placeholder="••••••••"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center space-x-2 btn-premium text-white py-3.5 rounded-xl font-semibold shadow-lg shadow-indigo-600/10 transition-all cursor-pointer disabled:opacity-50"
              >
                {loading ? (
                  <span>Logging in...</span>
                ) : (
                  <>
                    <span>Log In</span>
                    <FiArrowRight />
                  </>
                )}
              </button>
            </form>

            <p className="text-gray-400 text-sm text-center mt-8 font-medium">
              Don't have an account?{' '}
              <Link to="/register" className="text-indigo-400 hover:text-indigo-300 font-semibold transition-colors">
                Sign up
              </Link>
            </p>
          </>
        ) : (
          <>
            <h2 className="text-3xl font-extrabold text-white text-center mb-2 tracking-tight">Reset Password</h2>
            <p className="text-gray-400 text-center mb-8 text-sm">Enter your email to receive reset instructions</p>

            <form onSubmit={handleForgot} className="space-y-6">
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Email Address</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-500">
                    <FiMail />
                  </span>
                  <input
                    type="email"
                    className="w-full bg-[#11131b] border border-white/5 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500/80 rounded-xl py-3 pl-11 pr-4 text-white placeholder-gray-500 focus:outline-none transition-all"
                    placeholder="name@company.com"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={resetting}
                className="w-full btn-premium text-white py-3.5 rounded-xl font-semibold shadow-lg transition-all cursor-pointer"
              >
                {resetting ? 'Sending...' : 'Send Reset Link'}
              </button>

              <button
                type="button"
                onClick={() => setShowForgot(false)}
                className="w-full text-center text-gray-400 hover:text-white transition-colors text-sm font-medium"
              >
                Back to Login
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
