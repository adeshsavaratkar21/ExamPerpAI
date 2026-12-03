import React, { useState, useEffect, useMemo } from 'react';
import {
  ExternalLink,
  PieChart,
  Bell,
  RotateCcw,
  Plus,
  Trash2,
  CheckCircle2,
  Clock
} from 'lucide-react';
import {
  REVISION_DAYS_THRESHOLD,
  getSolvedLog,
  recordProblemSolved,
  markProblemRevised,
  removeProblemFromLog,
  getDaysSinceRevision,
  isDueForRevision
} from '../../utils/dsaRevisionTracker';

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

  const [solvedLog, setSolvedLog] = useState(() => getSolvedLog());
  const [revisionFilter, setRevisionFilter] = useState('due');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newTopic, setNewTopic] = useState('');
  const [newDifficulty, setNewDifficulty] = useState('Medium');
  const [newDate, setNewDate] = useState(() => new Date().toISOString().slice(0, 10));

  useEffect(() => {
    const handleStorageUpdate = () => {
      try {
        const savedLC = localStorage.getItem('examprep_leetcode_data');
        if (savedLC) setLeetcodeData(JSON.parse(savedLC));
      } catch (e) {
        console.error(e);
      }
      setSolvedLog(getSolvedLog());
    };

    window.addEventListener('storage', handleStorageUpdate);
    window.addEventListener('examprep_dsa_solved_changed', handleStorageUpdate);
    window.addEventListener('examprep_dsa_log_changed', handleStorageUpdate);
    const interval = setInterval(handleStorageUpdate, 2000);

    return () => {
      window.removeEventListener('storage', handleStorageUpdate);
      window.removeEventListener('examprep_dsa_solved_changed', handleStorageUpdate);
      window.removeEventListener('examprep_dsa_log_changed', handleStorageUpdate);
      clearInterval(interval);
    };
  }, []);

  const sortedLog = useMemo(() => {
    return [...solvedLog].sort((a, b) => getDaysSinceRevision(b) - getDaysSinceRevision(a));
  }, [solvedLog]);

  const dueQuestions = useMemo(() => {
    return sortedLog.filter((item) => isDueForRevision(item, REVISION_DAYS_THRESHOLD));
  }, [sortedLog]);

  const displayedQuestions = revisionFilter === 'due' ? dueQuestions : sortedLog;

  const handleAddTrackedQuestion = (e) => {
    e.preventDefault();
    const cleanTitle = newTitle.trim();
    if (!cleanTitle) return;

    const solvedIso = newDate
      ? new Date(`${newDate}T12:00:00`).toISOString()
      : new Date().toISOString();

    recordProblemSolved({
      key: `manual_${Date.now()}`,
      id: `manual_${Date.now()}`,
      title: cleanTitle,
      difficulty: newDifficulty,
      topic: newTopic.trim() || 'DSA Concept',
      source: 'Manual',
      solvedAt: solvedIso
    });

    setNewTitle('');
    setNewTopic('');
    setNewDifficulty('Medium');
    setNewDate(new Date().toISOString().slice(0, 10));
    setShowAddForm(false);
  };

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

      {/* 1-Week Concept Revision Tracker */}
      <div className="rounded-2xl bg-white border border-gray-200/80 p-3.5 shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <div className={`w-6 h-6 rounded-lg flex items-center justify-center ${dueQuestions.length > 0 ? 'bg-amber-100 text-amber-700' : 'bg-emerald-50 text-emerald-700'}`}>
              <Bell className="w-3.5 h-3.5" />
            </div>
            <div>
              <span className="text-xs font-black text-gray-900 block leading-tight">1-Week Revision</span>
              <span className="text-[10px] font-semibold text-gray-400 block">Solved 7+ days ago</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {dueQuestions.length > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-amber-100 border border-amber-300 text-amber-900 text-[10px] font-black">
                {dueQuestions.length} Due
              </span>
            )}
            <button
              type="button"
              onClick={() => setShowAddForm(prev => !prev)}
              className="p-1 rounded-lg bg-[#0C3B2E] hover:bg-[#092b21] text-[#FFBA00] transition-colors"
              title="Track solved question"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Notification Alert Strip when 1-week+ questions await revision */}
        {dueQuestions.length > 0 && (
          <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200/90 flex items-start gap-2">
            <Clock className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
            <p className="text-[11px] font-bold text-amber-900 leading-snug">
              {dueQuestions.length} {dueQuestions.length === 1 ? 'question was' : 'questions were'} solved 1+ week ago. Re-solve to lock in the concept.
            </p>
          </div>
        )}

        {/* Quick Add Form */}
        {showAddForm && (
          <form onSubmit={handleAddTrackedQuestion} className="p-2.5 rounded-xl bg-gray-50 border border-gray-200 space-y-2">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Question title (e.g., LRU Cache)"
              required
              className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-[#0C3B2E]"
            />
            <input
              type="text"
              value={newTopic}
              onChange={(e) => setNewTopic(e.target.value)}
              placeholder="Concept / Topic (e.g., Design / HashMap)"
              className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-[#0C3B2E]"
            />
            <div className="grid grid-cols-2 gap-1.5">
              <select
                value={newDifficulty}
                onChange={(e) => setNewDifficulty(e.target.value)}
                className="px-2 py-1.5 text-[11px] font-bold bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-[#0C3B2E]"
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
              <input
                type="date"
                value={newDate}
                max={new Date().toISOString().slice(0, 10)}
                onChange={(e) => setNewDate(e.target.value)}
                className="px-2 py-1.5 text-[11px] font-bold bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-[#0C3B2E]"
              />
            </div>
            <div className="flex items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-2.5 py-1 text-[11px] font-bold text-gray-500 hover:text-gray-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3 py-1 rounded-lg bg-[#0C3B2E] text-white text-[11px] font-black hover:bg-[#092b21]"
              >
                Save
              </button>
            </div>
          </form>
        )}

        {/* Filter Tabs */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-gray-100">
          <button
            type="button"
            onClick={() => setRevisionFilter('due')}
            className={`py-1 rounded-lg text-[11px] font-black transition-all ${
              revisionFilter === 'due'
                ? 'bg-white text-gray-900 shadow-xs'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            Due 1W+ ({dueQuestions.length})
          </button>
          <button
            type="button"
            onClick={() => setRevisionFilter('all')}
            className={`py-1 rounded-lg text-[11px] font-black transition-all ${
              revisionFilter === 'all'
                ? 'bg-white text-gray-900 shadow-xs'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            All Tracked ({solvedLog.length})
          </button>
        </div>

        {/* Question List */}
        {displayedQuestions.length === 0 ? (
          <div className="py-5 px-3 text-center rounded-xl bg-gray-50/70 border border-dashed border-gray-200">
            <CheckCircle2 className="w-5 h-5 text-emerald-500 mx-auto mb-1.5" />
            <p className="text-xs font-bold text-gray-700">
              {revisionFilter === 'due' ? 'No concepts overdue for revision' : 'No solved questions logged yet'}
            </p>
            <p className="text-[10px] font-medium text-gray-400 mt-0.5">
              {revisionFilter === 'due'
                ? 'Check off problems in the sheet or view All Tracked.'
                : 'Mark problems solved in LeetCode / Striver Sheet or click + above.'}
            </p>
            {revisionFilter === 'due' && sortedLog.length > 0 && (
              <button
                type="button"
                onClick={() => setRevisionFilter('all')}
                className="mt-2 text-[11px] font-black text-[#0C3B2E] hover:underline"
              >
                View all {sortedLog.length} tracked
              </button>
            )}
          </div>
        ) : (
          <div className="max-h-80 overflow-y-auto space-y-2 pr-0.5 scrollbar-thin">
            {displayedQuestions.map((item) => {
              const daysAgo = getDaysSinceRevision(item);
              const due = isDueForRevision(item, REVISION_DAYS_THRESHOLD);
              const diffColor =
                item.difficulty === 'Easy'
                  ? 'bg-emerald-100 text-emerald-800'
                  : item.difficulty === 'Hard'
                  ? 'bg-rose-100 text-rose-800'
                  : 'bg-amber-100 text-amber-900';

              return (
                <div
                  key={item.key}
                  className={`p-2.5 rounded-xl border transition-colors ${
                    due
                      ? 'bg-amber-50/50 border-amber-200'
                      : 'bg-gray-50/50 border-gray-200/70'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    {item.url ? (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-extrabold text-gray-900 hover:text-[#0C3B2E] leading-snug flex items-start gap-1 group"
                      >
                        <span className="line-clamp-2">{item.title}</span>
                        <ExternalLink className="w-3 h-3 shrink-0 mt-0.5 text-gray-400 group-hover:text-[#0C3B2E]" />
                      </a>
                    ) : (
                      <span className="text-xs font-extrabold text-gray-900 leading-snug line-clamp-2">
                        {item.title}
                      </span>
                    )}

                    <span
                      className={`px-1.5 py-0.5 rounded-md text-[10px] font-black shrink-0 ${
                        due
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-gray-200/80 text-gray-700'
                      }`}
                      title={`Last solved or revised ${daysAgo} day(s) ago`}
                    >
                      {daysAgo === 0 ? 'Today' : `${daysAgo}d ago`}
                    </span>
                  </div>

                  <div className="flex items-center flex-wrap gap-1.5 mt-1.5">
                    <span className={`px-1.5 py-0.5 rounded-md text-[9px] font-black ${diffColor}`}>
                      {item.difficulty || 'Medium'}
                    </span>
                    {item.topic && (
                      <span className="text-[10px] font-semibold text-gray-500 truncate max-w-[140px]">
                        {item.topic}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 mt-2 pt-1.5 border-t border-gray-200/60">
                    <button
                      type="button"
                      onClick={() => markProblemRevised(item.key)}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-black transition-colors ${
                        due
                          ? 'bg-[#0C3B2E] text-white hover:bg-[#092b21]'
                          : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Mark Revised</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => removeProblemFromLog(item.key)}
                      className="p-1 rounded-md text-gray-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                      title="Remove from tracker"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}
