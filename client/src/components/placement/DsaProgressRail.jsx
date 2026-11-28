import React, { useState, useEffect, useMemo } from 'react';
import { 
  Trophy, 
  CheckCircle2, 
  Target, 
  Sparkles, 
  ExternalLink, 
  BarChart3, 
  Code2, 
  Tag
} from 'lucide-react';

const TOTAL_LEETCODE = 4095;
const TOTAL_EASY = 974;
const TOTAL_MEDIUM = 2135;
const TOTAL_HARD = 986;

const POPULAR_LEETCODE_TOPICS = [
  { name: 'Array', total: 2273 },
  { name: 'String', total: 895 },
  { name: 'Hash Table', total: 843 },
  { name: 'Math', total: 710 },
  { name: 'Dynamic Programming', total: 684 },
  { name: 'Sorting', total: 540 },
  { name: 'Greedy', total: 483 },
  { name: 'Binary Search', total: 356 },
  { name: 'Depth-First Search', total: 349 },
  { name: 'Database', total: 310 },
  { name: 'Matrix', total: 285 },
  { name: 'Tree', total: 270 },
  { name: 'Two Pointers', total: 263 },
  { name: 'Graph Theory', total: 190 },
  { name: 'Stack', total: 182 },
  { name: 'Sliding Window', total: 175 }
];

export default function DsaProgressRail({ studentProfile, onNavigateTab }) {
  // Solved LeetCode Question IDs from localStorage (4,095 catalog)
  const [solvedIds, setSolvedIds] = useState(() => {
    try {
      const saved = localStorage.getItem('examprep_leetcode_all_solved');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return [1, 2, 3, 20, 21, 53, 70, 121, 141, 206, 226]; // Initial sample
  });

  // Synced LeetCode Profile Data (e.g. @student_coder)
  const [leetcodeData, setLeetcodeData] = useState(() => {
    try {
      const saved = localStorage.getItem('examprep_leetcode_data');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return null;
  });

  // Problem metadata map: id -> { difficulty, tags }
  const [problemMap, setProblemMap] = useState(null);

  // Load problem metadata for accurate difficulty & topic mapping
  useEffect(() => {
    let isMounted = true;
    fetch('/data/leetcode_4095.json')
      .then(res => res.json())
      .then(data => {
        if (!isMounted) return;
        const map = new Map();
        data.forEach(p => {
          map.set(Number(p.id), {
            difficulty: p.difficulty,
            tags: p.tags || []
          });
        });
        setProblemMap(map);
      })
      .catch(err => {
        console.warn('Could not load /data/leetcode_4095.json for rail:', err);
      });

    return () => { isMounted = false; };
  }, []);

  // Listen for storage events or updates when user checks problems in LeetCode Tab
  useEffect(() => {
    const handleStorageUpdate = () => {
      try {
        const savedLCAll = localStorage.getItem('examprep_leetcode_all_solved');
        if (savedLCAll) setSolvedIds(JSON.parse(savedLCAll));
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

  // Calculate difficulty counts from solved questions
  const { solvedEasy, solvedMedium, solvedHard, topicSolvedCounts } = useMemo(() => {
    let easy = 0;
    let med = 0;
    let hard = 0;
    const tagCounts = {};

    if (problemMap) {
      solvedIds.forEach(id => {
        const info = problemMap.get(Number(id));
        if (info) {
          if (info.difficulty === 'Easy') easy++;
          else if (info.difficulty === 'Medium') med++;
          else if (info.difficulty === 'Hard') hard++;

          info.tags.forEach(t => {
            tagCounts[t] = (tagCounts[t] || 0) + 1;
          });
        }
      });
    }

    // Merge with synced live LeetCode handle counts if available and higher
    if (leetcodeData) {
      easy = Math.max(easy, leetcodeData.easy_solved || 0);
      med = Math.max(med, leetcodeData.medium_solved || 0);
      hard = Math.max(hard, leetcodeData.hard_solved || 0);
    }

    return {
      solvedEasy: easy,
      solvedMedium: med,
      solvedHard: hard,
      topicSolvedCounts: tagCounts
    };
  }, [solvedIds, problemMap, leetcodeData]);

  // Overall LeetCode Progress
  const totalCovered = Math.max(solvedIds.length, (solvedEasy + solvedMedium + solvedHard));
  const totalRemainder = Math.max(TOTAL_LEETCODE - totalCovered, 0);
  const overallPercent = Math.min(Math.round((totalCovered / TOTAL_LEETCODE) * 100), 100);

  const easyRemainder = Math.max(TOTAL_EASY - solvedEasy, 0);
  const mediumRemainder = Math.max(TOTAL_MEDIUM - solvedMedium, 0);
  const hardRemainder = Math.max(TOTAL_HARD - solvedHard, 0);

  const easyPct = Math.round((solvedEasy / TOTAL_EASY) * 100);
  const mediumPct = Math.round((solvedMedium / TOTAL_MEDIUM) * 100);
  const hardPct = Math.round((solvedHard / TOTAL_HARD) * 100);

  return (
    <aside className="w-84 bg-[#0E1710] border-l border-[#2B4830] p-4 flex flex-col gap-4 shrink-0 h-screen sticky top-0 overflow-y-auto scrollbar-thin text-white">
      
      {/* 1. Header: LeetCode Practice Tracker */}
      <div className="pb-3 border-b border-[#2B4830]/70 shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#3D4C28] border border-[#5A7339] flex items-center justify-center text-[#FEF08A] font-black shadow-xs">
              ⚡
            </div>
            <div>
              <h3 className="font-black text-white text-xs tracking-tight font-orbitron">
                LeetCode Practice Tracker
              </h3>
              <p className="text-[10px] text-[#A7CCA9] font-semibold">
                Questions Covered &amp; Remainder (4,095 Qs)
              </p>
            </div>
          </div>

          <span className="px-2 py-0.5 rounded-full bg-[#203923] text-[#FDE047] text-[10px] font-black border border-[#3E6645] font-mono">
            {overallPercent}% Complete
          </span>
        </div>
      </div>

      {/* 2. Top Metric Cards: Questions Covered Till Date & Questions Remainder (WCAG AAA High Contrast) */}
      <div className="grid grid-cols-2 gap-2.5 shrink-0">
        {/* Covered Till Date */}
        <div className="p-3.5 rounded-2xl bg-[#132617] border border-[#2B4B2F] relative overflow-hidden shadow-sm">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] font-black uppercase tracking-wider text-[#86EFAC] font-mono">
              Covered
            </span>
            <CheckCircle2 className="w-3.5 h-3.5 text-[#86EFAC]" />
          </div>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className="text-2xl font-black text-white tracking-tight">
              {totalCovered}
            </span>
            <span className="text-[11px] font-bold text-[#A7CCA9]">
              / {TOTAL_LEETCODE}
            </span>
          </div>
          <p className="text-[10px] font-semibold text-[#9EC4A2] mt-1">
            Solved till date
          </p>
        </div>

        {/* Remainder Left */}
        <div className="p-3.5 rounded-2xl bg-[#242111] border border-[#4E441D] relative overflow-hidden shadow-sm">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] font-black uppercase tracking-wider text-[#FDE047] font-mono">
              Remainder
            </span>
            <Target className="w-3.5 h-3.5 text-[#FDE047]" />
          </div>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className="text-2xl font-black text-[#FEF08A] tracking-tight">
              {totalRemainder}
            </span>
            <span className="text-[11px] font-bold text-[#E2D58E]">
              Left
            </span>
          </div>
          <p className="text-[10px] font-semibold text-[#D9CE92] mt-1">
            To clear library
          </p>
        </div>
      </div>

      {/* 3. Overall LeetCode Completion Bar */}
      <div className="p-3.5 rounded-2xl bg-[#162719] border border-[#2B4830] shrink-0">
        <div className="flex items-center justify-between text-xs mb-1.5 font-bold">
          <span className="text-white text-[11px] font-bold">LeetCode Library Completion</span>
          <span className="text-[#FDE047] font-black">{totalCovered} of {TOTAL_LEETCODE} Solved</span>
        </div>
        <div className="w-full h-2.5 bg-[#0B150D] border border-[#223B26] rounded-full overflow-hidden">
          <div 
            className="h-full bg-gradient-to-r from-[#D4AF37] to-[#FACC15] rounded-full transition-all duration-500"
            style={{ width: `${Math.max(overallPercent, 0.5)}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-[10px] text-[#A7CCA9] font-semibold mt-2">
          <span>{overallPercent}% finished</span>
          <span className="text-[#C5DCC7]">{totalRemainder} questions to go</span>
        </div>
      </div>

      {/* 4. Question Difficulty Breakdown: EASY, MEDIUM, HARD (WCAG AAA High Contrast) */}
      <div className="space-y-3 shrink-0">
        <div className="flex items-center justify-between px-0.5">
          <h4 className="text-[11px] font-black uppercase tracking-wider text-[#86EFAC] flex items-center gap-1.5 font-mono">
            <BarChart3 className="w-3.5 h-3.5 text-[#86EFAC]" />
            <span>Difficulty Breakdown</span>
          </h4>
          <span className="text-[10px] font-bold text-[#A7CCA9]">
            Solved • Left
          </span>
        </div>

        {/* EASY CARD */}
        <div className="p-3 rounded-2xl bg-[#132617] border border-[#274B2A] space-y-2 hover:border-[#3D6644] transition-colors">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E]" />
              <span className="text-xs font-black text-white">
                Easy Questions
              </span>
            </div>
            <div className="flex items-baseline gap-1 text-xs">
              <span className="font-black text-white text-sm">{solvedEasy}</span>
              <span className="text-[11px] font-bold text-[#86EFAC]">/ {TOTAL_EASY}</span>
              <span className="text-[10px] font-bold text-[#A7CCA9] ml-1">
                ({easyRemainder} left)
              </span>
            </div>
          </div>
          
          <div className="w-full h-2 bg-[#0B150D] border border-[#203D25] rounded-full overflow-hidden">
            <div 
              className="h-full bg-[#22C55E] rounded-full transition-all duration-300"
              style={{ width: `${easyPct}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[10px] font-bold text-[#A7CCA9]">
            <span>Fundamentals &amp; Syntax</span>
            <span className="font-black text-[#86EFAC]">{easyPct}% covered</span>
          </div>
        </div>

        {/* MEDIUM CARD */}
        <div className="p-3 rounded-2xl bg-[#222313] border border-[#49471E] space-y-2 hover:border-[#6B6528] transition-colors">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" />
              <span className="text-xs font-black text-white">
                Medium Questions
              </span>
            </div>
            <div className="flex items-baseline gap-1 text-xs">
              <span className="font-black text-white text-sm">{solvedMedium}</span>
              <span className="text-[11px] font-bold text-[#FDE047]">/ {TOTAL_MEDIUM}</span>
              <span className="text-[10px] font-bold text-[#D9CE92] ml-1">
                ({mediumRemainder} left)
              </span>
            </div>
          </div>
          
          <div className="w-full h-2 bg-[#0B150D] border border-[#3C3A1A] rounded-full overflow-hidden">
            <div 
              className="h-full bg-[#F59E0B] rounded-full transition-all duration-300"
              style={{ width: `${mediumPct}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[10px] font-bold text-[#D9CE92]">
            <span>Interview Core &amp; Patterns</span>
            <span className="font-black text-[#FDE047]">{mediumPct}% covered</span>
          </div>
        </div>

        {/* HARD CARD */}
        <div className="p-3 rounded-2xl bg-[#271517] border border-[#52252A] space-y-2 hover:border-[#73353C] transition-colors">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#EF4444]" />
              <span className="text-xs font-black text-white">
                Hard Questions
              </span>
            </div>
            <div className="flex items-baseline gap-1 text-xs">
              <span className="font-black text-white text-sm">{solvedHard}</span>
              <span className="text-[11px] font-bold text-[#FCA5A5]">/ {TOTAL_HARD}</span>
              <span className="text-[10px] font-bold text-[#E7B8B8] ml-1">
                ({hardRemainder} left)
              </span>
            </div>
          </div>
          
          <div className="w-full h-2 bg-[#0B150D] border border-[#441C21] rounded-full overflow-hidden">
            <div 
              className="h-full bg-[#EF4444] rounded-full transition-all duration-300"
              style={{ width: `${hardPct}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[10px] font-bold text-[#E7B8B8]">
            <span>Top Product Companies</span>
            <span className="font-black text-[#FCA5A5]">{hardPct}% covered</span>
          </div>
        </div>
      </div>

      {/* 5. LeetCode Profile Live Snapshot */}
      {leetcodeData ? (
        <div className="p-3.5 rounded-2xl bg-[#132216] border border-[#2A4830] text-white shrink-0 shadow-md">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#FFA116]/20 border border-[#FFA116]/40 flex items-center justify-center font-black text-[#FFA116] text-xs">
                ⚡
              </div>
              <div>
                <span className="text-xs font-black text-white block leading-tight">
                  @{leetcodeData.username}
                </span>
                <span className="text-[10px] text-[#A7CCA9] font-medium">
                  Rank #{Number(leetcodeData.ranking || 120000).toLocaleString()}
                </span>
              </div>
            </div>
            <a
              href={leetcodeData.profile_url}
              target="_blank"
              rel="noopener noreferrer"
              className="p-1.5 rounded-lg bg-[#1C3220] hover:bg-[#25442B] text-[#C5DCC7] hover:text-white transition-colors"
              title="Open LeetCode Profile"
            >
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          <div className="grid grid-cols-3 gap-1.5 text-center pt-2 border-t border-[#2B4830]/80 text-xs">
            <div className="bg-[#0E1A11] border border-[#233B27] rounded-xl p-1.5">
              <span className="text-[9px] uppercase font-bold text-[#86EFAC] block">Easy</span>
              <span className="font-black text-white">{leetcodeData.easy_solved || 0}</span>
            </div>
            <div className="bg-[#0E1A11] border border-[#233B27] rounded-xl p-1.5">
              <span className="text-[9px] uppercase font-bold text-[#FDE047] block">Med</span>
              <span className="font-black text-white">{leetcodeData.medium_solved || 0}</span>
            </div>
            <div className="bg-[#0E1A11] border border-[#233B27] rounded-xl p-1.5">
              <span className="text-[9px] uppercase font-bold text-[#FCA5A5] block">Hard</span>
              <span className="font-black text-white">{leetcodeData.hard_solved || 0}</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-3 rounded-2xl bg-[#1E2514] border border-[#484E25] shrink-0 text-center">
          <p className="text-xs font-extrabold text-[#FEF08A]">Link Your LeetCode Account</p>
          <p className="text-[10px] text-[#D9CE92] font-medium mt-0.5">
            Sync total solved counts from LeetCode directly into this panel.
          </p>
        </div>
      )}

      {/* 6. Topic-Wise Coverage Mini Checklist */}
      <div className="space-y-2 pt-2 border-t border-[#2B4830]/70 flex-1">
        <h4 className="text-[11px] font-black uppercase tracking-wider text-[#86EFAC] px-0.5 flex items-center gap-1.5 font-mono">
          <Tag className="w-3.5 h-3.5 text-[#86EFAC]" />
          <span>Topic-Wise Coverage</span>
        </h4>

        <div className="space-y-1.5 overflow-y-auto max-h-56 pr-1 scrollbar-thin">
          {POPULAR_LEETCODE_TOPICS.map((topic) => {
            const solved = topicSolvedCounts[topic.name] || 0;
            const pct = Math.round((solved / topic.total) * 100);

            return (
              <div 
                key={topic.name}
                className="p-2 rounded-xl bg-[#132417] hover:bg-[#182C1D] border border-[#25422A] transition-colors flex items-center justify-between text-xs"
              >
                <div className="min-w-0 flex-1 pr-2">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-white text-[11px] truncate">
                      {topic.name}
                    </span>
                  </div>
                  <div className="w-full h-1 bg-[#0B150D] rounded-full mt-1.5 overflow-hidden">
                    <div 
                      className={`h-full rounded-full transition-all ${
                        pct === 100 ? 'bg-emerald-500' : pct > 0 ? 'bg-[#FDE047]' : 'bg-transparent'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <span className="text-[10px] font-black text-[#A7CCA9] shrink-0 font-mono">
                  {solved}/{topic.total}
                </span>
              </div>
            );
          })}
        </div>
      </div>

    </aside>
  );
}
