'use client';

import { useAuth } from './AuthContext';
import { LogOut } from 'lucide-react';

export default function Navbar() {
  const { user, logout } = useAuth();

  const initials = (user?.name ?? user?.email ?? 'U').charAt(0).toUpperCase();

  return (
    <nav className="fixed top-4 left-4 right-4 z-50">
      <div className="max-w-7xl mx-auto">
        <div className="h-16 px-6 md:px-8 rounded-2xl bg-surface/80 backdrop-blur border border-custom flex items-center justify-between">
          {/* Logo */}
          <div 
            className="flex items-center gap-1 cursor-pointer" 
            onClick={() => window.location.href = '/'}
          >
            <span className="font-syne text-2xl font-bold tracking-tight">
              Scrap<span className="text-cyan">r</span>
            </span>
          </div>

          {/* Right: user & logout */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-cyan flex items-center justify-center text-black font-bold">
                {initials}
              </div>
              <span className="hidden md:inline text-sm text-muted">{user?.name || user?.email}</span>
            </div>
            <button
              onClick={logout}
              className="p-2 rounded-lg hover:bg-destructive/10 text-destructive transition-colors"
              title="Logout"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
