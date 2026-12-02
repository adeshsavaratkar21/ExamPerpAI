import React, { useState, useEffect, useMemo } from 'react';
import {
  Calendar,
  Plus,
  Trash2,
  Sliders,
  CheckCircle2,
  HelpCircle,
  BookOpen,
  FileText,
  Video,
  Layers,
  X
} from 'lucide-react';
import api from '../services/api';

const TYPE_STYLES = {
  Quiz: 'bg-amber-50 text-amber-900 border-amber-200',
  Module: 'bg-emerald-50 text-emerald-900 border-emerald-200',
  Notes: 'bg-sky-50 text-sky-900 border-sky-200',
  PYQ: 'bg-violet-50 text-violet-900 border-violet-200',
  Video: 'bg-rose-50 text-rose-900 border-rose-200',
  Topic: 'bg-gray-100 text-gray-800 border-gray-200'
};

const getLocalDateIso = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const formatDisplayDate = (isoDate) => {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}/.test(isoDate)) return isoDate || 'Recent';
  const [y, m, d] = isoDate.slice(0, 10).split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
};

const formatShortDate = (isoDate) => {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}/.test(isoDate)) return isoDate || '-';
  const [y, m, d] = isoDate.slice(0, 10).split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
};

const TypeIcon = ({ type }) => {
  switch (type) {
    case 'Quiz':
      return <HelpCircle className="w-3.5 h-3.5" />;
    case 'Module':
      return <CheckCircle2 className="w-3.5 h-3.5" />;
    case 'Notes':
      return <FileText className="w-3.5 h-3.5" />;
    case 'PYQ':
      return <BookOpen className="w-3.5 h-3.5" />;
    case 'Video':
      return <Video className="w-3.5 h-3.5" />;
    default:
      return <Layers className="w-3.5 h-3.5" />;
  }
};

export default function ActivityTrackerCard({
  subjects = [],
  selectedSubjectId,
  showWeightEditor = false,
  onToggleWeightEditor,
  refreshKey = 0
}) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterSubjectId, setFilterSubjectId] = useState('ALL');
  const [showAddForm, setShowAddForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formDate, setFormDate] = useState(getLocalDateIso());
  const [formSubjectId, setFormSubjectId] = useState(
    selectedSubjectId || (subjects[0]?.id ?? '')
  );
  const [formType, setFormType] = useState('Topic');
  const [formTitle, setFormTitle] = useState('');
  const [formDetails, setFormDetails] = useState('');

  useEffect(() => {
    if (!formSubjectId && (selectedSubjectId || subjects[0]?.id)) {
      setFormSubjectId(selectedSubjectId || subjects[0].id);
    }
  }, [selectedSubjectId, subjects]);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const subParam = filterSubjectId === 'ALL' ? null : Number(filterSubjectId);
      const res = await api.getActivityLogs(subParam);
      setLogs(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Failed to load activity logs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [filterSubjectId, refreshKey]);

  const handleAddEntry = async (e) => {
    e.preventDefault();
    if (!formTitle.trim()) return;

    setIsSubmitting(true);
    try {
      const res = await api.createActivityLog({
        subject_id: formSubjectId ? Number(formSubjectId) : null,
        activity_type: formType,
        title: formTitle.trim(),
        details: formDetails.trim() || `Completed ${formType.toLowerCase()} study session`,
        status: 'Completed',
        logged_date: formDate || getLocalDateIso()
      });
      setLogs((prev) => [res.data, ...prev]);
      setFormTitle('');
      setFormDetails('');
      setShowAddForm(false);
    } catch (err) {
      console.error('Failed to log study activity:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteEntry = async (id) => {
    try {
      await api.deleteActivityLog(id);
      setLogs((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      console.error('Failed to delete activity log:', err);
    }
  };

  const groupedByDate = useMemo(() => {
    const groups = {};
    logs.forEach((item) => {
      const dateKey = item.logged_date || getLocalDateIso();
      if (!groups[dateKey]) groups[dateKey] = [];
      groups[dateKey].push(item);
    });
    return Object.entries(groups).sort((a, b) => b[0].localeCompare(a[0]));
  }, [logs]);

  return (
    <div className="student-card p-6 sm:p-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 mb-6 pb-4 border-b border-gray-100">
        <div>
          <h2 className="text-xl font-extrabold text-gray-900 tracking-tight flex items-center gap-2">
            <Calendar className="w-5 h-5 text-gray-900" />
            All-Subjects Topic, Module & Quiz Log
          </h2>
          <p className="text-xs sm:text-sm text-gray-500 font-medium mt-1">
            Date-wise record of every topic studied, module completed, and quiz attempted across all subjects.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
          <select
            value={filterSubjectId}
            onChange={(e) => setFilterSubjectId(e.target.value)}
            className="bg-[#F8F9FC] border border-gray-200 rounded-full px-3.5 py-1.5 text-xs font-bold text-gray-800 focus:outline-none focus:border-gray-400"
          >
            <option value="ALL">All Subjects ({subjects.length})</option>
            {subjects.map((sub) => (
              <option key={sub.id} value={sub.id}>
                {sub.code ? `${sub.code} — ${sub.name}` : sub.name}
              </option>
            ))}
          </select>

          <button
            onClick={() => setShowAddForm((v) => !v)}
            className="flex items-center gap-1.5 text-xs font-extrabold px-4 py-1.5 rounded-full bg-accentYellow hover:bg-accentYellowHover text-gray-950 shadow-sm transition-all cursor-pointer"
          >
            {showAddForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            {showAddForm ? 'Close' : 'Log Topic / Activity'}
          </button>

          {onToggleWeightEditor && (
            <button
              onClick={onToggleWeightEditor}
              className={`flex items-center gap-1.5 text-xs px-3.5 py-1.5 rounded-full border font-bold transition-colors cursor-pointer ${
                showWeightEditor
                  ? 'bg-gray-900 text-white border-gray-900'
                  : 'border-gray-200 text-gray-700 hover:bg-gray-50'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              Exam Weights
            </button>
          )}
        </div>
      </div>

      {/* Manual Quick-Log Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddEntry}
          className="mb-6 p-4 sm:p-5 rounded-2xl bg-[#F8F9FC] border border-gray-200/80 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-gray-600 mb-1">Date</label>
              <input
                type="date"
                value={formDate}
                onChange={(e) => setFormDate(e.target.value)}
                required
                className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs font-semibold text-gray-900 focus:outline-none focus:border-gray-400"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-gray-600 mb-1">Subject</label>
              <select
                value={formSubjectId}
                onChange={(e) => setFormSubjectId(e.target.value)}
                className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs font-semibold text-gray-900 focus:outline-none focus:border-gray-400"
              >
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.code ? `${sub.code} — ${sub.name}` : sub.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-gray-600 mb-1">Activity Type</label>
              <select
                value={formType}
                onChange={(e) => setFormType(e.target.value)}
                className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs font-semibold text-gray-900 focus:outline-none focus:border-gray-400"
              >
                <option value="Topic">Topic Studied</option>
                <option value="Module">Module Completed</option>
                <option value="Quiz">Quiz Attempted</option>
                <option value="Notes">Revision Notes</option>
                <option value="PYQ">PYQ Practice</option>
                <option value="Video">Video Lecture</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-gray-600 mb-1">
                Topic / Module Name
              </label>
              <input
                type="text"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="e.g. Unit 2: Lamport Clocks & Mutual Exclusion"
                required
                className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs font-semibold text-gray-900 focus:outline-none focus:border-gray-400"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-gray-600 mb-1">
                What Was Done
              </label>
              <input
                type="text"
                value={formDetails}
                onChange={(e) => setFormDetails(e.target.value)}
                placeholder="e.g. Revised concepts and solved 10 practice questions"
                className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs font-semibold text-gray-900 focus:outline-none focus:border-gray-400"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting || !formTitle.trim()}
              className="py-2 px-5 rounded-full bg-gray-950 hover:bg-black text-white text-xs font-extrabold transition-colors disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? 'Saving...' : 'Save to Date Log'}
            </button>
          </div>
        </form>
      )}

      {/* Date-Wise Log Content */}
      {loading ? (
        <div className="py-10 text-center text-xs font-semibold text-gray-400">
          Loading study & quiz activity log...
        </div>
      ) : groupedByDate.length === 0 ? (
        <div className="py-10 px-4 text-center rounded-2xl bg-[#F8F9FC] border border-dashed border-gray-200">
          <p className="text-sm font-bold text-gray-700">No study or quiz activity logged yet</p>
          <p className="text-xs text-gray-500 mt-1">
            Take a quiz, mark a unit complete, or click <strong>Log Topic / Activity</strong> above to start tracking your daily progress across all subjects.
          </p>
        </div>
      ) : (
        <div className="space-y-5 max-h-[420px] overflow-y-auto pr-1">
          {groupedByDate.map(([dateKey, entries]) => (
            <div key={dateKey} className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-black text-gray-900 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-amber-600" />
                  {formatDisplayDate(dateKey)}
                </span>
                <span className="text-[11px] font-bold text-gray-500">
                  {entries.length} {entries.length === 1 ? 'activity' : 'activities'}
                </span>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-gray-200/80 bg-white">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#F8F9FC] border-b border-gray-100 text-[10px] font-extrabold uppercase tracking-wider text-gray-500">
                      <th className="py-2.5 px-3.5 whitespace-nowrap">Date</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">Subject</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">Type</th>
                      <th className="py-2.5 px-3">Topic / Module</th>
                      <th className="py-2.5 px-3">What Was Done</th>
                      <th className="py-2.5 px-3 whitespace-nowrap text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-xs">
                    {entries.map((item) => {
                      const badgeStyle = TYPE_STYLES[item.activity_type] || TYPE_STYLES.Topic;
                      return (
                        <tr key={item.id} className="hover:bg-gray-50/70 transition-colors">
                          <td className="py-3 px-3.5 font-semibold text-gray-600 whitespace-nowrap">
                            {formatShortDate(item.logged_date)}
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <span
                              title={item.subject_name}
                              className="px-2 py-0.5 rounded-md bg-emerald-950 text-white font-black text-[10px]"
                            >
                              {item.subject_code || 'GEN'}
                            </span>
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${badgeStyle}`}>
                              <TypeIcon type={item.activity_type} />
                              {item.activity_type}
                            </span>
                          </td>
                          <td className="py-3 px-3 font-bold text-gray-900 min-w-[180px]">
                            {item.title}
                          </td>
                          <td className="py-3 px-3 text-gray-600 font-medium min-w-[200px]">
                            <span>{item.details || 'Completed'}</span>
                            {item.status && item.status !== 'Completed' && (
                              <span className="ml-2 inline-block px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold text-[10px]">
                                {item.status}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-right whitespace-nowrap">
                            <button
                              onClick={() => handleDeleteEntry(item.id)}
                              title="Remove entry"
                              className="p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
