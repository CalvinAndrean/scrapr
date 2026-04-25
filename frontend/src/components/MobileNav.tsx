'use client';

import { useAuth } from './AuthContext';
import { LogOut } from 'lucide-react';

export default function MobileNav() {
  const { logout } = useAuth();

  return (
    <nav className="fixed bottom-4 left-4 right-4 md:hidden z-40">
      <div className="bg-card/80 backdrop-blur border border-border rounded-xl shadow-lg px-4 py-3 flex items-center justify-between">
        <button
          onClick={() => window.location.href = '/'}
          className="text-primary font-bold text-lg"
          aria-label="Dashboard"
        >
          Scrapr
        </button>
        <button
          onClick={logout}
          className="p-2 rounded-full hover:bg-destructive/10 text-destructive transition-colors"
          aria-label="Logout"
        >
          <LogOut className="w-5 h-5" />
        </button>
      </div>
    </nav>
  );
}
