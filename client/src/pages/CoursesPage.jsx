import React, { useState, useEffect } from 'react';
import { 
  Folder, 
  Target, 
  FileText, 
  HelpCircle, 
  ArrowLeft, 
  CheckCircle2, 
  Clock, 
  Award, 
  BookOpen, 
  Layers, 
  Sparkles, 
  ChevronRight,
  ChevronDown,
  ChevronUp,
  GraduationCap,
  Calendar,
  AlertCircle,
  Tv,
  Play,
  UploadCloud
} from 'lucide-react';
import api from '../services/api';
import SubjectPYQModal from '../components/SubjectPYQModal';
import ReferenceBooksModal from '../components/ReferenceBooksModal';
import YouTubeLecturesModal from '../components/YouTubeLecturesModal';
import UnitReferenceMaterialModal from '../components/UnitReferenceMaterialModal';
import UnitPYQModal from '../components/UnitPYQModal';
import MarkdownRenderer from '../components/MarkdownRenderer';

export default function CoursesPage({
  selectedSubjectId,
  setSelectedSubjectId,
  subjects = [],
  onLaunchQuizForChapter,
  onViewNotesForChapter,
  onNavigateTab
}) {
  const subjectsArray = Array.isArray(subjects) ? subjects : [];
  const [activeFolderId, setActiveFolderId] = useState(selectedSubjectId || (subjectsArray.length > 0 ? subjectsArray[0].id : null));
  const [isPYQModalOpen, setIsPYQModalOpen] = useState(false);
  const [isBooksModalOpen, setIsBooksModalOpen] = useState(false);
  const [youtubeModalChapter, setYoutubeModalChapter] = useState(null);
  const [refModalChapter, setRefModalChapter] = useState(null);
  const [pyqModalChapter, setPyqModalChapter] = useState(null);
  const [courseFilter, setCourseFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [subjectDetail, setSubjectDetail] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [courseQuestions, setCourseQuestions] = useState([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [expandedUnitPYQMap, setExpandedUnitPYQMap] = useState({ 1: true, 2: true, 3: true, 4: true, 5: true, 6: true });
  const [expandedAnswersMap, setExpandedAnswersMap] = useState({});
  const [markingPYQMap, setMarkingPYQMap] = useState({});

  // Sync active folder when selectedSubjectId changes from external navigation
  useEffect(() => {
    if (selectedSubjectId && activeFolderId !== selectedSubjectId) {
      setActiveFolderId(selectedSubjectId);
    }
  }, [selectedSubjectId]);

  // Map custom metadata for subjects
  const subjectMeta = {
    'DC': { level: 'Distributed Systems', instructor: 'Prof. David Clark', color: 'text-indigo-800 bg-indigo-50 border-indigo-200' },
    'SE': { level: 'Software Architecture', instructor: 'Prof. Alicia Mayer', color: 'text-emerald-800 bg-emerald-50 border-emerald-200' },
    'AISC': { level: 'AI & Soft Computing', instructor: 'Dr. Mike Dickens', color: 'text-purple-800 bg-purple-50 border-purple-200' },
    'TOC': { level: 'Theory & Automata', instructor: 'Prof. Alan Turing', color: 'text-amber-800 bg-amber-50 border-amber-200' },
    'CNS': { level: 'Security & Ciphers', instructor: 'Dr. Bruce Schneier', color: 'text-rose-800 bg-rose-50 border-rose-200' },
    'MDM': { level: 'Multidisciplinary Minor', instructor: 'Prof. Mahnoor Moably', color: 'text-sky-800 bg-sky-50 border-sky-200' }
  };

  const loadCourseQuestions = async (subId) => {
    if (!subId) return;
    setLoadingQuestions(true);
    try {
      const res = await api.getQuestions({ subject_id: subId });
      const qList = Array.isArray(res.data) ? res.data : [];
      setCourseQuestions(qList);
      // Auto expand all units
      setExpandedUnitPYQMap({ 1: true, 2: true, 3: true, 4: true, 5: true, 6: true });
    } catch (err) {
      console.error('Failed to load subject questions:', err);
      setCourseQuestions([]);
    } finally {
      setLoadingQuestions(false);
    }
  };

  const handleMarkUnitPYQDone = async (chapterId) => {
    if (!chapterId || markingPYQMap[chapterId]) return;
    setMarkingPYQMap(prev => ({ ...prev, [chapterId]: true }));
    try {
      const res = await api.markChapterPYQPracticed(chapterId);
      setSubjectDetail(prev => {
        if (!prev) return prev;
        const updatedChapters = (prev.chapters || []).map(ch => 
          ch.id === chapterId ? { ...ch, pyq_done: true, is_completed: res.data?.is_completed ?? ch.is_completed } : ch
        );
        return { ...prev, chapters: updatedChapters };
      });
    } catch (err) {
      console.error('Failed to mark PYQ practiced:', err);
    } finally {
      setMarkingPYQMap(prev => ({ ...prev, [chapterId]: false }));
    }
  };

  // When a folder is opened, render from cache immediately (0ms) and refresh silently in background
  useEffect(() => {
    if (!activeFolderId) {
      setSubjectDetail(null);
      setCourseQuestions([]);
      return;
    }

    const cachedDetail = api.getCachedSubjectDetail(activeFolderId);
    const cachedQuestions = api.getCachedQuestions(activeFolderId);

    if (cachedDetail) {
      setSubjectDetail(cachedDetail);
      setLoadingDetail(false);
    } else {
      setSubjectDetail(null);
      setLoadingDetail(true);
    }

    if (cachedQuestions) {
      setCourseQuestions(cachedQuestions);
      setExpandedUnitPYQMap({ 1: true, 2: true, 3: true, 4: true, 5: true, 6: true });
      setLoadingQuestions(false);
    } else {
      setCourseQuestions([]);
    }

    let cancelled = false;
    api.getSubjectDetail(activeFolderId, { force: Boolean(cachedDetail) })
      .then(res => {
        if (!cancelled) setSubjectDetail(res.data);
      })
      .catch(err => {
        console.error('Failed to load subject detail:', err);
      })
      .finally(() => {
        if (!cancelled) setLoadingDetail(false);
      });

    loadCourseQuestions(activeFolderId);
    return () => {
      cancelled = true;
    };
  }, [activeFolderId]);

  const filteredSubjects = subjectsArray.filter(s => {
    const matchesFilter = 
      courseFilter === 'All' ? true :
      courseFilter === 'Active' ? (s.overall_readiness || 0) < 80 :
      (s.overall_readiness || 0) >= 80;

    const matchesSearch = searchQuery.trim() === '' ? true :
      (s.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
       (s.code && s.code.toLowerCase().includes(searchQuery.toLowerCase())));

    return matchesFilter && matchesSearch;
  });

  // Handle opening a subject folder instantly
  const handleOpenFolder = (subId) => {
    const cached = api.getCachedSubjectDetail(subId);
    if (cached) setSubjectDetail(cached);
    setActiveFolderId(subId);
    if (setSelectedSubjectId) setSelectedSubjectId(subId);
  };

  // Instant skeleton shell if opening an uncached subject folder so click responds immediately (0ms)
  if (activeFolderId && !subjectDetail) {
    const previewSub = subjectsArray.find(s => Number(s.id) === Number(activeFolderId)) || {};
    return (
      <div className="space-y-6 animate-in fade-in duration-150">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-gray-200/80">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setActiveFolderId(null)}
              className="w-10 h-10 rounded-2xl bg-white border border-gray-200/90 shadow-2xs hover:bg-gray-50 flex items-center justify-center text-gray-700 hover:text-gray-950 transition-colors shrink-0 cursor-pointer"
              title="Back to All Courses"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-gray-400">
                <span onClick={() => setActiveFolderId(null)} className="cursor-pointer hover:text-gray-700">
                  My Courses
                </span>
                <span>/</span>
                <span className="text-gray-900 font-extrabold">{previewSub.code || 'Course'}</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight mt-0.5">
                {previewSub.code === 'MDM' ? 'Multidisciplinary Minor' : (previewSub.name || 'Loading Course...')}
              </h1>
            </div>
          </div>
          <span className="text-xs font-bold text-amber-700 bg-amber-50 px-3 py-1.5 rounded-full animate-pulse">
            Loading syllabus &amp; PYQs...
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="student-card p-6 space-y-3 animate-pulse">
              <div className="h-4 w-24 bg-gray-200 rounded-md" />
              <div className="h-5 w-3/4 bg-gray-200 rounded-md" />
              <div className="h-3 w-full bg-gray-100 rounded-md" />
              <div className="h-3 w-5/6 bg-gray-100 rounded-md" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // VIEW 1: SUBJECT FOLDER DETAIL (EXAM SCHEME & SYLLABUS)
  // -------------------------------------------------------------
  if (activeFolderId && subjectDetail) {
    const code = subjectDetail.code || 'SUB';
    const meta = subjectMeta[code] || { 
      icon: '📁', 
      level: 'Core Curriculum', 
      instructor: 'Semester Faculty', 
      color: 'text-gray-800 bg-gray-50 border-gray-200' 
    };
    const examScheme = subjectDetail.exam_scheme || {
      theory_total: 75,
      lab_total: 25,
      grand_total: 100,
      components: [
        { name: "In-Semester Evaluation (ISE)", marks: 15, type: "Theory (Continuous Assessment)" },
        { name: "Mid-Semester Examination (MSE)", marks: 15, type: "Theory (Written Exam)" },
        { name: "End-Semester Examination (ESE)", marks: 45, type: "Theory (University Paper)" },
        { name: "Laboratory Evaluation", marks: 25, type: "Lab (15 Continuous + 10 ESE Oral)" }
      ],
      teaching_scheme_hours: "3L + 0T + 2P = 5 Hrs/Week",
      passing_rule: "Minimum 40% aggregate in Theory & Lab components"
    };

    const chapters = subjectDetail.chapters || [];
    const completedUnits = chapters.filter(c => c.is_completed).length;
    const readinessPct = chapters.length > 0
      ? Math.round((completedUnits / chapters.length) * 100)
      : Math.round(subjectDetail.overall_readiness ?? 0);

    return (
      <div className="space-y-8 animate-in fade-in duration-200">
        {/* Navigation Breadcrumb Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-200/80">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setActiveFolderId(null)}
              className="w-10 h-10 rounded-2xl bg-white border border-gray-200/90 shadow-2xs hover:bg-gray-50 flex items-center justify-center text-gray-700 hover:text-gray-950 transition-colors shrink-0"
              title="Back to All Courses"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-gray-400">
                <span 
                  onClick={() => setActiveFolderId(null)} 
                  className="cursor-pointer hover:text-gray-700 transition-colors"
                >
                  My Courses
                </span>
                <span>/</span>
                <span className="text-gray-900 font-extrabold">{code}</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight flex items-center gap-2 mt-0.5">
                {subjectDetail.code === 'MDM' ? 'Multidisciplinary Minor' : subjectDetail.name}
              </h1>
            </div>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => {
                const firstCh = chapters[0] || { id: 1, name: subjectDetail.name, unit_number: 1 };
                setYoutubeModalChapter(firstCh);
              }}
              className="px-3.5 py-2 rounded-2xl bg-red-600 hover:bg-red-700 text-white font-black text-xs shadow-sm transition-all hover:scale-105 active:scale-95 flex items-center gap-1.5 cursor-pointer"
              title="Official Full-Syllabus Video Playlist"
            >
              <Tv className="w-3.5 h-3.5 text-white" />
              <span>Full Course Playlist</span>
            </button>
            <button
              onClick={() => setIsBooksModalOpen(true)}
              className="px-3.5 py-2 rounded-2xl bg-[#FFBA00] text-[#0C3B2E] font-black text-xs hover:bg-[#E5A700] shadow-sm transition-all hover:scale-105 active:scale-95 flex items-center gap-1.5 cursor-pointer"
              title="Official College Prescribed Reference Textbooks & Lecture PPTs"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#0C3B2E]" />
              <span>Book / PPT</span>
            </button>
            <button
              onClick={() => setIsPYQModalOpen(true)}
              className="px-3.5 py-2 rounded-2xl bg-[#0C3B2E] text-white font-bold text-xs hover:bg-[#144738] shadow-sm transition-all hover:scale-105 active:scale-95 flex items-center gap-1.5 cursor-pointer"
              title="Click to view all authentic previous year question papers for this subject"
            >
              <FileText className="w-3.5 h-3.5 text-[#FFBA00]" />
              <span>PYQ Papers ({subjectDetail.pyq_count || 0})</span>
            </button>
          </div>
        </div>

        {/* Hero Subject Header Card */}
        <div className="student-card p-6 sm:p-7 relative overflow-hidden bg-white border border-[#6D9773]/20">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-xl bg-[#FFBA00] text-[#0C3B2E] font-black text-xs shadow-2xs">
                  {code}
                </span>
                {subjectDetail.course_code && (
                  <span className="px-2.5 py-1 rounded-xl bg-gray-100 text-gray-700 font-bold text-xs">
                    {subjectDetail.course_code}
                  </span>
                )}
                <span className="px-2.5 py-1 rounded-xl bg-indigo-50 text-indigo-700 font-bold text-xs border border-indigo-100">
                  {subjectDetail.credits || 4} Credits
                </span>
                <span className={`px-2.5 py-1 rounded-full border text-xs font-bold ${meta.color}`}>
                  {meta.level}
                </span>
                <span className="text-gray-400 text-xs font-medium">
                  {meta.instructor}
                </span>
              </div>

              <div>
                <p className="text-xs text-gray-500 font-medium leading-relaxed">
                  Target Exam: <strong className="text-gray-800 font-extrabold">{subjectDetail.target_exam || 'Semester 5 University Endsem'}</strong>
                  {examScheme.teaching_scheme_hours && (
                    <> • Teaching Scheme: <span className="text-gray-700 font-semibold">{examScheme.teaching_scheme_hours}</span></>
                  )}
                </p>
              </div>
            </div>

            {/* Overall Course Progress Widget */}
            <div className="p-4 rounded-2xl bg-white border border-gray-100 shadow-xs min-w-[240px]">
              <div className="flex items-center justify-between text-xs font-bold mb-2">
                <span className="text-gray-500">Curriculum Readiness</span>
                <span className="text-emerald-700 font-extrabold">{readinessPct}% Ready</span>
              </div>
              <div className="w-full bg-gray-100 h-2.5 rounded-full overflow-hidden mb-2">
                <div 
                  className="bg-accentNavy h-2.5 rounded-full transition-all duration-700"
                  style={{ width: `${readinessPct}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] font-semibold text-gray-400">
                <span>{completedUnits} of {chapters.length} Units Mastered</span>
                <span>Grand Total: {examScheme.grand_total || 100}M</span>
              </div>
            </div>
          </div>
        </div>

        {/* ========================================================= */}
        {/* SECTION 1: OFFICIAL EXAM MARKING SCHEME                   */}
        {/* ========================================================= */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-500" />
              <h2 className="text-lg font-black text-gray-900 tracking-tight">
                Exam Evaluation & Marking Scheme
              </h2>
            </div>
            {examScheme.passing_rule && (
              <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200/70">
                Rule: {examScheme.passing_rule}
              </span>
            )}
          </div>

          {/* Scheme High-Level Score Badges */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            <div className="p-4 rounded-2xl bg-white border border-gray-100 shadow-2xs">
              <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">Grand Total</span>
              <span className="text-2xl font-black text-gray-900 mt-1 block">
                {examScheme.grand_total || 100} <span className="text-xs font-bold text-gray-400">Marks</span>
              </span>
              <span className="text-[11px] text-gray-500 font-medium mt-0.5 block">100% Comprehensive</span>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-gray-100 shadow-2xs">
              <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">Theory Component</span>
              <span className="text-2xl font-black text-indigo-700 mt-1 block">
                {examScheme.theory_total || 75} <span className="text-xs font-bold text-gray-400">Marks</span>
              </span>
              <span className="text-[11px] text-gray-500 font-medium mt-0.5 block">ISE + MSE + ESE Written</span>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-gray-100 shadow-2xs">
              <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">Laboratory / Practical</span>
              <span className="text-2xl font-black text-emerald-700 mt-1 block">
                {examScheme.lab_total || 25} <span className="text-xs font-bold text-gray-400">Marks</span>
              </span>
              <span className="text-[11px] text-gray-500 font-medium mt-0.5 block">Continuous Lab + Oral</span>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-gray-100 shadow-2xs">
              <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">Teaching Scheme</span>
              <span className="text-sm font-black text-gray-900 mt-2 block truncate">
                {examScheme.teaching_scheme_hours || '5 Hrs/Week'}
              </span>
              <span className="text-[11px] text-gray-500 font-medium mt-1 block">Lecture + Practical</span>
            </div>
          </div>

          {/* Detailed Component Breakdown Cards */}
          <div className="student-card p-5 bg-white">
            <h3 className="text-xs font-black text-gray-400 uppercase tracking-wider mb-3">
              Assessment Breakdown Components
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {(examScheme.components || []).map((comp, idx) => (
                <div 
                  key={idx}
                  className="p-3.5 rounded-2xl bg-gray-50/80 border border-gray-100 flex flex-col justify-between"
                >
                  <div>
                    <span className="text-xs font-black text-gray-900 block leading-tight">
                      {comp.name}
                    </span>
                    <span className="text-[11px] text-gray-500 font-medium block mt-1">
                      {comp.type}
                    </span>
                  </div>
                  <div className="mt-3 pt-2 border-t border-gray-200/60 flex items-center justify-between">
                    <span className="text-[10px] font-bold text-gray-400 uppercase">Weightage</span>
                    <span className="text-sm font-black text-gray-900">
                      {comp.marks} Marks
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Course PYQ Quick Access & Management Suite Banner */}
        <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-gray-900 via-gray-950 to-indigo-950 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-amber-400 text-gray-950 flex items-center justify-center font-black text-xl shadow-xs shrink-0">
              ⚡
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="text-sm sm:text-base font-extrabold text-white tracking-tight">
                  Past Year Exam Questions (PYQ) — {subjectDetail.name}
                </h4>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-400/20 text-amber-300 text-[10px] font-black border border-amber-400/30">
                  {subjectDetail.pyq_count || 0} Papers Uploaded
                </span>
              </div>
              <p className="text-xs text-gray-300 mt-0.5 font-medium">
                Add question papers at the top to extract questions below with exact paper formatting, numbering (Q.1a, Q.2b), formulas, and values.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setIsPYQModalOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-accentYellow hover:bg-amber-300 text-gray-950 text-xs font-black transition-all shadow-xs flex items-center gap-2 cursor-pointer hover:scale-105 active:scale-95"
            >
              <UploadCloud className="w-4 h-4 text-gray-950" />
              <span>+ Add / View Course PYQs</span>
            </button>
          </div>
        </div>

        {/* ========================================================= */}
        {/* SECTION 2: COMPLETE SYLLABUS & TOPIC BREAKDOWN            */}
        {/* ========================================================= */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-indigo-600" />
              <h2 className="text-lg font-black text-gray-900 tracking-tight">
                Curriculum Syllabus Units ({chapters.length} Units)
              </h2>
            </div>
            <span className="text-xs text-gray-400 font-semibold">
              Click any unit to take a quiz or view revision notes
            </span>
          </div>

          <div className="space-y-4">
            {chapters.map((ch, idx) => {
              const unitNum = ch.unit_number || (idx + 1);
              const topics = ch.topics && Array.isArray(ch.topics) && ch.topics.length > 0 
                ? ch.topics 
                : [`Detailed conceptual coverage of ${ch.name}`];

              const isComp = ch.is_completed;

              return (
                <div 
                  key={ch.id}
                  onClick={() => {
                    if (setSelectedSubjectId && activeFolderId) {
                      setSelectedSubjectId(activeFolderId);
                    }
                    if (onViewNotesForChapter) {
                      onViewNotesForChapter(ch.id);
                    }
                  }}
                  className="student-card p-5 sm:p-6 bg-white border border-gray-100 hover:border-amber-400 hover:shadow-xs transition-all cursor-pointer group rounded-2xl relative"
                  title={`Click to open revision notes for ${ch.name}`}
                >
                  {/* Unit Top Bar */}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-gray-100">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-lg bg-gray-950 text-white font-black text-xs">
                          Unit {unitNum}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-lg bg-amber-50 text-amber-900 border border-amber-200 text-xs font-bold">
                          {ch.weightage_percent}% Weightage
                        </span>
                        <span className="px-2.5 py-0.5 rounded-lg bg-indigo-50 text-indigo-900 border border-indigo-200 text-xs font-bold">
                          ~{ch.estimated_ese_marks || ch.weightage_marks} ESE Marks
                        </span>
                        <span className="text-xs font-medium text-gray-400 flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {ch.teaching_hours || 8} Teaching Hrs
                        </span>
                      </div>

                      <h3 className="font-black text-base sm:text-lg text-gray-900 tracking-tight pt-1 group-hover:text-amber-800 transition-colors">
                        {ch.name.replace(/^Unit \d+:\s*/, '')}
                      </h3>
                    </div>

                    {/* Completion Tag & Action Buttons */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {isComp ? (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          4/4 Completed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-gray-50 text-gray-600 border border-gray-200 text-xs font-semibold">
                          {(ch.video_done ? 1 : 0) + (ch.notes_done ? 1 : 0) + (ch.pyq_done ? 1 : 0) + (ch.quiz_done ? 1 : 0)}/4 In Progress
                        </span>
                      )}

                      {/* YouTube Concept Lectures Trigger */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setYoutubeModalChapter(ch);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow-2xs transition-all flex items-center gap-1 cursor-pointer"
                        title="Watch curated syllabus YouTube concept lectures for this unit"
                      >
                        <Tv className="w-3.5 h-3.5 text-white" />
                        <span>Lectures</span>
                      </button>

                      {/* Reference PPT/Slides Trigger */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setRefModalChapter(ch);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 font-bold text-xs transition-colors flex items-center gap-1 cursor-pointer"
                        title="Attach lecture PPTs or textbook excerpts to ground notes"
                      >
                        <BookOpen className="w-3.5 h-3.5 text-amber-800" />
                        <span>PPT</span>
                      </button>

                      {/* Module-Wise PYQs Section Trigger */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setPyqModalChapter(ch);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-950 font-bold text-xs transition-colors flex items-center gap-1 cursor-pointer border border-emerald-200 shadow-2xs"
                        title="Module-wise past exam questions, solutions, and paper uploader"
                      >
                        <FileText className="w-3.5 h-3.5 text-emerald-700" />
                        <span>PYQs</span>
                      </button>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (setSelectedSubjectId && activeFolderId) {
                            setSelectedSubjectId(activeFolderId);
                          }
                          if (onLaunchQuizForChapter) {
                            onLaunchQuizForChapter(ch.id);
                          }
                        }}
                        className="px-3 py-1.5 rounded-xl bg-accentYellow text-gray-950 font-bold text-xs hover:bg-amber-300 shadow-2xs transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        <HelpCircle className="w-3.5 h-3.5" />
                        Take Quiz
                      </button>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (setSelectedSubjectId && activeFolderId) {
                            setSelectedSubjectId(activeFolderId);
                          }
                          if (onViewNotesForChapter) {
                            onViewNotesForChapter(ch.id);
                          }
                        }}
                        className="px-3 py-1.5 rounded-xl bg-gray-100 text-gray-800 font-bold text-xs hover:bg-gray-200 transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                        Notes
                      </button>
                    </div>
                  </div>

                  {/* 4-Step Module Completion Checklist Indicator */}
                  {(() => {
                    const vDone = !!ch.video_done;
                    const nDone = !!ch.notes_done;
                    const pDone = !!ch.pyq_done;
                    const qDone = !!ch.quiz_done;
                    const stepsDone = (vDone ? 1 : 0) + (nDone ? 1 : 0) + (pDone ? 1 : 0) + (qDone ? 1 : 0);

                    return (
                      <div className="my-3 p-3 rounded-xl bg-gray-50/90 border border-gray-100 flex flex-wrap items-center justify-between gap-2.5">
                        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                          {/* Step 1: Video */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setYoutubeModalChapter(ch);
                            }}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-black flex items-center gap-1.5 transition-all shadow-2xs cursor-pointer ${
                              vDone
                                ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                                : 'bg-white text-gray-700 border border-gray-200 hover:border-red-400 hover:text-red-700'
                            }`}
                            title="Step 1: Watch/complete syllabus YouTube concept lectures"
                          >
                            <Tv className={`w-3.5 h-3.5 ${vDone ? 'text-emerald-700' : 'text-red-600'}`} />
                            <span>1. Video {vDone ? '✓' : ''}</span>
                          </button>

                          {/* Step 2: Notes */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (setSelectedSubjectId && activeFolderId) setSelectedSubjectId(activeFolderId);
                              if (onViewNotesForChapter) onViewNotesForChapter(ch.id);
                            }}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-black flex items-center gap-1.5 transition-all shadow-2xs cursor-pointer ${
                              nDone
                                ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                                : 'bg-white text-gray-700 border border-gray-200 hover:border-amber-400 hover:text-amber-800'
                            }`}
                            title="Step 2: Review comprehensive concept notes"
                          >
                            <Sparkles className={`w-3.5 h-3.5 ${nDone ? 'text-emerald-700' : 'text-amber-500'}`} />
                            <span>2. Notes {nDone ? '✓' : ''}</span>
                          </button>

                          {/* Step 3: PYQs */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setPyqModalChapter(ch);
                            }}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-black flex items-center gap-1.5 transition-all shadow-2xs cursor-pointer ${
                              pDone
                                ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                                : 'bg-white text-gray-700 border border-gray-200 hover:border-emerald-400 hover:text-emerald-800'
                            }`}
                            title="Step 3: Module PYQ Practice & Question Extractor"
                          >
                            <FileText className={`w-3.5 h-3.5 ${pDone ? 'text-emerald-700' : 'text-gray-400'}`} />
                            <span>3. PYQs {pDone ? '✓' : ''}</span>
                          </button>

                          {/* Step 4: Quiz */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (setSelectedSubjectId && activeFolderId) setSelectedSubjectId(activeFolderId);
                              if (onLaunchQuizForChapter) onLaunchQuizForChapter(ch.id);
                            }}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-black flex items-center gap-1.5 transition-all shadow-2xs cursor-pointer ${
                              qDone
                                ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                                : 'bg-white text-gray-700 border border-gray-200 hover:border-indigo-400 hover:text-indigo-800'
                            }`}
                            title="Step 4: Take and pass the unit quiz"
                          >
                            <HelpCircle className={`w-3.5 h-3.5 ${qDone ? 'text-emerald-700' : 'text-indigo-500'}`} />
                            <span>4. Quiz {qDone ? '✓' : ''}</span>
                          </button>
                        </div>

                        {/* Progress fraction badge */}
                        <div className="flex items-center gap-2">
                          <div className="w-16 bg-gray-200 h-2 rounded-full overflow-hidden">
                            <div 
                              className={`h-full transition-all duration-300 ${
                                isComp ? 'bg-emerald-600' : 'bg-accentNavy'
                              }`}
                              style={{ width: `${(stepsDone / 4) * 100}%` }}
                            />
                          </div>
                          <span className={`text-[11px] font-black ${
                            isComp ? 'text-emerald-700' : 'text-gray-600'
                          }`}>
                            {stepsDone}/4 {isComp ? 'Complete' : 'Steps'}
                          </span>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Sub-topics List */}
                  <div className="pt-3">
                    <h4 className="text-[11px] font-black text-gray-400 uppercase tracking-wider mb-2">
                      Syllabus Topics Covered
                    </h4>
                    <ul className="space-y-1.5 pl-1">
                      {topics.map((topic, tIdx) => (
                        <li key={tIdx} className="text-xs text-gray-700 font-medium flex items-start gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 mt-1.5 shrink-0" />
                          <span>{topic}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* ======================================================== */}
                  {/* MODULE PAST YEAR EXAM QUESTIONS (PYQ) SECTION FOR UNIT   */}
                  {/* ======================================================== */}
                  {(() => {
                    const unitQuestions = courseQuestions.filter(q => {
                      if (q.chapter_id === ch.id) return true;
                      const m = q.chapter_name?.match(/Unit\s*(\d+)/i);
                      if (m && Number(m[1]) === unitNum) return true;
                      return false;
                    });
                    const isExpanded = expandedUnitPYQMap[unitNum] !== false;

                    return (
                      <div 
                        className="mt-5 pt-4 border-t border-gray-100" 
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap mb-3">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-800">
                              <FileText className="w-3.5 h-3.5" />
                            </div>
                            <h4 className="text-xs sm:text-sm font-black text-gray-900 tracking-tight">
                              Past Exam Questions — Unit {unitNum}
                            </h4>
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${
                              unitQuestions.length > 0
                                ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                                : 'bg-gray-100 text-gray-600'
                            }`}>
                              {unitQuestions.length} Question{unitQuestions.length !== 1 ? 's' : ''}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setExpandedUnitPYQMap(prev => ({ ...prev, [unitNum]: !isExpanded }));
                              }}
                              className="px-2.5 py-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                            >
                              <span>{isExpanded ? 'Hide Questions' : 'Show Questions'}</span>
                              {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                            </button>

                            <button
                              type="button"
                              onClick={() => setIsPYQModalOpen(true)}
                              className="px-2.5 py-1 rounded-lg bg-accentYellow hover:bg-amber-300 text-gray-950 text-[11px] font-black flex items-center gap-1 cursor-pointer shadow-2xs"
                              title="Upload additional question papers"
                            >
                              <UploadCloud className="w-3 h-3 text-gray-950" />
                              <span>+ Upload Papers</span>
                            </button>
                          </div>
                        </div>

                        {/* Collapsible Questions List */}
                        {isExpanded && (
                          <div className="space-y-3 pt-1 animate-in fade-in duration-150">
                            {unitQuestions.length === 0 ? (
                              <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div className="flex items-center gap-2.5 text-amber-950">
                                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                                  <span className="font-semibold">
                                    No past exam questions extracted for Unit {unitNum} yet. Upload question papers at the top to extract questions verbatim.
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => setIsPYQModalOpen(true)}
                                  className="px-3.5 py-1.5 rounded-xl bg-accentYellow hover:bg-amber-300 text-gray-950 font-black text-xs shadow-2xs flex items-center gap-1.5 shrink-0 cursor-pointer"
                                >
                                  <UploadCloud className="w-3.5 h-3.5" />
                                  <span>+ Upload Paper PDFs</span>
                                </button>
                              </div>
                            ) : (
                              <>
                                <div className="space-y-2.5">
                                  {unitQuestions.map((q, qIdx) => {
                                    const match = q.text?.match(/^((?:Q\.?\s*\d+\s*(?:\([a-z0-9]+\))?|\d+\s*\([a-z0-9]+\)|Question\s*\d+[:.]?))/i);
                                    const qNumberBadge = match ? match[1] : `Q.${qIdx + 1}`;
                                    const cleanQText = match ? q.text.substring(match[0].length).replace(/^[:\-\s]+/, '') : (q.text || '');
                                    const isAnsExpanded = !!expandedAnswersMap[q.id];

                                    return (
                                      <div 
                                        key={q.id || qIdx} 
                                        className="p-3.5 sm:p-4 rounded-2xl bg-white border border-gray-200/90 shadow-2xs hover:border-gray-300 transition-all text-xs"
                                      >
                                        {/* Header Row: Question Number, Marks, Paper Source */}
                                        <div className="flex items-center justify-between gap-2 flex-wrap mb-2">
                                          <div className="flex items-center gap-1.5 flex-wrap">
                                            <span className="px-2.5 py-0.5 rounded-lg bg-gray-950 text-white font-black text-[11px] shadow-2xs">
                                              {qNumberBadge}
                                            </span>
                                            <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-950 font-black text-[10px] border border-amber-300">
                                              [{q.marks || 5} Marks]
                                            </span>
                                            <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-900 font-bold text-[10px] border border-indigo-200">
                                              {q.exam_year ? `${q.exam_year} Endsem` : (q.source_paper || 'University Paper')}
                                            </span>
                                            <span className="px-2 py-0.5 rounded-md bg-gray-100 text-gray-700 font-bold text-[10px]">
                                              {q.question_type || 'Subjective'}
                                            </span>
                                          </div>

                                          <button
                                            type="button"
                                            onClick={() => {
                                              setExpandedAnswersMap(prev => ({ ...prev, [q.id]: !prev[q.id] }));
                                            }}
                                            className="text-[11px] font-bold text-amber-700 hover:text-amber-900 flex items-center gap-1 cursor-pointer"
                                          >
                                            <span>{isAnsExpanded ? 'Hide Solution' : 'View Model Solution'}</span>
                                            {isAnsExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                                          </button>
                                        </div>

                                        {/* Exact Verbatim Question Text */}
                                        <div className="font-semibold text-gray-900 text-xs sm:text-[13px] leading-relaxed pl-0.5 py-1">
                                          <MarkdownRenderer content={cleanQText} />
                                        </div>

                                        {/* Expandable Model Solution */}
                                        {isAnsExpanded && (
                                          <div className="mt-3 p-3.5 rounded-xl bg-amber-50/50 border border-amber-200 text-gray-800 animate-in fade-in duration-150">
                                            <div className="flex items-center gap-1.5 font-black text-[11px] text-amber-950 uppercase tracking-wider mb-2">
                                              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                                              <span>University Model Answer & Scoring Points</span>
                                            </div>
                                            <div className="prose prose-sm max-w-none text-xs leading-relaxed text-gray-800">
                                              <MarkdownRenderer content={q.solution || 'Key points: State definition, provide architectural block diagram, derive steps, and discuss engineering trade-offs.'} />
                                            </div>
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>

                                {/* Bottom Unit PYQ Completion Action */}
                                <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gray-50/80 p-3 rounded-xl border border-gray-100">
                                  <span className="text-[11px] text-gray-600 font-medium">
                                    Practicing authentic exam questions satisfies Step 3 of 4 for Unit {unitNum}.
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleMarkUnitPYQDone(ch.id)}
                                    disabled={ch.pyq_done || markingPYQMap[ch.id]}
                                    className={`px-3.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer ${
                                      ch.pyq_done
                                        ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                                        : 'bg-emerald-600 hover:bg-emerald-700 text-white hover:scale-105 active:scale-95'
                                    }`}
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>{ch.pyq_done ? 'Step 3: PYQs Done ✓' : 'Mark Unit PYQs Practiced'}</span>
                                  </button>
                                </div>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              );
            })}
          </div>
        </section>

        {/* Subject PYQ Papers Gallery & PDF Viewer Modal */}
        <SubjectPYQModal
          isOpen={isPYQModalOpen}
          onClose={() => {
            setIsPYQModalOpen(false);
            if (activeFolderId) {
              api.getSubjectDetail(activeFolderId)
                .then(res => setSubjectDetail(res.data))
                .catch(() => {});
              loadCourseQuestions(activeFolderId);
            }
          }}
          subjectId={subjectDetail.id}
          subjectCode={subjectDetail.code}
          subjectName={subjectDetail.name}
          chapters={chapters}
          onQuestionsUpdated={() => {
            if (activeFolderId) {
              api.getSubjectDetail(activeFolderId)
                .then(res => setSubjectDetail(res.data))
                .catch(() => {});
              loadCourseQuestions(activeFolderId);
            }
          }}
          onLaunchQuiz={(chId) => onLaunchQuizForChapter(chId)}
        />

        {/* Reference Textbooks & Syllabus Books Modal */}
        <ReferenceBooksModal
          isOpen={isBooksModalOpen}
          onClose={() => setIsBooksModalOpen(false)}
          subjectId={subjectDetail.id}
          subjectCode={subjectDetail.code}
          subjectName={subjectDetail.name}
        />

        {/* Curated YouTube Concept Lectures Modal */}
        <YouTubeLecturesModal
          isOpen={!!youtubeModalChapter}
          onClose={() => setYoutubeModalChapter(null)}
          chapterId={youtubeModalChapter?.id}
          chapterName={youtubeModalChapter?.name}
          subjectCode={subjectDetail.code}
          subjectName={subjectDetail.name}
          unitNumber={youtubeModalChapter?.unit_number}
          onProgressUpdated={(prog) => {
            setSubjectDetail(prev => {
              if (!prev) return prev;
              return {
                ...prev,
                chapters: (prev.chapters || []).map(item => 
                  item.id === prog.chapter_id ? { ...item, ...prog } : item
                )
              };
            });
          }}
        />

        {/* Unit Reference Material Modal (PPTs, PDFs, Notes) */}
        <UnitReferenceMaterialModal
          isOpen={!!refModalChapter}
          onClose={() => setRefModalChapter(null)}
          chapterId={refModalChapter?.id}
          chapterName={refModalChapter?.name}
          subjectCode={subjectDetail.code}
          onGenerateNotes={(chId) => {
            if (setSelectedSubjectId && activeFolderId) setSelectedSubjectId(activeFolderId);
            if (onViewNotesForChapter) onViewNotesForChapter(chId);
          }}
        />

        {/* Unit PYQ Section Modal (Module-Wise Questions & Paper Ingestion) */}
        <UnitPYQModal
          isOpen={!!pyqModalChapter}
          onClose={() => setPyqModalChapter(null)}
          chapterId={pyqModalChapter?.id}
          chapterName={pyqModalChapter?.name}
          subjectId={subjectDetail.id}
          subjectCode={subjectDetail.code}
          subjectName={subjectDetail.name}
          onPyqCompleted={(chId, resData) => {
            setSubjectDetail(prev => {
              if (!prev) return prev;
              return {
                ...prev,
                chapters: (prev.chapters || []).map(item =>
                  item.id === chId ? { ...item, pyq_done: true, is_completed: resData.is_completed } : item
                )
              };
            });
          }}
          onNavigateToQuiz={(chId) => {
            if (setSelectedSubjectId && activeFolderId) setSelectedSubjectId(activeFolderId);
            if (onLaunchQuizForChapter) onLaunchQuizForChapter(chId);
          }}
        />
      </div>
    );
  }

  // -------------------------------------------------------------
  // VIEW 2: ALL 6 SUBJECT FOLDERS GRID ("MY COURSES" DIRECTORY)
  // -------------------------------------------------------------
  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-900 tracking-tight flex items-center gap-2">
            My Courses & Curriculum Folders
          </h1>
          <p className="text-xs sm:text-sm text-gray-400 font-medium mt-0.5">
            Select any course folder to explore its official marking scheme, syllabus units, and practice PYQs.
          </p>
        </div>

        {/* Filter Pills + Search Input */}
        <div className="flex items-center gap-3">
          {/* Status filters */}
          <div className="flex items-center gap-3 bg-white p-1 rounded-2xl border border-gray-200 shadow-2xs">
            {['All', 'Active', 'Completed'].map((tab) => (
              <button
                key={tab}
                onClick={() => setCourseFilter(tab)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                  courseFilter === tab 
                    ? 'bg-gray-950 text-white shadow-2xs' 
                    : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 6 Subject Course Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredSubjects.map((sub) => {
          const code = sub.code || 'SUB';
          const meta = subjectMeta[code] || { 
            level: 'Core Subject', 
            instructor: 'Semester Faculty', 
            color: 'text-gray-800 bg-gray-50 border-gray-200' 
          };
          const isSelected = sub.id === Number(selectedSubjectId);
          const readinessPct = Math.round(sub.overall_readiness ?? 0);
          const displayName = sub.code === 'MDM' ? 'Multidisciplinary Minor' : sub.name;

          return (
            <div
              key={sub.id}
              onClick={() => handleOpenFolder(sub.id)}
              className={`student-card student-card-hover p-5 flex flex-col justify-between cursor-pointer transition-all duration-150 active:scale-[0.985] overflow-hidden relative group ${
                isSelected 
                  ? 'ring-2 ring-gray-950 shadow-md bg-[#FEFDF9]' 
                  : 'hover:border-gray-300'
              }`}
            >
              <div className="w-full min-w-0">
                {/* Top Header of Card: Subject Code Badge + Status */}
                <div className="flex items-center justify-between gap-2 mb-2 w-full">
                  <span className="px-2.5 py-1 rounded-xl bg-accentYellow text-gray-950 font-black text-xs tracking-tight shadow-xs">
                    {code}
                  </span>
                  {isSelected ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 rounded-full">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Active
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold text-gray-400 bg-gray-50 border border-gray-100 px-2 py-0.5 rounded-full">
                      Sem 5
                    </span>
                  )}
                </div>

                {/* Course Full Name: Full card width with 2-line clamp */}
                <div className="my-2.5 min-h-[42px] flex items-center w-full min-w-0">
                  <h3 
                    title={displayName}
                    className="font-extrabold text-sm sm:text-[15px] text-gray-900 leading-snug line-clamp-2 break-words w-full"
                  >
                    {displayName}
                  </h3>
                </div>

                {/* Level Tag & Instructor */}
                <div className="flex items-center justify-between gap-2 mb-3.5 text-xs w-full min-w-0">
                  <span className={`font-bold px-2 py-0.5 rounded-full border text-[11px] truncate max-w-[130px] shrink-0 ${meta.color}`}>
                    {meta.level}
                  </span>
                  <span className="text-gray-400 font-medium text-[11px] truncate text-right">
                    {meta.instructor}
                  </span>
                </div>

                {/* Micro stats row */}
                <div className="flex items-center justify-between text-xs text-gray-500 font-medium py-2 px-3 rounded-xl bg-gray-50/80 border border-gray-100/70 mb-4 w-full">
                  <span className="flex items-center gap-1 font-semibold text-gray-600">
                    <Folder className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    {sub.chapter_count || 6} Units
                  </span>
                  <span className="text-gray-300">•</span>
                  <span className="flex items-center gap-1 font-semibold text-gray-600">
                    <Target className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                    {readinessPct}% Ready
                  </span>
                  <span className="text-gray-300">•</span>
                  <span className="flex items-center gap-1 font-semibold text-gray-600">
                    <FileText className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    {sub.pyq_count || 0} PYQs
                  </span>
                </div>
              </div>

              {/* Progress bar + Open Folder footer */}
              <div className="pt-2 border-t border-gray-100 w-full">
                <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden mb-2">
                  <div
                    className="bg-accentNavy h-2 rounded-full transition-all duration-500"
                    style={{ width: `${readinessPct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] font-bold text-gray-500">
                  <span className="text-gray-600">Completed: {readinessPct}%</span>
                  <span className={`flex items-center gap-1 transition-all ${
                    isSelected ? 'text-gray-950 font-extrabold' : 'text-gray-700 group-hover:text-gray-950 group-hover:translate-x-0.5'
                  }`}>
                    Open Folder →
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
