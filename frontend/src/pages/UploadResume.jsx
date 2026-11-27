import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import toast from 'react-hot-toast';
import { FiUploadCloud, FiFileText, FiPlus, FiAlertCircle, FiCheckCircle } from 'react-icons/fi';

export default function UploadResume() {
  const { API_URL, user } = useAuth();
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [jobDescription, setJobDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [uploadError, setUploadError] = useState(null);

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragging(true);
  };

  const handleDragLeave = () => {
    setDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const droppedFile = e.dataTransfer.files[0];
    if (validateFile(droppedFile)) {
      setFile(droppedFile);
      setUploadError(null);
    }
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (validateFile(selectedFile)) {
      setFile(selectedFile);
      setUploadError(null);
    }
  };

  const validateFile = (fileToValidate) => {
    if (!fileToValidate) return false;
    const allowedExtensions = ['pdf', 'docx'];
    const extension = fileToValidate.name.split('.').pop().toLowerCase();
    
    if (!allowedExtensions.includes(extension)) {
      toast.error('Only PDF or DOCX files are allowed.');
      return false;
    }

    if (fileToValidate.size > 10 * 1024 * 1024) {
      toast.error('File size cannot exceed 10MB.');
      return false;
    }

    return true;
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      return toast.error('Please select or drag a resume file.');
    }

    setLoading(true);
    setUploadError(null);
    const formData = new FormData();
    formData.append('resume', file);
    formData.append('jobDescription', jobDescription);

    try {
      const res = await axios.post(`${API_URL}/resumes/upload`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      
      if (user?.id) {
        sessionStorage.removeItem(`resumeai_history_${user.id}`);
      }
      toast.success('Resume analyzed successfully!');
      navigate(`/result/${res.data.analysisId}`, {
        state: { analysis: res.data.analysis }
      });
    } catch (error) {
      console.error(error);
      const errData = error.response?.data;
      const msg = errData?.message || 'Error occurred during parsing or analysis.';
      if (errData?.isResume === false) {
        setUploadError({
          isNonResume: true,
          documentType: errData.documentType || 'Non-Resume Document',
          message: msg
        });
        toast.error(`Not a resume: ${errData.documentType || 'Invalid document'}`);
      } else {
        setUploadError({
          isNonResume: false,
          documentType: null,
          message: msg
        });
        toast.error(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-8 py-12">
      <div className="text-center mb-10">
        <h1 className="text-4xl font-extrabold text-white tracking-tight mb-3">
          Intelligent ATS Resume Screener
        </h1>
        <p className="text-gray-400 font-medium max-w-xl mx-auto">
          Upload your resume in PDF or DOCX format. Optionally provide a target Job Description to verify matching alignment.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Upload Form */}
        <form onSubmit={handleUpload} className="lg:col-span-2 space-y-6">
          {/* File Upload Box */}
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-3xl p-10 text-center transition-all relative ${
              dragging
                ? 'border-indigo-400 bg-indigo-500/10'
                : file
                ? 'border-indigo-500/30 bg-[#11131b]'
                : 'border-white/10 bg-[#0c0e15] hover:border-indigo-500/25 hover:bg-[#11131b]/30'
            }`}
          >
            <input
              type="file"
              id="resume-file"
              onChange={handleFileChange}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              accept=".pdf,.docx"
            />
            
            {file ? (
              <div className="space-y-4">
                <FiFileText className="w-16 h-16 text-indigo-400 mx-auto animate-pulse" />
                <div>
                  <p className="text-white font-bold">{file.name}</p>
                  <p className="text-gray-400 text-xs mt-1">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setFile(null);
                    setUploadError(null);
                  }}
                  className="bg-white/5 hover:bg-white/10 border border-white/5 text-gray-300 text-xs px-4 py-2 rounded-xl transition-all cursor-pointer"
                >
                  Change File
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="w-16 h-16 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-center mx-auto transition-transform group-hover:scale-110">
                  <FiUploadCloud className="w-8 h-8 text-indigo-400" />
                </div>
                <div>
                  <p className="text-white font-bold text-lg">Drag and drop your file here</p>
                  <p className="text-gray-400 text-sm mt-1">or click to browse from device</p>
                </div>
                <span className="inline-block bg-white/5 border border-white/5 text-gray-300 text-xs px-4 py-2 rounded-xl font-medium">
                  Supports PDF, DOCX (Max 10MB)
                </span>
              </div>
            )}
          </div>

          {/* Job Description Textbox */}
          <div className="glass-panel p-6 rounded-3xl">
            <div className="flex justify-between items-center mb-3">
              <label className="block text-sm font-bold text-white">
                Job Description (Optional)
              </label>
              <span className="text-xs text-indigo-400 font-medium">For ATS matching comparison</span>
            </div>
            <textarea
              rows={6}
              className="w-full bg-[#11131b] border border-white/5 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500/80 rounded-2xl p-4 text-white placeholder-gray-500 focus:outline-none transition-all text-sm"
              placeholder="Paste the job description here to check your matching percentage, missing keywords, and custom tips..."
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
            />
          </div>

          {/* Validation / Error Alert */}
          {uploadError && (
            <div className="rounded-3xl p-6 border border-rose-500/30 bg-rose-500/10 text-rose-100 space-y-2">
              <div className="flex items-center space-x-2 text-rose-300 font-bold text-sm">
                <FiAlertCircle className="w-5 h-5 flex-shrink-0" />
                <span>
                  {uploadError.isNonResume
                    ? `Invalid Document Detected: ${uploadError.documentType}`
                    : 'Analysis Error'}
                </span>
              </div>
              <p className="text-sm text-rose-100/90 leading-relaxed">{uploadError.message}</p>
              {uploadError.isNonResume && (
                <p className="text-xs text-rose-200/75 pt-1">
                  Tip: Upload a personal Resume or CV containing your contact info, skills, education, and work/project experience.
                </p>
              )}
            </div>
          )}

          {/* Action button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center space-x-2 btn-premium text-white py-4 rounded-2xl font-bold shadow-lg shadow-indigo-600/10 transition-all cursor-pointer disabled:opacity-50"
          >
            {loading ? (
              <span className="flex items-center space-x-2">
                <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></span>
                <span>Extracting & AI Analyzing Resume...</span>
              </span>
            ) : (
              <>
                <FiPlus className="w-5 h-5" />
                <span>Submit & Run AI Assessment</span>
              </>
            )}
          </button>
        </form>

        {/* Info Column */}
        <div className="space-y-6">
          <div className="glass-panel p-6 rounded-3xl glow-indigo">
            <h3 className="text-md font-bold text-white mb-4 flex items-center space-x-2">
              <FiCheckCircle className="text-indigo-400" />
              <span>What we analyze</span>
            </h3>
            <ul className="space-y-3.5 text-sm text-gray-400">
              <li className="flex items-start space-x-2.5">
                <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full mt-2 flex-shrink-0"></span>
                <span><strong>ATS scoring:</strong> Standard industry scoring parser simulation.</span>
              </li>
              <li className="flex items-start space-x-2.5">
                <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full mt-2 flex-shrink-0"></span>
                <span><strong>Keyword match:</strong> Missing skills detection.</span>
              </li>
              <li className="flex items-start space-x-2.5">
                <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full mt-2 flex-shrink-0"></span>
                <span><strong>Grammar suggestions:</strong> Checks flow and tone.</span>
              </li>
              <li className="flex items-start space-x-2.5">
                <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full mt-2 flex-shrink-0"></span>
                <span><strong>Recommendations:</strong> Job recommendations match percentage.</span>
              </li>
            </ul>
          </div>

          <div className="glass-panel p-6 rounded-3xl border border-amber-500/10 bg-amber-500/5 glow-purple">
            <h3 className="text-md font-bold text-amber-300 mb-2 flex items-center space-x-2">
              <FiAlertCircle />
              <span>Optimization Tip</span>
            </h3>
            <p className="text-gray-400 text-xs leading-relaxed">
              Including the Job Description maximizes custom tailoring results. The AI will output missing critical keywords that automated HR software look for.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
