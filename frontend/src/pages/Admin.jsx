import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import toast from 'react-hot-toast';
import { FiUsers, FiTrendingUp, FiLayers, FiTrash2, FiUserCheck, FiFileText } from 'react-icons/fi';

export default function Admin() {
  const { API_URL, user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchAdminData = async () => {
    try {
      const [usersRes, statsRes] = await Promise.all([
        axios.get(`${API_URL}/admin/users`),
        axios.get(`${API_URL}/admin/stats`)
      ]);
      
      setUsers(usersRes.data.users || []);
      setStats(statsRes.data.stats || null);
    } catch (error) {
      toast.error('Failed to load admin dashboard records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleRoleToggle = async (userId, currentRole) => {
    if (userId === currentUser.id) {
      return toast.error('You cannot change your own role.');
    }
    const newRole = currentRole === 'admin' ? 'user' : 'admin';
    if (!window.confirm(`Are you sure you want to change this user's role to ${newRole}?`)) return;

    try {
      await axios.put(`${API_URL}/admin/users/${userId}/role`, { role: newRole });
      toast.success('User role updated successfully');
      fetchAdminData();
    } catch (err) {
      toast.error('Failed to update user role');
    }
  };

  const handleDeleteUser = async (userId) => {
    if (userId === currentUser.id) {
      return toast.error('You cannot delete your own account.');
    }
    if (!window.confirm('WARNING: Deleting this user will remove all of their resume history and analyses. Proceed?')) return;

    try {
      await axios.delete(`${API_URL}/admin/users/${userId}`);
      toast.success('User and associated data deleted successfully');
      fetchAdminData();
    } catch (err) {
      toast.error('Failed to delete user');
    }
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-12 py-10 space-y-10">
      <div>
        <span className="bg-indigo-500/10 text-indigo-300 text-xs font-extrabold px-3 py-1 rounded-full uppercase tracking-wider">
          System Administration
        </span>
        <h1 className="text-4xl font-extrabold text-white tracking-tight mt-3 mb-2">Admin Dashboard</h1>
        <p className="text-gray-400 font-medium">Monitor system activity, manage platform user roles, and view global parsing statistics.</p>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="glass-panel p-6 rounded-2xl flex items-center space-x-5 glow-indigo">
            <div className="p-4 bg-indigo-500/10 rounded-xl text-indigo-400">
              <FiUsers className="w-6 h-6" />
            </div>
            <div>
              <p className="text-gray-400 text-xs font-semibold uppercase tracking-wider">Total Active Users</p>
              <h3 className="text-3xl font-extrabold text-white mt-1">{stats.totalUsers}</h3>
            </div>
          </div>

          <div className="glass-panel p-6 rounded-2xl flex items-center space-x-5 glow-purple">
            <div className="p-4 bg-purple-500/10 rounded-xl text-purple-400">
              <FiLayers className="w-6 h-6" />
            </div>
            <div>
              <p className="text-gray-400 text-xs font-semibold uppercase tracking-wider">Total Resumes Scanned</p>
              <h3 className="text-3xl font-extrabold text-white mt-1">{stats.totalResumes}</h3>
            </div>
          </div>

          <div className="glass-panel p-6 rounded-2xl flex items-center space-x-5 glow-cyan">
            <div className="p-4 bg-cyan-500/10 rounded-xl text-cyan-400">
              <FiTrendingUp className="w-6 h-6" />
            </div>
            <div>
              <p className="text-gray-400 text-xs font-semibold uppercase tracking-wider">Avg ATS Match Rating</p>
              <h3 className="text-3xl font-extrabold text-white mt-1">{stats.averageAtsScore}%</h3>
            </div>
          </div>
        </div>
      )}

      {/* User Management Panel */}
      <div className="glass-panel rounded-3xl overflow-hidden">
        <div className="p-6 border-b border-white/5">
          <h3 className="text-lg font-bold text-white">Registered Users & Permissions</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white/2 border-b border-white/5 text-gray-400 text-xs uppercase font-bold tracking-wider">
                <th className="py-4 px-6">Name</th>
                <th className="py-4 px-6">Email Address</th>
                <th className="py-4 px-6">System Role</th>
                <th className="py-4 px-6">Date Registered</th>
                <th className="py-4 px-6 text-center">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-white/2 transition-colors">
                  <td className="py-4 px-6 font-medium text-white">{u.name}</td>
                  <td className="py-4 px-6 text-gray-400 text-sm">{u.email}</td>
                  <td className="py-4 px-6">
                    <span className={`text-xs font-extrabold px-2.5 py-1 rounded-full ${
                      u.role === 'admin' ? 'bg-indigo-500/15 text-indigo-400' : 'bg-gray-500/15 text-gray-400'
                    }`}>
                      {u.role.toUpperCase()}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-gray-400 text-sm">
                    {new Date(u.createdAt).toLocaleDateString(undefined, {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric'
                    })}
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex items-center justify-center space-x-3">
                      <button
                        onClick={() => handleRoleToggle(u.id, u.role)}
                        disabled={u.id === currentUser.id}
                        className={`flex items-center space-x-1 border px-3 py-1.5 rounded-lg transition-all text-xs font-semibold cursor-pointer disabled:opacity-30 ${
                          u.role === 'admin'
                            ? 'bg-gray-800 border-white/10 text-gray-400 hover:bg-gray-700'
                            : 'bg-indigo-500/15 border-indigo-500/20 text-indigo-400 hover:bg-indigo-500/25'
                        }`}
                        title="Toggle Admin Privilege"
                      >
                        <FiUserCheck className="w-4 h-4" />
                        <span>{u.role === 'admin' ? 'Revoke Admin' : 'Make Admin'}</span>
                      </button>
                      <button
                        onClick={() => handleDeleteUser(u.id)}
                        disabled={u.id === currentUser.id}
                        className="flex items-center space-x-1 bg-red-950/30 hover:bg-red-900/50 border border-red-500/15 text-red-300 p-2 rounded-lg transition-all text-xs cursor-pointer disabled:opacity-30"
                        title="Delete User"
                      >
                        <FiTrash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Activity Logs */}
      {stats && stats.recentUploads && stats.recentUploads.length > 0 && (
        <div className="glass-panel rounded-3xl overflow-hidden">
          <div className="p-6 border-b border-white/5">
            <h3 className="text-lg font-bold text-white">Recent System Upload Activity</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-white/2 border-b border-white/5 text-gray-400 text-xs uppercase font-bold tracking-wider">
                  <th className="py-4 px-6">Candidate</th>
                  <th className="py-4 px-6">File Name</th>
                  <th className="py-4 px-6">ATS Score</th>
                  <th className="py-4 px-6">Upload Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {stats.recentUploads.map((log) => (
                  <tr key={log.id} className="hover:bg-white/2 transition-colors">
                    <td className="py-4 px-6 font-medium text-white">{log.userName}</td>
                    <td className="py-4 px-6 text-gray-300 text-sm">
                      <div className="flex items-center space-x-2">
                        <FiFileText className="text-gray-500" />
                        <span>{log.resumeName}</span>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <span className="text-sm font-extrabold text-indigo-400">
                        {log.atsScore != null ? `${log.atsScore}%` : 'N/A'}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-gray-400 text-xs">
                      {new Date(log.uploadedAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
