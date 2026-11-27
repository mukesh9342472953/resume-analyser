import React, { useEffect, useState } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import toast from 'react-hot-toast';
import { FiDownload, FiLayout, FiAlertTriangle, FiBookOpen, FiDollarSign, FiBriefcase, FiAward, FiArrowLeft, FiCheck } from 'react-icons/fi';
import {
  Chart as ChartJS,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend
} from 'chart.js';
import { Radar } from 'react-chartjs-2';

ChartJS.register(
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend
);

export default function Result() {
  const { API_URL } = useAuth();
  const { analysisId } = useParams();
  const location = useLocation();
  const preloaded = location.state?.analysis;
  const hasPreloaded = Boolean(preloaded && preloaded.id === analysisId);

  const [data, setData] = useState(hasPreloaded ? preloaded : null);
  const [loading, setLoading] = useState(!hasPreloaded);

  useEffect(() => {
    if (hasPreloaded) {
      setData(preloaded);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    const fetchResult = async () => {
      try {
        const res = await axios.get(`${API_URL}/resumes/analysis/${analysisId}`);
        if (!cancelled) setData(res.data.analysis);
      } catch (error) {
        if (!cancelled) toast.error('Failed to fetch analysis details');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchResult();
    return () => {
      cancelled = true;
    };
  }, [analysisId, hasPreloaded]);

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500"></div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center text-center px-4">
        <FiAlertTriangle className="w-16 h-16 text-amber-500 mb-4" />
        <h2 className="text-2xl font-bold text-white mb-2">Report Not Found</h2>
        <p className="text-gray-400 mb-6 max-w-sm">
          The requested resume analysis report could not be found or you do not have permission to view it.
        </p>
        <Link to="/dashboard" className="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-xl font-medium transition-all">
          Back to Dashboard
        </Link>
      </div>
    );
  }

  // Radar Chart Config
  const radarData = {
    labels: ['ATS Score', 'Grammar', 'Keywords', 'Overall Score'],
    datasets: [
      {
        label: 'Assessment Breakdown',
        data: [data.atsScore, data.grammarScore, data.keywordScore, data.overallScore],
        backgroundColor: 'rgba(99, 102, 241, 0.2)',
        borderColor: 'rgba(99, 102, 241, 0.9)',
        borderWidth: 2,
        pointBackgroundColor: 'rgba(99, 102, 241, 1)',
        pointBorderColor: '#fff',
        pointHoverBackgroundColor: '#fff',
        pointHoverBorderColor: 'rgba(99, 102, 241, 1)'
      }
    ]
  };

  const radarOptions = {
    responsive: true,
    animation: { duration: 150 },
    scales: {
      r: {
        angleLines: { color: 'rgba(255,255,255,0.08)' },
        grid: { color: 'rgba(255,255,255,0.08)' },
        pointLabels: { color: '#9ca3af', font: { size: 12 } },
        ticks: { display: false },
        min: 0,
        max: 100
      }
    },
    plugins: {
      legend: { display: false }
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 md:px-12 py-12 print:p-0 print:bg-white print:text-black">
      {/* Back button and Print options */}
      <div className="flex items-center justify-between mb-10 print:hidden">
        <Link to="/dashboard" className="flex items-center space-x-2 text-gray-400 hover:text-white transition-colors text-sm font-semibold group">
          <FiArrowLeft className="transition-transform group-hover:-translate-x-1" />
          <span>Back to Dashboard</span>
        </Link>
        <button
          onClick={handlePrint}
          className="flex items-center space-x-2 bg-white/5 hover:bg-white/10 border border-white/5 text-white px-5 py-2.5 rounded-xl transition-all text-sm font-semibold cursor-pointer"
        >
          <FiDownload />
          <span>Download PDF Report</span>
        </button>
      </div>

      {/* Main Print Container */}
      <div className="space-y-8">
        {/* Header Block */}
        <div className="glass-panel p-8 rounded-3xl relative overflow-hidden print:border-none print:shadow-none print:bg-transparent print:p-0 glow-indigo">
          <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl -z-10"></div>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <span className="bg-indigo-500/10 text-indigo-300 text-xs font-extrabold px-3 py-1 rounded-full uppercase tracking-wider print:border print:border-black/10 print:text-black border border-indigo-500/25">
                Resume Assessment Report
              </span>
              <h2 className="text-3.5xl font-black text-white mt-4 mb-2 print:text-black">{data.resumeName}</h2>
              <p className="text-gray-400 text-sm print:text-gray-700">
                Analyzed on {new Date(data.createdAt).toLocaleDateString(undefined, {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
              </p>
            </div>

            {/* Score Ring */}
            <div className="flex items-center space-x-5">
              <div className="text-right">
                <span className="text-xs text-gray-400 font-semibold uppercase tracking-wider block">ATS Match Score</span>
                <span className="text-xs text-indigo-400 font-bold block print:text-indigo-600">Premium AI Evaluated</span>
              </div>
              <div className="relative p-1.5 rounded-full bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 animate-text-gradient glow-indigo">
                <div className="w-24 h-24 rounded-full bg-[#08090d] flex items-center justify-center print:bg-white">
                  <span className="text-3.5xl font-black text-white print:text-black">{data.atsScore}%</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Scores & Radar Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Radial breakdown */}
          <div className="glass-panel p-8 rounded-3xl flex flex-col justify-center items-center print:border-none print:shadow-none glow-purple">
            <h3 className="text-lg font-bold text-white mb-6 print:text-black">Competency Matrix</h3>
            <div className="w-64 h-64">
              <Radar data={radarData} options={radarOptions} />
            </div>
          </div>

          {/* Breakdown cards */}
          <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="glass-panel p-6 rounded-3xl print:border-none flex flex-col justify-between">
              <div>
                <span className="text-xs text-gray-400 font-bold uppercase tracking-wider">ATS Score</span>
                <h4 className="text-4xl font-black text-indigo-400 mt-2 print:text-black">{data.atsScore}%</h4>
                <div className="w-full bg-white/5 h-2.5 rounded-full mt-4 overflow-hidden">
                  <div className="bg-gradient-to-r from-indigo-500 to-indigo-400 h-full rounded-full" style={{ width: `${data.atsScore}%` }}></div>
                </div>
              </div>
              <p className="text-xs text-gray-400 mt-4 leading-relaxed">
                Reflects key matching alignments in headers, structure, and readability standard for recruitment software.
              </p>
            </div>

            <div className="glass-panel p-6 rounded-3xl print:border-none flex flex-col justify-between">
              <div>
                <span className="text-xs text-gray-400 font-bold uppercase tracking-wider">Grammar & Formatting</span>
                <h4 className="text-4xl font-black text-purple-400 mt-2 print:text-black">{data.grammarScore}%</h4>
                <div className="w-full bg-white/5 h-2.5 rounded-full mt-4 overflow-hidden">
                  <div className="bg-gradient-to-r from-purple-500 to-purple-400 h-full rounded-full" style={{ width: `${data.grammarScore}%` }}></div>
                </div>
              </div>
              <p className="text-xs text-gray-400 mt-4 leading-relaxed">
                Measures spellings, syntax flow, verb tense consistency, and layout spacing impact.
              </p>
            </div>

            <div className="glass-panel p-6 rounded-3xl print:border-none flex flex-col justify-between">
              <div>
                <span className="text-xs text-gray-400 font-bold uppercase tracking-wider">Keyword density</span>
                <h4 className="text-4xl font-black text-cyan-400 mt-2 print:text-black">{data.keywordScore}%</h4>
                <div className="w-full bg-white/5 h-2.5 rounded-full mt-4 overflow-hidden">
                  <div className="bg-gradient-to-r from-cyan-500 to-cyan-400 h-full rounded-full" style={{ width: `${data.keywordScore}%` }}></div>
                </div>
              </div>
              <p className="text-xs text-gray-400 mt-4 leading-relaxed">
                Evaluates inclusion of target terminology, toolsets, and frameworks mentioned in description.
              </p>
            </div>

            <div className="glass-panel p-6 rounded-3xl print:border-none flex flex-col justify-between">
              <div>
                <span className="text-xs text-gray-400 font-bold uppercase tracking-wider">Overall assessment</span>
                <h4 className="text-4xl font-black text-pink-400 mt-2 print:text-black">{data.overallScore}%</h4>
                <div className="w-full bg-white/5 h-2.5 rounded-full mt-4 overflow-hidden">
                  <div className="bg-gradient-to-r from-pink-500 to-pink-400 h-full rounded-full" style={{ width: `${data.overallScore}%` }}></div>
                </div>
              </div>
              <p className="text-xs text-gray-400 mt-4 leading-relaxed">
                Composite evaluation score combining keyword alignments, format quality, and experience weights.
              </p>
            </div>
          </div>
        </div>

        {/* Feedback & Summary */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 glass-panel p-8 rounded-3xl print:border-none glow-indigo">
            <h3 className="text-xl font-extrabold text-white mb-4 print:text-black">Executive Summary</h3>
            <p className="text-gray-300 text-sm leading-relaxed mb-8 print:text-gray-800 bg-white/2 p-4 rounded-2xl border border-white/5">{data.summary}</p>

            <h3 className="text-xl font-extrabold text-white mb-4 print:text-black">Detailed Feedback</h3>
            <p className="text-gray-300 text-sm leading-relaxed print:text-gray-800">{data.feedback}</p>
          </div>

          {/* Strong skills / Missing skills list */}
          <div className="glass-panel p-6 rounded-3xl print:border-none space-y-6 glow-purple">
            <div>
              <h3 className="text-md font-bold text-white mb-4 flex items-center space-x-2 print:text-black">
                <FiAward className="text-emerald-400" />
                <span>Identified Strengths</span>
              </h3>
              <div className="flex flex-wrap gap-2">
                {data.strongSkills.map((s, idx) => (
                  <span key={idx} className="bg-emerald-500/10 text-emerald-300 text-xs px-3 py-1.5 rounded-xl font-medium border border-emerald-500/15 print:border-black/10 print:text-black">
                    {s}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-md font-bold text-white mb-4 flex items-center space-x-2 print:text-black">
                <FiAlertTriangle className="text-rose-400" />
                <span>Missing/Expected Skills</span>
              </h3>
              <div className="flex flex-wrap gap-2">
                {data.skills.filter(s => s.status === 'missing').map((s, idx) => (
                  <span key={idx} className="bg-rose-500/10 text-rose-300 text-xs px-3 py-1.5 rounded-xl font-medium border border-rose-500/15 print:border-black/10 print:text-black">
                    {s.name}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Improvements & Course Recommendations */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="glass-panel p-8 rounded-3xl print:border-none">
            <h3 className="text-lg font-bold text-white mb-4 print:text-black">Actionable Improvements</h3>
            <ul className="space-y-4">
              {data.suggestions.map((s, idx) => (
                <li key={idx} className="flex items-start space-x-3 text-sm text-gray-300 print:text-gray-800">
                  <span className="p-1 bg-indigo-500/10 border border-indigo-500/20 rounded-lg text-indigo-400 font-bold text-xs mt-0.5 print:bg-transparent">
                    {idx + 1}
                  </span>
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="glass-panel p-8 rounded-3xl print:border-none">
            <h3 className="text-lg font-bold text-white mb-4 flex items-center space-x-2 print:text-black">
              <FiBookOpen className="text-indigo-400" />
              <span>Recommended Courses</span>
            </h3>
            <ul className="space-y-4">
              {data.recommendedCourses.map((c, idx) => (
                <li key={idx} className="flex items-start space-x-3 text-sm text-gray-300 print:text-gray-800">
                  <div className="p-1 bg-white/5 border border-white/10 rounded-lg text-gray-400 mt-0.5">
                    <FiAward className="w-4 h-4 text-indigo-400" />
                  </div>
                  <span>{c}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Job Recommendations */}
        <div className="glass-panel p-8 rounded-3xl print:border-none glow-indigo">
          <h3 className="text-lg font-bold text-white mb-6 flex items-center space-x-2 print:text-black">
            <FiBriefcase className="text-indigo-400" />
            <span>AI Career Role Recommendations</span>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {data.jobRecommendations.map((job, idx) => (
              <div key={idx} className="glass-panel p-6 rounded-2xl hover:border-indigo-500/30 transition-all hover:scale-[1.02] duration-300 print:border-black/10">
                <h4 className="font-extrabold text-white text-md print:text-black">{job.jobRole}</h4>
                
                <div className="flex items-center justify-between mt-6">
                  <div>
                    <span className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider block">Match Rating</span>
                    <span className="text-lg font-black text-indigo-400 print:text-indigo-600">{job.matchPercentage}%</span>
                  </div>
                  {job.salaryRange && (
                    <div className="text-right">
                      <span className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider block">Est. Salary</span>
                      <span className="text-xs font-bold text-gray-300 print:text-gray-800">{job.salaryRange}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
