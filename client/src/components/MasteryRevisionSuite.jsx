import React, { useState, useEffect, useCallback } from 'react';
import {
  Brain,
  CheckCircle2,
  Sparkles,
  AlertCircle,
  HelpCircle,
  BookOpen
} from 'lucide-react';
import ConceptTutorTab from './ConceptTutorTab';
import UnitReferenceMaterialModal from './UnitReferenceMaterialModal';
import api from '../services/api';

export default function MasteryRevisionSuite({
  selectedSubjectId,
  selectedChapterId,
  chapterName,
  subjectName,
  onNavigateToQuiz,
}) {
  const [isRefModalOpen, setIsRefModalOpen] = useState(false);

  /* ── Tutor state ── */
  const [tutorData, setTutorData] = useState(null);
  const [tutorLoading, setTutorLoading] = useState(false);
  const [tutorGenerating, setTutorGenerating] = useState(false);
  const [tutorError, setTutorError] = useState('');
  const [isModuleCompleted, setIsModuleCompleted] = useState(false);

  /* ── Load existing tutor content on chapter change ── */
  useEffect(() => {
    if (!selectedChapterId) return;

    setTutorData(null);
    setIsModuleCompleted(false);
    setTutorError('');

    // Fetch existing tutor notes
    setTutorLoading(true);
    api
      .getChapterNotes(selectedChapterId)
      .then((res) => {
        const d = res.data;
        // Support both old DualNotesResponse and new unified structure
        const unifiedMd = d.unified_md || d.gemini_summary_md || '';
        if (unifiedMd) {
          setTutorData(buildTutorFromResponse(d));
          if (d.module_completed) {
            setIsModuleCompleted(true);
          }
        }
      })
      .catch((err) => {
        if (err.response?.status !== 404) {
          setTutorError('Failed to fetch notes. You can generate new ones below.');
        }
      })
      .finally(() => setTutorLoading(false));
  }, [selectedChapterId]);

  /* ── Generate tutor ── */
  const handleGenerateTutor = useCallback(
    async (force = false) => {
      if (!selectedChapterId || !selectedSubjectId) return;
      setTutorGenerating(true);
      setTutorError('');
      try {
        const res = await api.generateMasteryNotes({
          subject_id: Number(selectedSubjectId),
          chapter_id: Number(selectedChapterId),
          force_regenerate: force,
        });
        setTutorData(buildTutorFromResponse(res.data));
        setIsModuleCompleted(res.data.module_completed || false);
      } catch (err) {
        console.error('Tutor generation error:', err);
        setTutorError(err.response?.data?.detail || 'Failed to generate tutor content.');
      } finally {
        setTutorGenerating(false);
      }
    },
    [selectedChapterId, selectedSubjectId]
  );

  /* ── Mark module complete ── */
  const handleMarkComplete = useCallback(async () => {
    if (!selectedChapterId) return;
    setIsModuleCompleted(true);
    try {
      await api.markModuleComplete(selectedChapterId);
    } catch (err) {
      console.error('Mark complete error:', err);
    }
  }, [selectedChapterId]);

  return (
    <div className="space-y-5">
      {/* Header bar */}
      <div className="student-card p-3 flex items-center justify-between gap-3 border border-[#6D9773]/20">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#0C3B2E] text-white text-xs font-bold shadow-xs">
          <Brain className="w-4 h-4 text-[#FFBA00]" />
          <span>Concept Tutor</span>
          {isModuleCompleted && (
            <CheckCircle2 className="w-3.5 h-3.5 text-[#6D9773] ml-1" />
          )}
        </div>

        {/* Reference Slides & Quiz shortcut */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsRefModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-[#835732] bg-[#FAF6F0] hover:bg-[#F4EADB] border border-[#BB8A52]/40 text-xs font-bold transition-all cursor-pointer"
            title="Attach lecture PPT or textbook excerpts to ground notes"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#BB8A52]" />
            <span>Ground with PPT</span>
          </button>
          <button
            onClick={() => onNavigateToQuiz && onNavigateToQuiz(selectedChapterId)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-[#0C3B2E] hover:bg-[#F4F7F5] border border-[#6D9773]/30 text-xs font-bold transition-all cursor-pointer"
            title="Test yourself with a quiz"
          >
            <HelpCircle className="w-3.5 h-3.5 text-[#6D9773]" />
            <span>Quiz</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <ConceptTutorTab
        chapterId={selectedChapterId}
        chapterName={chapterName}
        subjectName={subjectName}
        tutorData={tutorData}
        loading={tutorLoading}
        isGenerating={tutorGenerating}
        errorMsg={tutorError}
        isCompleted={isModuleCompleted}
        onGenerate={handleGenerateTutor}
        onMarkComplete={handleMarkComplete}
      />

      {/* Unit Reference Material Modal */}
      <UnitReferenceMaterialModal
        isOpen={isRefModalOpen}
        onClose={() => setIsRefModalOpen(false)}
        chapterId={selectedChapterId}
        chapterName={chapterName}
        onGenerateNotes={() => {
          handleGenerateTutor(true);
        }}
      />
    </div>
  );
}

/* ── Helper: normalise the notes API response into tutor shape ── */
function buildTutorFromResponse(d) {
  if (!d) return null;

  // If backend returns structured steps array, use it directly
  if (Array.isArray(d.steps) && d.steps.length > 0) {
    return d;
  }

  // Backward-compat: convert flat md to steps by H3 sections
  const md = d.unified_md || d.gemini_summary_md || '';
  return {
    ...d,
    unified_md: md,
    steps: null, // parser in ConceptTutorTab handles null
  };
}
