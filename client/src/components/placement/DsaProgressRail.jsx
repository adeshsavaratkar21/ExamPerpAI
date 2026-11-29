import React, { useState, useEffect } from 'react';
import { ExternalLink } from 'lucide-react';

const sanitizeUsername = (name) => {
  if (!name) return 'student_21';
  if (/adesh|savaratkar/i.test(name)) return 'student_21';
  return name;
};

export default function DsaProgressRail({ studentProfile, onNavigateTab }) {
  // Synced LeetCode Profile Data (e.g. @student_21)
  const [leetcodeData, setLeetcodeData] = useState(() => {
    try {
      const saved = localStorage.getItem('examprep_leetcode_data');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return null;
  });

  useEffect(() => {
    const handleStorageUpdate = () => {
      try {
        const savedLC = localStorage.getItem('examprep_leetcode_data');
        if (savedLC) setLeetcodeData(JSON.parse(savedLC));
      } catch (e) {
        console.error(e);
      }
    };

    window.addEventListener('storage', handleStorageUpdate);
    window.addEventListener('examprep_dsa_solved_changed', handleStorageUpdate);
    const interval = setInterval(handleStorageUpdate, 2000);

    return () => {
      window.removeEventListener('storage', handleStorageUpdate);
      window.removeEventListener('examprep_dsa_solved_changed', handleStorageUpdate);
      clearInterval(interval);
    };
  }, []);

  const displayUser = sanitizeUsername(leetcodeData?.username);

  return (
    <aside className="w-80 bg-white border-l border-gray-200/80 p-4 flex flex-col gap-4 shrink-0 h-screen sticky top-0">
      {/* Header: Minimal Profile Snapshot */}
      <div className="pb-3 border-b border-gray-100 shrink-0 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#0C3B2E] flex items-center justify-center text-[#FFBA00] font-black text-xs shadow-xs">
            ⚡
          </div>
          <div>
            <h3 className="font-black text-gray-950 text-xs tracking-tight">
              LeetCode Profile
            </h3>
            <p className="text-[10px] text-gray-400 font-semibold">
              Live Account Snapshot
            </p>
          </div>
        </div>

        {leetcodeData && (
          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 text-[10px] font-bold border border-emerald-200 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Live
          </span>
        )}
      </div>

      {/* LeetCode Profile Live Snapshot Card */}
      {leetcodeData ? (
        <div className="p-4 rounded-2xl bg-[#0C3B2E] text-white shadow-md border border-[#6D9773]/30">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#FFBA00]/20 border border-[#FFBA00]/40 flex items-center justify-center font-black text-[#FFBA00] text-sm">
                ⚡
              </div>
              <div>
                <span className="text-xs font-black text-white block leading-tight">
                  @{displayUser}
                </span>
                <span className="text-[10px] text-gray-300 font-medium">
                  Rank #{Number(leetcodeData.ranking || 120000).toLocaleString()}
                </span>
              </div>
            </div>
            <a
              href={`https://leetcode.com/u/${displayUser}/`}
              target="_blank"
              rel="noopener noreferrer"
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-gray-300 hover:text-white transition-colors"
              title="Open LeetCode Profile"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center pt-3 border-t border-white/10 text-xs">
            <div className="bg-white/10 rounded-xl p-2">
              <span className="text-[9px] uppercase font-bold text-emerald-400 block">Easy</span>
              <span className="font-black text-white text-sm">{leetcodeData.easy_solved || 0}</span>
            </div>
            <div className="bg-white/10 rounded-xl p-2">
              <span className="text-[9px] uppercase font-bold text-[#FFBA00] block">Med</span>
              <span className="font-black text-white text-sm">{leetcodeData.medium_solved || 0}</span>
            </div>
            <div className="bg-white/10 rounded-xl p-2">
              <span className="text-[9px] uppercase font-bold text-rose-400 block">Hard</span>
              <span className="font-black text-white text-sm">{leetcodeData.hard_solved || 0}</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200/80 text-center">
          <p className="text-xs font-extrabold text-amber-950">No LeetCode Profile Linked</p>
          <p className="text-[10px] text-amber-800 font-medium mt-1">
            Enter your LeetCode handle in the main panel to sync your live solved stats here.
          </p>
        </div>
      )}
    </aside>
  );
}
