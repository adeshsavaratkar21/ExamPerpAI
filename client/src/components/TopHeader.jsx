import React from 'react';
import { Search, Bell, Settings, LogOut, Crosshair, Shield } from 'lucide-react';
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

  const handleToggleMode = () => {
    tacticalAudio.playTacticalBlip(800);
    if (onToggleTacticalMode) onToggleTacticalMode();
  };

  return (
    <header className="mb-6">
      {/* Top Row: Personalized Greeting + Tactical Toggle + Search Bar + Bell + Settings */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        
        {/* Personalized Greeting */}
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className={`text-xl sm:text-2xl font-black tracking-tight flex items-center gap-2 ${
              isTacticalMode ? 'text-white font-orbitron' : 'text-gray-900'
            }`}>
              {isTacticalMode ? `OPERATIVE ${displayName.toUpperCase()}` : `Hello ${displayName}`}
              <span className="text-amber-400">👋</span>
            </h1>
            
            {/* Tactical Status Pill */}
            {isTacticalMode && (
              <span className="px-2 py-0.5 rounded-full bg-[#2A3F1F] border border-[#4B5E28] text-[#FDE047] font-mono text-[9px] font-black tracking-wider uppercase">
                [DEFCON 1]
              </span>
            )}
          </div>
          
          <p className={`text-xs sm:text-sm font-medium mt-0.5 ${
            isTacticalMode ? 'text-[#A7CCA9] font-mono' : 'text-gray-400'
          }`}>
            {isTacticalMode 
              ? 'MILITARY COMMAND OPS // TARGET: SEMESTER 5 EXCELLENCE 🎯' 
              : "Let's learn something new today !"}
          </p>
        </div>

        {/* Tactical Controls & Search Bar */}
        <div className="flex items-center gap-2.5 w-full md:w-auto justify-between md:justify-end flex-wrap">
          
          {/* Tactical Mode Toggle Pill */}
          <button
            onClick={handleToggleMode}
            title={isTacticalMode ? "Switch to Standard View" : "Engage Indian Army Tactical Dark Mode"}
            className={`px-3 py-2 rounded-2xl text-xs font-black flex items-center gap-2 transition-all shadow-xs shrink-0 cursor-pointer ${
              isTacticalMode
                ? 'bg-[#3D4C28] hover:bg-[#4B5320] text-[#FEF08A] border border-[#5A7339] shadow-army-gold'
                : 'bg-white hover:bg-gray-50 text-gray-800 border border-gray-200 shadow-sm'
            }`}
          >
            <Shield className={`w-3.5 h-3.5 ${isTacticalMode ? 'text-[#86EFAC]' : 'text-emerald-600'}`} />
            <span className="font-mono text-[11px] font-black tracking-wider">
              {isTacticalMode ? 'TACTICAL OPS' : 'ARMY MODE'}
            </span>
            <span className={`w-2 h-2 rounded-full ${isTacticalMode ? 'bg-[#22C55E] animate-pulse' : 'bg-gray-400'}`} />
          </button>

          {/* Pill Search Input */}
          <div className="relative w-full sm:w-72">
            <Search className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${
              isTacticalMode ? 'text-[#86EFAC]' : 'text-gray-400'
            }`} />
            <input
              type="text"
              value={searchQuery || ''}
              onChange={(e) => setSearchQuery && setSearchQuery(e.target.value)}
              placeholder={isTacticalMode ? "Search missions, intel, PYQs..." : "Search for classes, tasks, etc..."}
              className={`w-full rounded-full py-2 pl-10 pr-4 text-xs sm:text-sm font-medium focus:outline-none transition-colors ${
                isTacticalMode
                  ? 'bg-[#0E1A11] border border-[#2B4830] text-white placeholder-[#789A7E] focus:border-[#4B5320] focus:ring-1 focus:ring-[#86EFAC]/30'
                  : 'bg-white border border-gray-200/90 text-gray-800 placeholder-gray-400 focus:border-gray-400 shadow-sm'
              }`}
            />
          </div>

          {/* Notification Bell Pill */}
          <button 
            title={urgentCount > 0 ? `${urgentCount} urgent topic quizzes pending` : "No urgent notifications"}
            className={`relative w-9 h-9 rounded-2xl flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
              isTacticalMode
                ? 'bg-[#142317] hover:bg-[#1C3220] border border-[#2B4830] text-[#C5DCC7] hover:text-white'
                : 'bg-white border border-gray-200/90 text-gray-600 hover:text-gray-900 shadow-sm hover:bg-gray-50'
            }`}
          >
            <Bell className="w-4 h-4" />
            {urgentCount > 0 && (
              <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-black animate-pulse" />
            )}
          </button>

          {/* Settings button */}
          <button
            onClick={() => {
              tacticalAudio.playTacticalBlip(700);
              onOpenSettings();
            }}
            title="Settings & API Configuration"
            className={`w-9 h-9 rounded-2xl flex items-center justify-center transition-colors shrink-0 ${
              isTacticalMode
                ? 'bg-[#142317] hover:bg-[#1C3220] border border-[#2B4830] text-[#C5DCC7] hover:text-white'
                : 'bg-white border border-gray-200/90 text-gray-600 hover:text-gray-900 shadow-sm hover:bg-gray-50'
            }`}
          >
            <Settings className="w-4 h-4" />
          </button>

          {/* Profile Avatar Button (Clickable) */}
          {studentProfile && (
            <button
              onClick={() => {
                tacticalAudio.playTacticalBlip(700);
                onOpenProfile();
              }}
              title={`Edit Operative Profile (${displayName})`}
              className={`w-9 h-9 rounded-2xl p-0.5 shadow-sm transition-all shrink-0 overflow-hidden flex items-center justify-center ${
                isTacticalMode
                  ? 'bg-[#142317] border border-[#2B4830] hover:ring-2 hover:ring-[#86EFAC]'
                  : 'bg-white border border-gray-200/90 hover:ring-2 hover:ring-accentYellow'
              }`}
            >
              <img
                src={studentProfile.avatar}
                alt={displayName}
                className="w-full h-full object-cover rounded-[12px]"
                onError={(e) => {
                  e.currentTarget.src = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80";
                }}
              />
            </button>
          )}

          {/* Log Out button */}
          {onLogout && (
            <button
              onClick={() => {
                tacticalAudio.playTacticalBlip(550);
                onLogout();
              }}
              title="Sign Out"
              className={`w-9 h-9 rounded-2xl flex items-center justify-center transition-colors shrink-0 ${
                isTacticalMode
                  ? 'bg-[#142317] hover:bg-rose-950/60 border border-[#2B4830] text-[#C5DCC7] hover:text-rose-400'
                  : 'bg-white border border-gray-200/90 text-gray-400 hover:text-rose-600 shadow-sm hover:bg-rose-50'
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
