import React, { useState, useEffect } from 'react';
import { ExternalLink, PieChart } from 'lucide-react';

export default function DsaProgressRail({ studentProfile, onNavigateTab }) {
  // Synced LeetCode Profile Data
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

  const displayUser = leetcodeData?.username || localStorage.getItem('examprep_leetcode_user') || 'Adesh_21';

  // Problem counts for Pie / Donut Chart
  const easyCount = Number(leetcodeData?.easy_solved || 0);
  const medCount = Number(leetcodeData?.medium_solved || 0);
  const hardCount = Number(leetcodeData?.hard_solved || 0);
  const totalSolved = Number(leetcodeData?.total_solved || (easyCount + medCount + hardCount));

  // Proportions
  const easyPct = totalSolved > 0 ? Math.round((easyCount / totalSolved) * 100) : 0;
  const medPct = totalSolved > 0 ? Math.round((medCount / totalSolved) * 100) : 0;
  const hardPct = totalSolved > 0 ? Math.max(0, 100 - easyPct - medPct) : 0;

  // Circumference for r=34 is 2 * PI * 34 = 213.628
  const C = 213.628;
  const easyLen = totalSolved > 0 ? (easyCount / totalSolved) * C : 0;
  const medLen = totalSolved > 0 ? (medCount / totalSolved) * C : 0;
  const hardLen = totalSolved > 0 ? (hardCount / totalSolved) * C : 0;

  const easyOffset = 0;
  const medOffset = -easyLen;
  const hardOffset = -(easyLen + medLen);

  return (
    <aside className="w-80 bg-white border-l border-gray-200/80 p-4 flex flex-col gap-4 shrink-0 h-screen sticky top-0 overflow-y-auto scrollbar-thin">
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

      {/* 1. LeetCode Profile Live Snapshot Card */}
      {leetcodeData ? (
        <div className="p-4 rounded-2xl bg-[#0C3B2E] text-white shadow-md border border-[#6D9773]/30 shrink-0">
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
        <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200/80 text-center shrink-0">
          <p className="text-xs font-extrabold text-amber-950">No LeetCode Profile Linked</p>
          <p className="text-[10px] text-amber-800 font-medium mt-1">
            Enter your LeetCode handle in the main panel to sync your live solved stats here.
          </p>
        </div>
      )}

      {/* 2. Solved Breakdown Pie / Donut Chart (E, M, H) */}
      <div className="p-4 rounded-2xl bg-white border border-gray-200/80 shadow-xs space-y-3 shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <PieChart className="w-3.5 h-3.5 text-gray-500" />
            <h4 className="text-xs font-black text-gray-900 tracking-tight">
              Difficulty Split
            </h4>
          </div>
          <span className="text-[10px] font-bold text-gray-400">
            {totalSolved} Solved
          </span>
        </div>

        {/* Circular Donut Diagram with E, M, H */}
        <div className="relative flex items-center justify-center py-2">
          <svg className="w-32 h-32 -rotate-90" viewBox="0 0 100 100">
            {/* Background ring */}
            <circle
              cx="50"
              cy="50"
              r="34"
              fill="none"
              stroke="#F3F4F6"
              strokeWidth="11"
            />
            {totalSolved > 0 ? (
              <>
                {/* Easy Slice (E) */}
                {easyLen > 0 && (
                  <circle
                    cx="50"
                    cy="50"
                    r="34"
                    fill="none"
                    stroke="#10B981"
                    strokeWidth="11"
                    strokeDasharray={`${easyLen} ${C}`}
                    strokeDashoffset={easyOffset}
                  />
                )}
                {/* Medium Slice (M) */}
                {medLen > 0 && (
                  <circle
                    cx="50"
                    cy="50"
                    r="34"
                    fill="none"
                    stroke="#FFBA00"
                    strokeWidth="11"
                    strokeDasharray={`${medLen} ${C}`}
                    strokeDashoffset={medOffset}
                  />
                )}
                {/* Hard Slice (H) */}
                {hardLen > 0 && (
                  <circle
                    cx="50"
                    cy="50"
                    r="34"
                    fill="none"
                    stroke="#EF4444"
                    strokeWidth="11"
                    strokeDasharray={`${hardLen} ${C}`}
                    strokeDashoffset={hardOffset}
                  />
                )}
              </>
            ) : null}
          </svg>

          {/* Center stats */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
            <span className="text-xl font-black text-gray-950 leading-none">
              {totalSolved}
            </span>
            <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mt-0.5">
              Solved
            </span>
          </div>
        </div>

        {/* Legend: E, M, H matching the hand-drawn breakdown */}
        <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-gray-100 text-center">
          <div className="p-1.5 rounded-xl bg-emerald-50/70 border border-emerald-100">
            <div className="flex items-center justify-center gap-1 mb-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span className="text-[10px] font-black text-emerald-900">E</span>
            </div>
            <span className="text-xs font-black text-emerald-700 block">{easyCount}</span>
            <span className="text-[9px] font-semibold text-emerald-600/80">{easyPct}%</span>
          </div>

          <div className="p-1.5 rounded-xl bg-amber-50/70 border border-amber-100">
            <div className="flex items-center justify-center gap-1 mb-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
              <span className="text-[10px] font-black text-amber-900">M</span>
            </div>
            <span className="text-xs font-black text-amber-700 block">{medCount}</span>
            <span className="text-[9px] font-semibold text-amber-600/80">{medPct}%</span>
          </div>

          <div className="p-1.5 rounded-xl bg-rose-50/70 border border-rose-100">
            <div className="flex items-center justify-center gap-1 mb-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
              <span className="text-[10px] font-black text-rose-900">H</span>
            </div>
            <span className="text-xs font-black text-rose-700 block">{hardCount}</span>
            <span className="text-[9px] font-semibold text-rose-600/80">{hardPct}%</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
