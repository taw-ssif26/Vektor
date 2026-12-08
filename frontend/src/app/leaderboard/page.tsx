'use client';

import { PublicFooter, PublicNavbar } from '@/components/Shells';
import { LeaderboardView } from '@/components/LeaderboardView';

export default function PublicLeaderboardPage() {
  return (
    <div className="min-h-screen flex flex-col tech-grid-bg">
      <PublicNavbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-12">
        <LeaderboardView />
      </main>
      <PublicFooter />
    </div>
  );
}
