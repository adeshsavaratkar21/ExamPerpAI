import React, { useState, useEffect } from 'react';
import { Shield, Radio, Volume2, VolumeX, Crosshair, Award, Terminal } from 'lucide-react';
import tacticalAudio from '../../utils/tacticalAudio';

export default function TacticalMissionHUD({ isTacticalMode = true, onToggleTacticalMode }) {
  const [hudTime, setHudTime] = useState('');
  const [isMuted, setIsMuted] = useState(() => tacticalAudio.isMuted());

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const ss = String(now.getSeconds()).padStart(2, '0');
      const ms = String(Math.floor(now.getMilliseconds() / 10)).padStart(2, '0');
      setHudTime(`${hh}:${mm}:${ss}:${ms}`);
    };
    updateClock();
    const interval = setInterval(updateClock, 50);
    return () => clearInterval(interval);
  }, []);

  const handleToggleSound = () => {
    const muted = tacticalAudio.toggleMute();
    setIsMuted(muted);
    if (!muted) tacticalAudio.playTacticalBlip(900);
  };

  return (
    <div className="relative mb-5 p-3 sm:p-4 rounded-2xl bg-gradient-to-r from-[#111D13] via-[#162719] to-[#0F1A11] border border-[#2B4830] shadow-army-card overflow-hidden">
      {/* Tactical scanline */}
      <div className="tactical-scanline" />

      <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        
        {/* Left: Indian Army Insignia & Operation Status */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#203924] border border-[#3E6645] flex items-center justify-center text-[#D4AF37] font-black text-lg shadow-sm">
            <Shield className="w-5 h-5 text-[#E5C158]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] font-black tracking-widest text-[#86EFAC] uppercase">
                BHARATIYA SENA // SPEC-OPS HUD
              </span>
              <span className="px-1.5 py-0.2 rounded bg-[#354522] border border-[#4B5320] text-[#FDE047] font-mono text-[9px] font-black tracking-wider uppercase">
                DEFCON 1
              </span>
            </div>
            <h3 className="font-orbitron font-bold text-sm tracking-wide text-white uppercase flex items-center gap-2 mt-0.5">
              <span>TARGET: SEMESTER 5 EXCELLENCE</span>
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping inline-block" />
            </h3>
          </div>
        </div>

        {/* Center: Mission Motto & Telemetry */}
        <div className="hidden lg:flex items-center gap-6 font-mono text-xs">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0B140D] border border-[#2B4830]">
            <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
            <span className="text-[#C5DCC7] text-[11px]">WAR ROOM GRID:</span>
            <span className="text-[#FDE047] font-bold text-[11px]">GRID-28.61 // NEW DELHI</span>
          </div>

          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0B140D] border border-[#2B4830]">
            <Terminal className="w-3.5 h-3.5 text-[#E5C158]" />
            <span className="text-[#C5DCC7] text-[11px]">MOTTO:</span>
            <span className="text-white font-extrabold text-[11px]">VALOUR &amp; WISDOM</span>
          </div>
        </div>

        {/* Right: Digital Military Clock & Audio / HUD controls */}
        <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end">
          {/* Tactical Digital Clock */}
          <div className="px-3 py-1 rounded-xl bg-[#09110B] border border-[#27442B] font-mono text-emerald-400 text-xs sm:text-sm font-black tracking-widest shadow-inner">
            {hudTime || '00:00:00:00'}
          </div>

          {/* Sound Toggle */}
          <button
            onClick={handleToggleSound}
            title={isMuted ? "Enable Tactical Audio Feedback" : "Mute Tactical Audio"}
            className="p-2 rounded-xl bg-[#1C3220] hover:bg-[#25422A] border border-[#2B4830] text-[#C5DCC7] hover:text-white transition-colors"
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
          </button>

          {/* Mode Switcher */}
          {onToggleTacticalMode && (
            <button
              onClick={() => {
                tacticalAudio.playTacticalBlip(750);
                onToggleTacticalMode();
              }}
              className="px-2.5 py-1.5 rounded-xl bg-[#3D4C28] hover:bg-[#4B5320] border border-[#5A7339] text-[#FEF08A] font-mono text-[10px] font-black tracking-wider uppercase flex items-center gap-1.5 transition-all shadow-xs"
            >
              <Crosshair className="w-3 h-3 text-[#E5C158]" />
              <span>EXIT HUD</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
