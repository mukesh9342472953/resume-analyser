import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import toast from 'react-hot-toast';
import { FiUpload, FiFileText, FiTrash2, FiEye, FiTrendingUp, FiActivity, FiBriefcase } from 'react-icons/fi';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend
);

export default function Dashboard() {
  const { API_URL, user } = useAuth();
  const cacheKey = user?.id ? `resumeai_history_${user.id}` : null;

  const [history, setHistory] = useState(() => {
    if (cacheKey) {
      try {
        const cached = sessionStorage.getItem(cacheKey);
        if (cached) return JSON.parse(cached);
      } catch (e) {}
    }
    return [];
  });
  const [loading, setLoading] = useState(() => {
    if (cacheKey) {
      try {
        return !sessionStorage.getItem(cacheKey);
      } catch (e) {}
    }
    return true;
  });

  const fetchHistory = async () => {
    try {
      const res = await axios.get(`${API_URL}/resumes/history`);
      const resumes = res.data.resumes || [];
      setHistory(resumes);
      if (cacheKey) {
        try {
          sessionStorage.setItem(cacheKey, JSON.stringify(resumes));
        } catch (e) {}
      }
    } catch (err) {
      toast.error('Failed to load resume history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [cacheKey]);

  const handleDelete = async (resumeId) => {
    if (!window.confirm('Are you sure you want to delete this resume version?')) return;

    try {
      await axios.delete(`${API_URL}/resumes/${resumeId}`);
      toast.success('Resume deleted successfully');
      setHistory(prev => {
        const updated = prev.filter(r => r.id !== resumeId);
        if (cacheKey) {
          try {
            sessionStorage.setItem(cacheKey, JSON.stringify(updated));
          } catch (e) {}
        }
        return updated;
      });
      fetchHistory();
    } catch (error) {
      toast.error('Failed to delete resume');
    }
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500"></div>
      </div>
    );
  }

  // Calculate statistics
  const totalUploads = history.length;
  const scores = history.map(r => r.Analyses?.[0]?.atsScore || 0).filter(s => s > 0);
  const avgScore = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
  const highestScore = scores.length > 0 ? Math.max(...scores) : 0;

  // Chart configuration: ATS Score Progress over time
  const lineChartData = {
    labels: [...history].reverse().map((r, i) => `Version ${i + 1}`),
    datasets: [
      {
        label: 'ATS Score',
        data: [...history].reverse().map(r => r.Analyses?.[0]?.atsScore || 0),
        borderColor: 'rgb(99, 102, 241)',
        backgroundColor: 'rgba(99, 102, 241, 0.5)',
        tension: 0.3
      }
    ]
  };

  const lineChartOptions = {
    responsive: true,
    plugins: {
      legend: { display: false },
      title: { display: true, text: 'ATS Progress Trend', color: '#fff' }
    },
    scales: {
      y: { min: 0, max: 100, grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#9ca3af' } },
      x: { grid: { display: false }, ticks: { color: '#9ca3af' } }
    }
  };

  // Heuristic for Bar chart: display score components for latest resume
  const latestAnalysis = history[0]?.Analyses?.[0];
  const barChartData = {
    labels: ['ATS Score', 'Grammar', 'Keywords', 'Overall'],
    datasets: [
      {
        label: 'Score Breakdowns',
        data: latestAnalysis
          ? [latestAnalysis.atsScore, latestAnalysis.grammarScore, latestAnalysis.keywordScore, latestAnalysis.overallScore]
          : [0, 0, 0, 0],
        backgroundColor: [
          'rgba(99, 102, 241, 0.8)',
          'rgba(168, 85, 247, 0.8)',
          'rgba(6, 182, 212, 0.8)',
          'rgba(236, 72, 153, 0.8)'
        ]
      }
    ]
  };

  const barChartOptions = {
    responsive: true,
    plugins: {
      legend: { display: false },
      title: { display: true, text: 'Latest Assessment Component Scores', color: '#fff' }
    },
    scales: {
      y: { min: 0, max: 100, grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#9ca3af' } },
      x: { grid: { display: false }, ticks: { color: '#9ca3af' } }
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 md:px-12 py-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
        <div>
          <h1 className="text-4xl md:text-5xl font-black text-white tracking-tight mb-2">
            Welcome back, <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent animate-text-gradient">{user?.name}</span>
          </h1>
          <p className="text-gray-400 font-medium">Monitor your resume quality scores and matching stats in real-time.</p>
        </div>
        <Link
          to="/upload"
          className="flex items-center justify-center space-x-2 btn-premium text-white px-6 py-3.5 rounded-2xl font-bold shadow-lg shadow-indigo-600/10 transition-all text-sm cursor-pointer"
        >
          <FiUpload className="w-5 h-5 animate-bounce" />
          <span>Upload New Resume</span>
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
        <div className="glass-panel p-6 rounded-3xl flex items-center space-x-5 glow-indigo relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 rounded-full blur-2xl transition-all group-hover:bg-indigo-500/10"></div>
          <div className="p-4 bg-indigo-500/10 border border-indigo-500/20 rounded-2xl text-indigo-400">
            <FiFileText className="w-6 h-6" />
          </div>
          <div>
            <p className="text-gray-400 text-xs font-semibold uppercase tracking-wider">Uploaded Resumes</p>
            <h3 className="text-4.5xl font-black text-white mt-1 leading-none">{totalUploads}</h3>
          </div>
        </div>

        <div className="glass-panel p-6 rounded-3xl flex items-center space-x-5 glow-purple relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-purple-500/5 rounded-full blur-2xl transition-all group-hover:bg-purple-500/10"></div>
          <div className="p-4 bg-purple-500/10 border border-purple-500/20 rounded-2xl text-purple-400">
            <FiTrendingUp className="w-6 h-6" />
          </div>
          <div>
            <p className="text-gray-400 text-xs font-semibold uppercase tracking-wider">Average ATS Score</p>
            <h3 className="text-4.5xl font-black text-white mt-1 leading-none">{avgScore}%</h3>
          </div>
        </div>

        <div className="glass-panel p-6 rounded-3xl flex items-center space-x-5 glow-cyan relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-cyan-500/5 rounded-full blur-2xl transition-all group-hover:bg-cyan-500/10"></div>
          <div className="p-4 bg-cyan-500/10 border border-cyan-500/20 rounded-2xl text-cyan-400">
            <FiActivity className="w-6 h-6" />
          </div>
          <div>
            <p className="text-gray-400 text-xs font-semibold uppercase tracking-wider">Highest Score</p>
            <h3 className="text-4.5xl font-black text-white mt-1 leading-none">{highestScore}%</h3>
          </div>
        </div>
      </div>

      {totalUploads === 0 ? (
        <div className="glass-panel rounded-3xl p-12 text-center max-w-2xl mx-auto my-12 border border-dashed border-white/10 glow-indigo">
          <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <FiFileText className="w-8 h-8 text-indigo-400" />
          </div>
          <h3 className="text-2xl font-bold text-white mb-2">No resumes analyzed yet</h3>
          <p className="text-gray-400 mb-8 max-w-md mx-auto leading-relaxed">
            Upload your resume to get instant AI-powered feedback, ATS score evaluation, grammar analysis, and job recommendations.
          </p>
          <Link
            to="/upload"
            className="inline-flex items-center space-x-2 btn-premium text-white px-8 py-4 rounded-xl font-bold shadow-lg transition-all"
          >
            <FiUpload className="w-5 h-5" />
            <span>Upload Now</span>
          </Link>
        </div>
      ) : (
        <>
          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
            <div className="glass-panel p-6 rounded-3xl shadow-2xl relative overflow-hidden">
              <div className="absolute -top-24 -left-24 w-48 h-48 bg-indigo-500/5 rounded-full blur-3xl"></div>
              <Line data={lineChartData} options={lineChartOptions} />
            </div>
            <div className="glass-panel p-6 rounded-3xl shadow-2xl relative overflow-hidden">
              <div className="absolute -top-24 -right-24 w-48 h-48 bg-purple-500/5 rounded-full blur-3xl"></div>
              <Bar data={barChartData} options={barChartOptions} />
            </div>
          </div>

          {/* History / Versions Table */}
          <div className="glass-panel rounded-3xl overflow-hidden shadow-2xl border border-white/5 glow-indigo">
            <div className="p-6 border-b border-white/5 flex items-center justify-between">
              <h3 className="text-xl font-extrabold text-white">Analysis History</h3>
              <span className="bg-indigo-500/10 text-indigo-300 text-xs font-bold px-3 py-1 rounded-xl border border-indigo-500/20">
                {totalUploads} reports available
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-white/2 border-b border-white/5 text-gray-400 text-xs uppercase font-bold tracking-wider">
                    <th className="py-4 px-6">Resume File</th>
                    <th className="py-4 px-6">Upload Date</th>
                    <th className="py-4 px-6">ATS Score</th>
                    <th className="py-4 px-6">Overall Score</th>
                    <th className="py-4 px-6 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {history.map((resume) => {
                    const analysis = resume.Analyses?.[0];
                    return (
                      <tr key={resume.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="py-4 px-6 font-medium text-white">
                          <div className="flex items-center space-x-3">
                            <div className="p-2.5 bg-[#11131b] border border-white/5 rounded-xl text-gray-300">
                              <FiFileText className="w-5 h-5 text-indigo-400" />
                            </div>
                            <span className="truncate max-w-[200px] md:max-w-xs">{resume.resumeName}</span>
                          </div>
                        </td>
                        <td className="py-4 px-6 text-gray-400 text-sm">
                          {new Date(resume.createdAt).toLocaleDateString(undefined, {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric'
                          })}
                        </td>
                        <td className="py-4 px-6">
                          <span className={`text-xs font-black px-3 py-1 rounded-xl border ${
                            (analysis?.atsScore || 0) >= 80 ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' :
                            (analysis?.atsScore || 0) >= 60 ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' : 
                            'bg-red-500/10 border-red-500/20 text-red-400'
                          }`}>
                            {analysis ? `${analysis.atsScore}%` : 'N/A'}
                          </span>
                        </td>
                        <td className="py-4 px-6">
                          <span className={`text-xs font-black px-3 py-1 rounded-xl border ${
                            (analysis?.overallScore || 0) >= 80 ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' :
                            (analysis?.overallScore || 0) >= 60 ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' : 
                            'bg-red-500/10 border-red-500/20 text-red-400'
                          }`}>
                            {analysis ? `${analysis.overallScore}%` : 'N/A'}
                          </span>
                        </td>
                        <td className="py-4 px-6">
                          <div className="flex items-center justify-center space-x-3">
                            {analysis && (
                              <Link
                                to={`/result/${analysis.id}`}
                                className="flex items-center space-x-1 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/25 text-indigo-300 px-3.5 py-1.5 rounded-xl transition-all text-xs font-semibold cursor-pointer"
                              >
                                <FiEye className="w-4 h-4" />
                                <span>Report</span>
                              </Link>
                            )}
                            <button
                              onClick={() => handleDelete(resume.id)}
                              className="flex items-center space-x-1 bg-red-950/20 hover:bg-red-900/40 border border-red-500/20 text-red-300 p-2 rounded-xl transition-all text-xs cursor-pointer"
                              title="Delete Version"
                            >
                              <FiTrash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
