'use client';

import { useRouter } from 'next/navigation';

export default function Sidebar() {
  const router = useRouter();

  return (
    <aside className="hidden md:fixed md:inset-y-16 md:left-0 md:bottom-0 md:flex md:flex-col z-30 w-64 bg-surface border-r border-custom">
      <div className="flex flex-col h-full p-4">
        {/* Brand only; no user card */}
        <div className="mb-4">
          <h1 className="text-2xl font-bold text-primary tracking-tight cursor-pointer" onClick={() => router.push('/')}>
            Scrap<span className="text-cyan">r</span>
          </h1>
        </div>
        {/* Spacer to push any future nav items to bottom if needed */}
        <div className="flex-1" />
      </div>
    </aside>
  );
}
