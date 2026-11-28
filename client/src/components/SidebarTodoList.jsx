import React, { useState, useEffect } from 'react';
import { CheckSquare, Plus, Trash2, Check, Sparkles } from 'lucide-react';
import confetti from 'canvas-confetti';
import tacticalAudio from '../utils/tacticalAudio';

const DEFAULT_TASKS = [
  { id: 1, text: "Revise DC Unit 2 Message Passing & Socket IPC", subject: "DC", completed: true },
  { id: 2, text: "Practice 10-Question Daily Chapter Quiz for AISC", subject: "AISC", completed: true },
  { id: 3, text: "Solve 2023 Endsem Lamport Clock numerical", subject: "DC", completed: false },
  { id: 4, text: "Practice DFA State Minimization proofs", subject: "TOC", completed: false }
];

export default function SidebarTodoList() {
  const [tasks, setTasks] = useState(() => {
    try {
      const rawAuth = localStorage.getItem('examprep_auth_user') || sessionStorage.getItem('examprep_auth_user');
      const authUser = (rawAuth && rawAuth !== 'undefined' && rawAuth !== 'null') ? JSON.parse(rawAuth) : null;
      const userKey = authUser?.email ? `examprep_tasks_${authUser.email}` : null;
      const saved = (userKey && localStorage.getItem(userKey)) || localStorage.getItem('examprep_daily_tasks');
      if (saved && saved !== 'undefined' && saved !== 'null') {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {
      console.error('Failed to load daily tasks:', e);
    }
    return DEFAULT_TASKS;
  });

  const [newTaskText, setNewTaskText] = useState('');
  const [newTaskSubject, setNewTaskSubject] = useState('DC');

  // Listen for user login or progress restore
  useEffect(() => {
    const handleSyncTasks = (e) => {
      if (e.detail && Array.isArray(e.detail)) {
        setTasks(e.detail);
      }
    };
    window.addEventListener('examprep_tasks_synced', handleSyncTasks);
    return () => window.removeEventListener('examprep_tasks_synced', handleSyncTasks);
  }, []);

  const saveTasksEverywhere = (nextTasks) => {
    try {
      const authUser = JSON.parse(localStorage.getItem('examprep_auth_user') || sessionStorage.getItem('examprep_auth_user') || '{}');
      if (authUser?.email) {
        localStorage.setItem(`examprep_tasks_${authUser.email}`, JSON.stringify(nextTasks));
      }
      localStorage.setItem('examprep_daily_tasks', JSON.stringify(nextTasks));
      window.dispatchEvent(new CustomEvent('examprep_tasks_changed', { detail: nextTasks }));
    } catch (err) {
      console.error('Error saving tasks:', err);
    }
  };

  const handleToggleTask = (taskId) => {
    tacticalAudio.playTacticalBlip(950);
    setTasks((prev) => {
      const next = prev.map((t) => (t.id === taskId ? { ...t, completed: !t.completed } : t));
      const willBeAllDone = next.length > 0 && next.every((t) => t.completed);
      if (willBeAllDone) {
        tacticalAudio.playMissionVictory();
        confetti({
          particleCount: 50,
          spread: 60,
          origin: { y: 0.6 }
        });
      }
      saveTasksEverywhere(next);
      return next;
    });
  };

  const handleAddTask = (e) => {
    e.preventDefault();
    if (!newTaskText.trim()) return;
    tacticalAudio.playTargetLock();

    const newTask = {
      id: Date.now(),
      text: newTaskText.trim(),
      subject: newTaskSubject,
      completed: false
    };

    const next = [newTask, ...tasks];
    setTasks(next);
    saveTasksEverywhere(next);
    setNewTaskText('');
  };

  const handleDeleteTask = (taskId) => {
    tacticalAudio.playTacticalBlip(600);
    const next = tasks.filter((t) => t.id !== taskId);
    setTasks(next);
    saveTasksEverywhere(next);
  };

  const completedCount = tasks.filter((t) => t.completed).length;

  return (
    <div className="pt-4 border-t border-[#2B4830]/60 flex flex-col min-h-0">
      {/* Header with High-Contrast Typography */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5">
          <CheckSquare className="w-3.5 h-3.5 text-[#86EFAC]" />
          <h4 className="font-extrabold text-[11px] text-white uppercase tracking-wider font-mono">
            Study To-Do
          </h4>
        </div>
        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#1F3A24] text-[#86EFAC] border border-[#325A38] font-mono">
          {completedCount}/{tasks.length} Done
        </span>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-[#0D180F] border border-[#233E28] h-1.5 rounded-full overflow-hidden mb-2.5">
        <div
          className="bg-gradient-to-r from-[#22C55E] to-[#86EFAC] h-full rounded-full transition-all duration-300"
          style={{ width: `${tasks.length > 0 ? (completedCount / tasks.length) * 100 : 0}%` }}
        />
      </div>

      {/* Quick Add Form */}
      <form onSubmit={handleAddTask} className="mb-2.5">
        <div className="flex items-center gap-1">
          <input
            type="text"
            placeholder="New combat task..."
            value={newTaskText}
            onChange={(e) => setNewTaskText(e.target.value)}
            className="flex-1 min-w-0 bg-[#0E1A11] border border-[#2B4830] rounded-lg px-2.5 py-1.5 text-[11px] text-white placeholder-[#789A7E] focus:outline-none focus:border-[#4B5320] focus:ring-1 focus:ring-[#86EFAC]/30 font-medium"
          />
          <select
            value={newTaskSubject}
            onChange={(e) => setNewTaskSubject(e.target.value)}
            className="bg-[#0E1A11] border border-[#2B4830] rounded-lg px-1.5 py-1.5 text-[10px] font-bold text-[#E5C158] focus:outline-none shrink-0"
          >
            <option value="DC">DC</option>
            <option value="TOC">TOC</option>
            <option value="CNS">CNS</option>
            <option value="SE">SE</option>
            <option value="AISC">AISC</option>
            <option value="MDM">MDM</option>
          </select>
          <button
            type="submit"
            disabled={!newTaskText.trim()}
            className="w-7 h-7 rounded-lg bg-[#3D4C28] hover:bg-[#4B5320] border border-[#5A7339] text-[#FEF08A] font-black flex items-center justify-center transition-colors disabled:opacity-40 disabled:cursor-not-allowed shrink-0 shadow-xs"
            title="Add task"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      </form>

      {/* Scrollable Tasks List with High Contrast White Text */}
      <div className="space-y-1.5 overflow-y-auto max-h-48 pr-0.5 scrollbar-thin">
        {tasks.length === 0 ? (
          <p className="text-[10px] text-[#A3C2A7] text-center py-2 font-medium">
            No pending tasks. Add one above!
          </p>
        ) : (
          tasks.map((task) => (
            <div
              key={task.id}
              className={`p-2 rounded-xl border text-left transition-all flex items-start justify-between gap-2 group ${
                task.completed
                  ? 'bg-[#101A12] border-[#1E3321] opacity-85'
                  : 'bg-[#162719] border-[#2C4830] hover:border-[#3E6645] shadow-xs'
              }`}
            >
              <div
                onClick={() => handleToggleTask(task.id)}
                className="flex items-start gap-2 flex-1 min-w-0 cursor-pointer"
              >
                <div
                  className={`w-4 h-4 mt-0.5 rounded-full border flex items-center justify-center shrink-0 transition-all ${
                    task.completed
                      ? 'bg-[#22C55E] border-[#22C55E] text-white shadow-xs'
                      : 'border-[#446A49] hover:border-[#22C55E] bg-[#0E1A11]'
                  }`}
                >
                  {task.completed && <Check className="w-2.5 h-2.5 stroke-[3] text-black" />}
                </div>
                <div className="min-w-0 flex-1">
                  {/* High Contrast Text: Pure White for active, Crisp Light Sage for completed */}
                  <p
                    className={`text-[11px] leading-tight break-words ${
                      task.completed 
                        ? 'line-through text-[#95B899] font-medium' 
                        : 'text-white font-bold'
                    }`}
                  >
                    {task.text}
                  </p>
                  <span className="inline-block mt-1 text-[8px] font-black uppercase px-1.5 py-0.2 rounded bg-[#203423] text-[#FDE047] border border-[#36593B] font-mono">
                    {task.subject}
                  </span>
                </div>
              </div>

              <button
                onClick={() => handleDeleteTask(task.id)}
                className="opacity-0 group-hover:opacity-100 text-[#95B899] hover:text-rose-400 p-1 transition-opacity shrink-0"
                title="Delete task"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
