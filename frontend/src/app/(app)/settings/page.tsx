'use client';

import { useState } from 'react';
import { Settings2, Shield, User, Info, Save, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function SettingsPage() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    // Placeholder — would call API to change password
    await new Promise((r) => setTimeout(r, 1000));
    toast.success('Password updated');
    setCurrentPassword('');
    setNewPassword('');
    setSaving(false);
  };

  return (
    <div className="space-y-8 animate-fade-in max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-100">Settings</h1>
        <p className="text-slate-400 mt-1 text-sm">Manage your account and preferences</p>
      </div>

      {/* Profile */}
      <div className="glass-card p-6">
        <h2 className="text-lg font-semibold text-slate-200 mb-4 flex items-center gap-2">
          <User className="w-5 h-5 text-brand-400" /> Profile
        </h2>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">Username</label>
            <input value="admin" disabled className="w-full h-10 px-3 rounded-lg bg-navy-900/50 border border-navy-600/30 text-slate-400 text-sm cursor-not-allowed" />
          </div>
          <form onSubmit={handleChangePassword} className="space-y-4 pt-2">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">Current Password</label>
              <input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="w-full h-10 px-3 rounded-lg bg-navy-900 border border-navy-600 text-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/50 transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">New Password</label>
              <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="w-full h-10 px-3 rounded-lg bg-navy-900 border border-navy-600 text-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/50 transition-all" />
            </div>
            <button type="submit" disabled={saving || !currentPassword || !newPassword} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-brand-500 hover:bg-brand-600 text-navy-950 font-semibold text-sm transition-all disabled:opacity-50">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Change Password
            </button>
          </form>
        </div>
      </div>

      {/* Tracker List */}
      <div className="glass-card p-6">
        <h2 className="text-lg font-semibold text-slate-200 mb-4 flex items-center gap-2">
          <Shield className="w-5 h-5 text-brand-400" /> Tracker Detection
        </h2>
        <div className="space-y-3">
          <div className="flex items-center justify-between p-3 rounded-lg bg-navy-800/40">
            <span className="text-sm text-slate-300">Bundled tracker domains</span>
            <span className="text-sm font-semibold text-brand-400">80 entries</span>
          </div>
          <div className="flex items-center justify-between p-3 rounded-lg bg-navy-800/40">
            <span className="text-sm text-slate-300">Source</span>
            <span className="text-sm text-slate-400">Exodus Privacy format</span>
          </div>
          <div className="flex items-center justify-between p-3 rounded-lg bg-navy-800/40">
            <span className="text-sm text-slate-300">Categories</span>
            <span className="text-sm text-slate-400">Analytics, Ads, Social, Crash, Push</span>
          </div>
          <p className="text-xs text-slate-500 mt-2">The tracker list is updated manually. Edit <code className="text-brand-400/70">backend/data/trackers/tracker_domains.json</code> to add or remove entries.</p>
        </div>
      </div>

      {/* About */}
      <div className="glass-card p-6">
        <h2 className="text-lg font-semibold text-slate-200 mb-4 flex items-center gap-2">
          <Info className="w-5 h-5 text-brand-400" /> About
        </h2>
        <div className="space-y-2">
          <div className="flex items-center justify-between p-3 rounded-lg bg-navy-800/40">
            <span className="text-sm text-slate-300">TraffIQ</span>
            <span className="text-sm text-brand-400 font-mono">v1.0.0</span>
          </div>
          <div className="flex items-center justify-between p-3 rounded-lg bg-navy-800/40">
            <span className="text-sm text-slate-300">Architecture</span>
            <span className="text-sm text-slate-400">FastAPI + Next.js + PostgreSQL</span>
          </div>
          <div className="flex items-center justify-between p-3 rounded-lg bg-navy-800/40">
            <span className="text-sm text-slate-300">Privacy</span>
            <span className="text-sm text-emerald-400">100% Local — No telemetry</span>
          </div>
        </div>
      </div>
    </div>
  );
}
