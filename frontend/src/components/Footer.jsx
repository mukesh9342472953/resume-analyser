import React from 'react';

export default function Footer() {
  return (
    <footer className="border-t border-white/5 bg-[#08090d] py-8 text-center text-sm text-gray-500 mt-auto">
      <div className="max-w-7xl mx-auto px-4">
        <p className="mb-2">
          &copy; {new Date().getFullYear()} ResumeAI – Intelligent Resume Screening and Career Recommendations.
        </p>
        <p className="text-xs text-gray-600">
          Powered by Gemini AI and Node.js. Built for high-accuracy ATS optimization.
        </p>
      </div>
    </footer>
  );
}
