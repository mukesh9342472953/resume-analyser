import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { FiUser, FiMail, FiShield, FiLock, FiLogOut } from 'react-icons/fi';
import axios from 'axios';

export default function Profile() {
  const { user, updateProfile, API_URL, logout } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [passwords, setPasswords] = useState({ oldPassword: '', newPassword: '' });
  const [updating, setUpdating] = useState(false);
  const [changingPass, setChangingPass] = useState(false);

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!name || !email) return toast.error('Name and email are required');
    
    setUpdating(true);
    const res = await updateProfile(name, email);
    setUpdating(false);

    if (res.success) {
      toast.success('Profile details updated successfully');
    } else {
      toast.error(res.message);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (!passwords.newPassword) {
      return toast.error('Please enter a new password');
    }

    setChangingPass(true);
    try {
      await axios.post(`${API_URL}/auth/reset-password`, {
        email: user.email,
        newPassword: passwords.newPassword
      });
      toast.success('Password updated successfully');
      setPasswords({ oldPassword: '', newPassword: '' });
    } catch (err) {
      toast.error('Failed to change password');
    } finally {
      setChangingPass(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-8 py-12 space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight mb-2">My Profile</h1>
        <p className="text-gray-400 font-medium">Manage your personal account credentials and security settings.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Info Sidebar */}
        <div className="glass-panel p-6 rounded-3xl h-fit space-y-6">
          <div className="text-center pb-6 border-b border-white/5">
            <div className="w-20 h-20 bg-indigo-500/10 rounded-full flex items-center justify-center text-indigo-400 mx-auto mb-4 border border-indigo-500/25">
              <FiUser className="w-10 h-10" />
            </div>
            <h3 className="font-extrabold text-white text-lg">{user?.name}</h3>
            <span className="inline-block bg-indigo-500/10 text-indigo-300 text-[10px] font-extrabold px-3 py-1 rounded-full uppercase tracking-wider mt-2">
              {user?.role} Account
            </span>
          </div>

          <div className="space-y-4 text-sm text-gray-400">
            <div className="flex items-center space-x-3">
              <FiMail className="text-indigo-400" />
              <span className="truncate">{user?.email}</span>
            </div>
            <div className="flex items-center space-x-3">
              <FiShield className="text-indigo-400" />
              <span>Role: <strong className="text-white uppercase">{user?.role}</strong></span>
            </div>
          </div>
        </div>

        {/* Form area */}
        <div className="md:col-span-2 space-y-8">
          {/* Edit Details */}
          <div className="glass-panel p-6 rounded-3xl">
            <h3 className="text-lg font-bold text-white mb-6">Account Details</h3>
            <form onSubmit={handleUpdate} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Full Name</label>
                <input
                  type="text"
                  className="w-full bg-[#161922] border border-white/5 rounded-xl py-3 px-4 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 transition-colors"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Email Address</label>
                <input
                  type="email"
                  className="w-full bg-[#161922] border border-white/5 rounded-xl py-3 px-4 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 transition-colors"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <button
                type="submit"
                disabled={updating}
                className="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-xl font-semibold shadow-lg transition-all cursor-pointer disabled:opacity-50 text-sm"
              >
                {updating ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          </div>

          {/* Change Password */}
          <div className="glass-panel p-6 rounded-3xl">
            <h3 className="text-lg font-bold text-white mb-6">Change Password</h3>
            <form onSubmit={handlePasswordChange} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">New Password</label>
                <input
                  type="password"
                  className="w-full bg-[#161922] border border-white/5 rounded-xl py-3 px-4 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 transition-colors"
                  placeholder="••••••••"
                  value={passwords.newPassword}
                  onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
                />
              </div>

              <button
                type="submit"
                disabled={changingPass}
                className="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-xl font-semibold shadow-lg transition-all cursor-pointer disabled:opacity-50 text-sm"
              >
                {changingPass ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
