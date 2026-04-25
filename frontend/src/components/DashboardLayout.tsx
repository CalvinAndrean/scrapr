'use client';

import { useAuth } from './AuthContext';
import { useEffect } from 'react';
import Navbar from './Navbar';
import MobileNav from './MobileNav';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && !user) {
      // Use window.location for SSR-safe redirect
      window.location.href = '/login';
    }
  }, [loading, user]);

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-lg">Loading...</p>
      </div>
    );
  }

  return (
    <>
      <Navbar />
      <MobileNav />
      <div className="pt-16 pb-20 md:pb-0 min-h-screen">
        {children}
      </div>
    </>
  );
}
