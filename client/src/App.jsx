import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import TopHeader from './components/TopHeader';
import RightRail from './components/RightRail';
import Dashboard from './pages/Dashboard';
import CoursesPage from './pages/CoursesPage';
import FileUploader from './components/FileUploader';
import QuizPage from './pages/QuizPage';
import NotesPage from './pages/NotesPage';
import SyllabusPage from './pages/SyllabusPage';
import SettingsModal from './components/SettingsModal';
import ProfileModal from './components/ProfileModal';
import LoginPage from './pages/LoginPage';
import PlacementPage from './pages/PlacementPage';
import DsaProgressRail from './components/placement/DsaProgressRail';
import TacticalMissionHUD from './components/tactical/TacticalMissionHUD';
import api from './services/api';

function safeJsonParse(val, fallback = null) {
  if (!val || val === 'undefined' || val === 'null') return fallback;
  try {
    const res = JSON.parse(val);
    return res !== null && res !== undefined ? res : fallback;
  } catch (e) {
    return fallback;
  }
}

export default function App() {
  const [currentUser, setCurrentUser] = useState(() => {
    const raw = safeJsonParse(
      localStorage.getItem('examprep_auth_user') || sessionStorage.getItem('examprep_auth_user'),
      null
    );
    if (raw && raw.username && /adesh|savaratkar/i.test(raw.username)) {
      raw.username = 'Student User';
      raw.email = 'student@university.edu';
    }
    return raw;
  });

  const [currentTab, setCurrentTab] = useState('dashboard');
  const [subjects, setSubjects] = useState([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState(null);
  const [activeChapterForQuiz, setActiveChapterForQuiz] = useState(null);
  const [activeChapterForNotes, setActiveChapterForNotes] = useState(null);
  const [apiStatus, setApiStatus] = useState(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [urgentTopicsCount, setUrgentTopicsCount] = useState(0);

  const [initialLoading, setInitialLoading] = useState(true);
  const [initialError, setInitialError] = useState(null);

  // Indian Army Tactical Dark Mode State
  const [isTacticalMode, setIsTacticalMode] = useState(() => {
    const saved = localStorage.getItem('examprep_tactical_mode');
    return saved !== null ? saved === 'true' : true; // Default to Indian Army Tactical Dark Mode
  });

  useEffect(() => {
    if (isTacticalMode) {
      document.documentElement.classList.add('dark', 'tactical-ops');
      document.body.classList.add('tactical-ops');
    } else {
      document.documentElement.classList.remove('dark', 'tactical-ops');
      document.body.classList.remove('tactical-ops');
    }
    localStorage.setItem('examprep_tactical_mode', String(isTacticalMode));
  }, [isTacticalMode]);

  // Student Profile state loaded from localStorage with default fallback
  const [studentProfile, setStudentProfile] = useState(() => {
    const saved = safeJsonParse(localStorage.getItem('examprep_student_profile'), null);
    if (saved && typeof saved === 'object' && saved.name && !/adesh|savaratkar/i.test(saved.name)) {
      return saved;
    }
    return {
      name: "Student User",
      email: "student@university.edu",
      program: "Semester 5 • Computer Engineering",
      avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80"
    };
  });

  const handleSaveProfile = (updatedProfile) => {
    setStudentProfile(updatedProfile);
    localStorage.setItem('examprep_student_profile', JSON.stringify(updatedProfile));
    if (currentUser?.email) {
      localStorage.setItem(`examprep_profile_${currentUser.email}`, JSON.stringify(updatedProfile));
      api.updateProfile({
        username: updatedProfile.name,
        email: currentUser.email,
        program: updatedProfile.program,
        avatar: updatedProfile.avatar
      }).catch(() => {});
    }
  };

  const restoreUserProgress = async (user) => {
    if (!user || !user.email) return;
    try {
      // 1. Fetch saved progress from backend (non-blocking)
      const res = await api.getUserProgress(user.email).catch(() => ({ data: {} }));
      const backendProgress = res.data?.progress || {};

      // 2. Check local storage for user-scoped data
      const localTasks = safeJsonParse(localStorage.getItem(`examprep_tasks_${user.email}`) || localStorage.getItem('examprep_daily_tasks'), null);
      const localExams = safeJsonParse(localStorage.getItem(`examprep_exams_${user.email}`) || localStorage.getItem('examprep_upcoming_exams'), null);
      const localProfile = safeJsonParse(localStorage.getItem(`examprep_profile_${user.email}`) || localStorage.getItem('examprep_student_profile'), null);

      // Tasks: Local edits on this device take precedence! If null, restore from backend.
      const effectiveTasks = (localTasks && localTasks.length > 0)
        ? localTasks
        : (backendProgress.tasks && backendProgress.tasks.length > 0 ? backendProgress.tasks : null);

      if (effectiveTasks) {
        localStorage.setItem(`examprep_tasks_${user.email}`, JSON.stringify(effectiveTasks));
        localStorage.setItem('examprep_daily_tasks', JSON.stringify(effectiveTasks));
        window.dispatchEvent(new CustomEvent('examprep_tasks_synced', { detail: effectiveTasks }));
      }

      // Exams: Local edits on this device take precedence! If null, restore from backend.
      const effectiveExams = (localExams && localExams.length > 0)
        ? localExams
        : (backendProgress.upcoming_exams && backendProgress.upcoming_exams.length > 0 ? backendProgress.upcoming_exams : null);

      if (effectiveExams) {
        localStorage.setItem(`examprep_exams_${user.email}`, JSON.stringify(effectiveExams));
        localStorage.setItem('examprep_upcoming_exams', JSON.stringify(effectiveExams));
        window.dispatchEvent(new CustomEvent('examprep_exams_synced', { detail: effectiveExams }));
      }

      // Profile: Local updated profile takes precedence!
      let resolvedName = localProfile?.name || backendProgress.profile?.name || user.username || studentProfile.name;
      if (!resolvedName || /adesh|savaratkar/i.test(resolvedName)) {
        resolvedName = 'Student User';
      }
      let resolvedEmail = localProfile?.email || user.email || 'student@university.edu';
      if (/adesh/i.test(resolvedEmail)) {
        resolvedEmail = 'student@university.edu';
      }

      const effectiveProfile = {
        name: resolvedName,
        email: resolvedEmail,
        program: localProfile?.program || backendProgress.profile?.program || user.program || studentProfile.program,
        avatar: localProfile?.avatar || backendProgress.profile?.avatar || user.avatar || studentProfile.avatar
      };
      setStudentProfile(effectiveProfile);
      localStorage.setItem('examprep_student_profile', JSON.stringify(effectiveProfile));
      localStorage.setItem(`examprep_profile_${user.email}`, JSON.stringify(effectiveProfile));

      // Synchronize latest state back to backend so backend is kept in sync
      api.saveUserProgress({
        email: user.email,
        progress: {
          tasks: effectiveTasks,
          upcoming_exams: effectiveExams,
          profile: effectiveProfile
        }
      }).catch(() => {});
    } catch (err) {
      console.error('Failed to restore user progress:', err);
    }
  };

  // Fetch subjects and API status on launch
  const loadInitialData = async () => {
    setInitialLoading(true);
    setInitialError(null);
    try {
      const [subjectsRes, statusRes] = await Promise.all([
        api.getSubjects(),
        api.getApiStatus()
      ]);

      const subList = Array.isArray(subjectsRes.data) ? subjectsRes.data : [];
      setSubjects(subList);
      if (subList.length > 0) {
        setSelectedSubjectId(prev => prev || subList[0].id);
      }
      setApiStatus(statusRes.data);

      if (subList.length > 0) {
        api.getReadinessReport(subList[0].id)
          .then(r => setUrgentTopicsCount(r.data?.urgent_topics?.length || 0))
          .catch(() => {});
      }
    } catch (err) {
      console.error('Failed to load initial data:', err);
      setInitialError(err.message || 'Unable to connect to backend server');
    } finally {
      setInitialLoading(false);
    }
  };

  useEffect(() => {
    loadInitialData();
    if (currentUser) {
      restoreUserProgress(currentUser);
    }
  }, []);

  // Sync user progress changes to backend
  useEffect(() => {
    if (!currentUser?.email) return;

    const handleTasksChanged = (e) => {
      const tasks = e.detail;
      api.getUserProgress(currentUser.email).then(res => {
        const currentProgress = res.data?.progress || {};
        api.saveUserProgress({
          email: currentUser.email,
          progress: { ...currentProgress, tasks }
        }).catch(() => {});
      }).catch(() => {});
    };

    const handleExamsChanged = (e) => {
      const upcoming_exams = e.detail;
      api.getUserProgress(currentUser.email).then(res => {
        const currentProgress = res.data?.progress || {};
        api.saveUserProgress({
          email: currentUser.email,
          progress: { ...currentProgress, upcoming_exams }
        }).catch(() => {});
      }).catch(() => {});
    };

    window.addEventListener('examprep_tasks_changed', handleTasksChanged);
    window.addEventListener('examprep_exams_changed', handleExamsChanged);

    return () => {
      window.removeEventListener('examprep_tasks_changed', handleTasksChanged);
      window.removeEventListener('examprep_exams_changed', handleExamsChanged);
    };
  }, [currentUser]);

  const handleLoginSuccess = (user, rememberMe = true) => {
    setCurrentUser(user);
    if (rememberMe) {
      localStorage.setItem('examprep_auth_user', JSON.stringify(user));
    } else {
      sessionStorage.setItem('examprep_auth_user', JSON.stringify(user));
    }

    restoreUserProgress(user);
    loadInitialData();
  };

  const handleLogout = () => {
    localStorage.removeItem('examprep_auth_user');
    sessionStorage.removeItem('examprep_auth_user');
    setCurrentUser(null);
  };

  const handleLaunchQuizForChapter = (chapterId) => {
    setActiveChapterForQuiz(chapterId);
    setCurrentTab('quiz');
  };

  const handleViewNotesForChapter = (chapterId) => {
    setActiveChapterForNotes(chapterId);
    setCurrentTab('notes');
  };

  const subjectsList = Array.isArray(subjects) ? subjects : [];
  const currentSubject = subjectsList.find(s => s.id === Number(selectedSubjectId)) || subjectsList[0];

  // If user is not authenticated, display the dedicated Login Page
  if (!currentUser) {
    return <LoginPage onLogin={handleLoginSuccess} />;
  }

  return (
    <div className={`h-screen w-screen overflow-hidden flex flex-row font-sans transition-colors duration-300 ${
      isTacticalMode 
        ? 'bg-[#0B130D] text-white' 
        : 'bg-[#F8F9FD] text-gray-900'
    }`}>
      {/* 1. Left Sidebar Navigation & Study To-Do List */}
      <Sidebar
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        urgentCount={urgentTopicsCount}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenHelp={() => setCurrentTab('notes')}
        studentProfile={studentProfile}
        onOpenProfile={() => setIsProfileOpen(true)}
        onLogout={handleLogout}
        isTacticalMode={isTacticalMode}
        onToggleTacticalMode={() => setIsTacticalMode(prev => !prev)}
      />

      {/* 2. Center Main View Area (Full Desktop Workspace) */}
      <div className={`flex-1 flex flex-col h-screen overflow-y-auto px-5 sm:px-7 py-5 transition-colors duration-300 ${
        isTacticalMode ? 'bg-[#0B130D]' : 'bg-[#F8F9FD]'
      }`}>
        {/* Top Header with Greeting, Search Bar, Profile Avatar & Tactical Mode Switch */}
        <TopHeader
          studentName={studentProfile.name}
          studentProfile={studentProfile}
          urgentCount={urgentTopicsCount}
          subjects={subjects}
          selectedSubjectId={selectedSubjectId}
          setSelectedSubjectId={setSelectedSubjectId}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onOpenProfile={() => setIsProfileOpen(true)}
          onLogout={handleLogout}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          isTacticalMode={isTacticalMode}
          onToggleTacticalMode={() => setIsTacticalMode(prev => !prev)}
        />

        {/* Indian Army Tactical Mission HUD Banner */}
        {isTacticalMode && (
          <TacticalMissionHUD 
            isTacticalMode={isTacticalMode} 
            onToggleTacticalMode={() => setIsTacticalMode(prev => !prev)} 
          />
        )}

        {/* Active Tab View */}
        <main className="flex-1">
            {currentTab === 'dashboard' && (
              <Dashboard
                selectedSubjectId={selectedSubjectId}
                setSelectedSubjectId={setSelectedSubjectId}
                subjects={subjects}
                initialLoading={initialLoading}
                initialError={initialError}
                onRetryInitial={loadInitialData}
                onNavigateTab={setCurrentTab}
                onLaunchQuizForChapter={handleLaunchQuizForChapter}
                onViewNotesForChapter={handleViewNotesForChapter}
              />
            )}

            {currentTab === 'courses' && (
              <CoursesPage
                selectedSubjectId={selectedSubjectId}
                setSelectedSubjectId={setSelectedSubjectId}
                subjects={subjects}
                onLaunchQuizForChapter={handleLaunchQuizForChapter}
                onViewNotesForChapter={handleViewNotesForChapter}
                onNavigateTab={setCurrentTab}
              />
            )}

            {currentTab === 'pyq' && (
              <FileUploader
                selectedSubjectId={selectedSubjectId}
                subjects={subjects}
                onNavigateToQuiz={handleLaunchQuizForChapter}
              />
            )}

            {currentTab === 'quiz' && (
              <QuizPage
                selectedSubjectId={selectedSubjectId}
                subjects={subjects}
                initialChapterId={activeChapterForQuiz}
                onNavigateToNotes={handleViewNotesForChapter}
              />
            )}

            {currentTab === 'notes' && (
              <NotesPage
                selectedSubjectId={selectedSubjectId}
                subjects={subjects}
                initialChapterId={activeChapterForNotes}
                onNavigateToQuiz={handleLaunchQuizForChapter}
              />
            )}

            {currentTab === 'readiness' && (
              <SyllabusPage
                selectedSubjectId={selectedSubjectId}
                subjects={subjects}
                onNavigateToQuiz={handleLaunchQuizForChapter}
                onNavigateToNotes={handleViewNotesForChapter}
                refreshSubjects={loadInitialData}
              />
            )}

            {currentTab === 'placement' && (
              <PlacementPage
                studentProfile={studentProfile}
              />
            )}
          </main>
        </div>

        {/* 3. Right Rail: DSA Practice Tracker when on placement tab, Academic Schedule otherwise */}
        <div className="hidden xl:block">
          {currentTab === 'placement' ? (
            <DsaProgressRail
              studentProfile={studentProfile}
              onNavigateTab={setCurrentTab}
            />
          ) : (
            <RightRail
              currentSubject={currentSubject}
              subjects={subjects}
              selectedSubjectId={selectedSubjectId}
              onSelectSubject={(id) => {
                setSelectedSubjectId(id);
              }}
              studentProfile={studentProfile}
              onOpenEditProfile={() => setIsProfileOpen(true)}
              onNavigateToQuiz={handleLaunchQuizForChapter}
              onNavigateToNotes={handleViewNotesForChapter}
              onNavigateTab={setCurrentTab}
            />
          )}
        </div>

      {/* Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        apiStatus={apiStatus}
        onStatusUpdated={loadInitialData}
        onSubjectCreated={(newId) => {
          loadInitialData().then(() => {
            if (newId) setSelectedSubjectId(newId);
          });
        }}
      />

      {/* Edit Profile Modal (Workable button & persistence) */}
      <ProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        currentProfile={studentProfile}
        onSaveProfile={handleSaveProfile}
        onLogout={handleLogout}
      />
    </div>
  );
}
