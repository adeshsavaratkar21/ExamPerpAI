import React from 'react';
import { Search, Bell, Settings, LogOut, Crosshair, Sun, Moon, Shield } from 'lucide-react';
import tacticalAudio from '../utils/tacticalAudio';

export default function TopHeader({ 
  studentName = "Melissa",
  studentProfile,
  urgentCount = 0,
  onOpenSettings,
  onOpenProfile,
  onLogout,
  searchQuery,
  setSearchQuery,
  isTacticalMode = true,
  onToggleTacticalMode
}) {
  const rawName = studentProfile?.name ? studentProfile.name.split(' ')[0] : studentName;
  const displayName = (!rawName || /adesh|savaratkar/i.test(rawName)) ? 'Operative' : rawName;

  const handleToggle = () => {
    tacticalAudio.playTacticalBeep(isTacticalMode ? 600 : 1200);
    if (onToggleTacticalMode) onToggleTacticalMode();
  };

  return (
    <header className="mb-6">
      {/* Top Row: Greeting + Search Bar + Bell + Settings + Tactical HUD Switch */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        {/* Personalized Greeting */}
        <div>
          {isTacticalMode ? (
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#00FF85] animate-ping" />
                <h1 className="text-xl sm:text-2xl font-black text-white tracking-wider flex items-center gap-2 font-mono uppercase">
                  OPERATIVE {displayName} <span className="text-[#00FF85] text-sm">[DEFCON 1]</span>
                </h1>
              </div>
              <p className="text-xs text-[#86EFAC] font-mono tracking-wide mt-0.5">
                MILITARY COMMAND OPS // TARGET: SEMESTER 5 EXCELLENCE 🎯
              </p>
            </div>
          ) : (
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900 tracking-tight flex items-center gap-2">
                Hello {displayName} <span className="text-amber-400">👋</span>
              </h1>
              <p className="text-xs sm:text-sm text-gray-400 font-medium mt-0.5">
                Let's learn something new today !
              </p>
            </div>
          )}
        </div>

        {/* Search Bar + Tactical Toggle + Bell + Settings + Profile Avatar */}
        <div className="flex items-center gap-2.5 sm:gap-3 w-full md:w-auto justify-between md:justify-end flex-wrap">
          
          {/* Tactical Army Dark Mode Toggle Button */}
          <button
            onClick={handleToggle}
            className={`px-3 py-2 rounded-2xl border text-xs font-black transition-all flex items-center gap-2 cursor-pointer shadow-sm hover:scale-105 active:scale-95 ${
              isTacticalMode
                ? 'bg-[#122316] border-[#22C55E] text-[#00FF85] shadow-[0_0_15px_rgba(34,197,94,0.3)] font-mono'
                : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
            }`}
            title={isTacticalMode ? "Switch to Standard Light Mode" : "Switch to Tactical Army Dark Mode (Game Vibe)"}
          >
            <Crosshair className={`w-4 h-4 ${isTacticalMode ? 'text-[#00FF85] animate-spin' : 'text-gray-500'}`} />
            <span>{isTacticalMode ? '🎯 TACTICAL OPS' : '☀️ STANDARD'}</span>
          </button>

          {/* Pill Search Input */}
          <div className="relative w-full sm:w-72">
            <Search className={`w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 ${isTacticalMode ? 'text-[#4B7052]' : 'text-gray-400'}`} />
            <input
              type="text"
              value={searchQuery || ''}
              onChange={(e) => setSearchQuery && setSearchQuery(e.target.value)}
              placeholder={isTacticalMode ? "Search missions, intel, PYQs..." : "Search for classes, tasks, etc..."}
              className={`w-full rounded-full py-2.5 pl-11 pr-4 text-xs sm:text-sm placeholder-gray-500 focus:outline-none transition-colors ${
                isTacticalMode 
                  ? 'bg-[#0B130E] border border-[#1F3826] text-[#86EFAC] focus:border-[#22C55E] font-mono shadow-[0_0_10px_rgba(34,197,94,0.1)]' 
                  : 'bg-white border border-gray-200/90 text-gray-800 shadow-sm focus:border-gray-400'
              }`}
            />
          </div>

          {/* Notification Bell Pill */}
          <button 
            title={urgentCount > 0 ? `${urgentCount} urgent topic quizzes pending` : "No urgent notifications"}
            className={`relative w-10 h-10 rounded-2xl border flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
              isTacticalMode 
                ? 'bg-[#0B130E] border-[#1F3826] text-[#86EFAC] hover:text-[#00FF85] hover:border-[#22C55E]' 
                : 'bg-white border-gray-200/90 text-gray-600 hover:text-gray-900 shadow-sm hover:bg-gray-50'
            }`}
          >
            <Bell className="w-4 h-4" />
            {urgentCount > 0 && (
              <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-[#080C09] animate-pulse" />
            )}
          </button>

          {/* Settings button */}
          <button
            onClick={onOpenSettings}
            title="Settings & API Configuration"
            className={`w-10 h-10 rounded-2xl border flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
              isTacticalMode 
                ? 'bg-[#0B130E] border-[#1F3826] text-[#86EFAC] hover:text-[#00FF85] hover:border-[#22C55E]' 
                : 'bg-white border-gray-200/90 text-gray-600 hover:text-gray-900 shadow-sm hover:bg-gray-50'
            }`}
          >
            <Settings className="w-4 h-4" />
          </button>

          {/* Profile Avatar Button (Clickable) */}
          {studentProfile && (
            <button
              onClick={onOpenProfile}
              title={`Edit Profile (${displayName})`}
              className={`w-10 h-10 rounded-2xl p-0.5 border shadow-sm transition-all shrink-0 overflow-hidden flex items-center justify-center cursor-pointer ${
                isTacticalMode 
                  ? 'bg-[#0B130E] border-[#22C55E] hover:ring-2 hover:ring-[#00FF85]' 
                  : 'bg-white border-gray-200/90 hover:ring-2 hover:ring-accentYellow'
              }`}
            >
              <img
                src={studentProfile.avatar}
                alt={displayName}
                className="w-full h-full object-cover rounded-[14px]"
                onError={(e) => {
                  e.currentTarget.src = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80";
                }}
              />
            </button>
          )}

          {/* Log Out button */}
          {onLogout && (
            <button
              onClick={onLogout}
              title="Sign Out"
              className={`w-10 h-10 rounded-2xl border flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                isTacticalMode 
                  ? 'bg-[#0B130E] border-[#1F3826] text-gray-500 hover:text-rose-400 hover:border-rose-900' 
                  : 'bg-white border-gray-200/90 text-gray-400 hover:text-rose-600 shadow-sm hover:bg-rose-50'
              }`}
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
