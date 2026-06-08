'use client';

import { usePathname } from 'next/navigation';
import { Search, Bell, User } from 'lucide-react';
import { removeToken } from '@/lib/api/auth';
import { useRouter } from 'next/navigation';
import { useState, useRef, useEffect } from 'react';

const breadcrumbMap: Record<string, string> = {
  dashboard: 'Dashboard',
  sessions: 'Sessions',
  findings: 'Findings',
  reports: 'Reports',
  settings: 'Settings',
};

export function Topbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const segments = pathname.split('/').filter(Boolean);
  const breadcrumbs = segments.map((seg) => breadcrumbMap[seg] || seg);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  return (
    <header className="h-16 flex items-center justify-between px-6 bg-navy-900/50 backdrop-blur-xl border-b border-navy-600/20 sticky top-0 z-30">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-sm">
        {breadcrumbs.map((crumb, i) => (
          <span key={i} className="flex items-center gap-2">
            {i > 0 && <span className="text-navy-600">/</span>}
            <span
              className={
                i === breadcrumbs.length - 1
                  ? 'text-slate-200 font-medium'
                  : 'text-slate-500'
              }
            >
              {crumb}
            </span>
          </span>
        ))}
      </nav>

      {/* Right section */}
      <div className="flex items-center gap-4">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            id="global-search"
            type="text"
            placeholder="Search..."
            className="h-9 w-56 pl-9 pr-4 rounded-lg bg-navy-800/50 border border-navy-600/30 text-sm text-slate-300 placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-brand-500/40 focus:border-brand-500/40 transition-all"
          />
        </div>

        {/* Notifications */}
        <button className="relative p-2 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-navy-700/50 transition-all">
          <Bell className="w-5 h-5" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-brand-500" />
        </button>

        {/* User menu */}
        <div className="relative" ref={menuRef}>
          <button
            id="user-menu-trigger"
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-navy-700/50 transition-all"
          >
            <div className="w-8 h-8 rounded-full bg-brand-500/20 flex items-center justify-center">
              <User className="w-4 h-4 text-brand-400" />
            </div>
            <span className="text-sm text-slate-300 font-medium">admin</span>
          </button>

          {showUserMenu && (
            <div className="absolute right-0 top-full mt-2 w-48 py-2 glass-card animate-fade-in">
              <button
                onClick={() => {
                  removeToken();
                  router.push('/login');
                }}
                className="w-full text-left px-4 py-2 text-sm text-slate-300 hover:text-red-400 hover:bg-red-500/10 transition-all"
              >
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
