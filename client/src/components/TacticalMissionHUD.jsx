import React, { useState, useEffect } from 'react';
import { 
  Crosshair, 
  Radio, 
  ShieldAlert, 
  Activity, 
  Terminal, 
  Wifi, 
  Cpu, 
  Zap, 
  Compass,
  Volume2,
  VolumeX,
  Target
} from 'lucide-react';
import tacticalAudio from '../utils/tacticalAudio';

export default function TacticalMissionHUD({ 
  currentSubject, 
  readinessPct = 0, 
  completedChapters = 0, 
  totalChapters = 6,
  onLaunchQuiz,
  onViewNotes,
  onViewPYQ
}) {
  const [missionTime, setMissionTime] = useState({
    hours: '01',
    minutes: '14',
    seconds: '06',
    ms: '03'
  });
  const [isMuted, setIsMuted] = useState(tacticalAudio.isMuted());

  // Real-time military telemetry mission clock
  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      const hrs = String(now.getHours()).padStart(2, '0');
      const mins = String(now.getMinutes()).padStart(2, '0');
      const secs = String(now.getSeconds()).padStart(2, '0');
      const ms = String(Math.floor(now.getMilliseconds() / 10)).padStart(2, '0');
      setMissionTime({ hours: hrs, minutes: mins, seconds: secs, ms });
    }, 45);

    return () => clearInterval(timer);
  }, []);

  const handleToggleAudio = () => {
    const muted = tacticalAudio.toggleMute();
    setIsMuted(muted);
  };

  // Determine Operative Rank based on preparation progress
  const getRankInfo = (pct) => {
    if (pct >= 85) return { title: 'FIELD COMMANDER', level: 'DEFCON 1', color: 'text-emerald-400' };
    if (pct >= 60) return { title: 'CAPTAIN (COMBAT READY)', level: 'DEFCON 2', color: 'text-amber-400' };
    if (pct >= 30) return { title: 'TACTICAL SPECIALIST', level: 'DEFCON 3', color: 'text-cyan-400' };
    return { title: 'RECON OPERATIVE / CADET', level: 'DEFCON 4', color: 'text-emerald-500' };
  };

  const rank = getRankInfo(readinessPct);

  return (
    <div className="w-full bg-[#080C09] border-2 border-[#1F3826] rounded-3xl p-4 sm:p-6 text-[#DCFCE7] shadow-[0_0_30px_rgba(34,197,94,0.12)] font-mono relative overflow-hidden tactical-hud-bracket">
      {/* Background Matrix Grid */}
      <div 
        className="absolute inset-0 pointer-events-none opacity-20"
        style={{
          backgroundImage: 'linear-gradient(rgba(34, 197, 94, 0.15) 1px, transparent 1px), linear-gradient(90deg, rgba(34, 197, 94, 0.15) 1px, transparent 1px)',
          backgroundSize: '24px 24px'
        }}
      />

      {/* TOP ROW: Telemetry Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[#1F3826] gap-3 relative z-10">
        <div className="flex items-center gap-3">
          <div className="w-3 h-3 rounded-full bg-[#22C55E] animate-ping" />
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black tracking-widest text-[#22C55E] uppercase">
                [ TACTICAL COMMAND CENTER // THEATRE OPERATIONS ]
              </span>
              <span className="px-2 py-0.5 rounded bg-[#16271B] border border-[#22C55E]/40 text-[#22C55E] text-[9px] font-black">
                {rank.level}
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-black tracking-wider text-white font-sans mt-0.5">
              SECTOR 5: {currentSubject?.name?.toUpperCase() || 'DISTRIBUTED COMPUTING OPS'}
            </h3>
          </div>
        </div>

        {/* Live Audio & Grid Telemetry Badges */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleToggleAudio}
            className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              !isMuted 
                ? 'bg-[#18311F] border-[#22C55E] text-[#00FF85] shadow-[0_0_10px_rgba(34,197,94,0.3)]' 
                : 'bg-[#101712] border-[#263D2B] text-gray-400'
            }`}
            title="Toggle Tactical Audio Synthesizer"
          >
            {!isMuted ? <Volume2 className="w-3.5 h-3.5 text-[#00FF85]" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>SFX: {!isMuted ? 'ENGAGED' : 'MUTED'}</span>
          </button>

          <span className="px-2.5 py-1 rounded-lg bg-[#111A13] border border-[#1F3826] text-[10px] text-[#86EFAC] hidden md:inline-flex items-center gap-1">
            <Radio className="w-3 h-3 text-[#22C55E] animate-pulse" />
            SEC-LINK: 28.61° N // 77.20° E
          </span>
        </div>
      </div>

      {/* CENTER HUD: 3-Column Military Radar & Telemetry Display (matching image) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 my-4 relative z-10">
        
        {/* PANEL 1: Military Digital Clock & CPU Telemetry (4 Cols) */}
        <div className="lg:col-span-4 bg-[#0B130D] border border-[#1F3826] rounded-2xl p-4 flex flex-col justify-between">
          <div>
            <div className="text-[10px] text-[#6B8F71] font-bold uppercase tracking-wider mb-2 flex items-center justify-between">
              <span>MISSION TIME ELAPSED</span>
              <span className="text-[#22C55E]">ZULU SYNC</span>
            </div>

            {/* Large Digital Clock Segment Boxes (as in reference image) */}
            <div className="grid grid-cols-4 gap-1.5 mb-4 text-center">
              <div className="bg-[#070D08] border border-[#22C55E]/40 rounded-lg p-2">
                <span className="block text-xl sm:text-2xl font-black text-white">{missionTime.hours}</span>
                <span className="text-[8px] text-[#6B8F71] uppercase">HOURS</span>
              </div>
              <div className="bg-[#070D08] border border-[#22C55E]/40 rounded-lg p-2">
                <span className="block text-xl sm:text-2xl font-black text-white">{missionTime.minutes}</span>
                <span className="text-[8px] text-[#6B8F71] uppercase">MINS</span>
              </div>
              <div className="bg-[#070D08] border border-[#22C55E]/40 rounded-lg p-2">
                <span className="block text-xl sm:text-2xl font-black text-[#00FF85]">{missionTime.seconds}</span>
                <span className="text-[8px] text-[#6B8F71] uppercase">SECS</span>
              </div>
              <div className="bg-[#070D08] border border-[#22C55E]/40 rounded-lg p-2">
                <span className="block text-xl sm:text-2xl font-black text-[#86EFAC]">{missionTime.ms}</span>
                <span className="text-[8px] text-[#6B8F71] uppercase">MS</span>
              </div>
            </div>

            {/* Performance Bar Monitor (matching image R55 Server) */}
            <div className="space-y-2 border-t border-[#1F3826] pt-3 text-[11px]">
              <div className="flex justify-between text-[#86EFAC]">
                <span>RAM SLOT 1..4: 128GB</span>
                <span className="text-[#00FF85]">ONLINE</span>
              </div>
              <div className="flex justify-between text-[#86EFAC]">
                <span>OPERATIVE RANK:</span>
                <span className="font-bold text-[#FACC15]">{rank.title}</span>
              </div>
              {/* Animated mini CPU load bars */}
              <div className="grid grid-cols-4 gap-1.5 pt-1">
                {[65, 82, 45, 90].map((val, idx) => (
                  <div key={idx} className="bg-[#080E09] p-1.5 rounded border border-[#1B3120] text-center">
                    <div className="h-10 bg-[#0A160D] rounded flex items-end overflow-hidden mb-1">
                      <div 
                        className="w-full bg-[#22C55E] transition-all duration-500" 
                        style={{ height: `${val}%` }} 
                      />
                    </div>
                    <span className="text-[9px] text-[#6B8F71]">CPU {idx + 1}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* PANEL 2: Tactical Global Map & Frequency Spectrum (5 Cols) */}
        <div className="lg:col-span-5 bg-[#0B130D] border border-[#1F3826] rounded-2xl p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-[10px] text-[#6B8F71] font-bold uppercase tracking-wider mb-2">
              <span className="flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-[#22C55E]" />
                GLOBAL THEATRE // ACTIVE RECON
              </span>
              <span className="text-[#00FF85]">TARGET ACQUIRED</span>
            </div>

            {/* Vector World Grid Simulation with Target Crosshairs */}
            <div className="relative h-28 bg-[#070D08] border border-[#1A2E20] rounded-xl overflow-hidden flex items-center justify-center">
              {/* World Map SVG representation */}
              <svg className="w-full h-full opacity-35 text-[#22C55E]" viewBox="0 0 400 160" fill="currentColor">
                <path d="M50,40 Q70,30 90,45 T130,55 T160,35 Q180,50 200,45 T250,55 T300,40 T350,60 T380,45 L380,100 Q360,120 320,110 T260,115 T210,130 T150,110 T90,125 T40,110 Z" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="3,3" />
                <circle cx="120" cy="65" r="4" fill="#00FF85" className="animate-ping" />
                <circle cx="120" cy="65" r="2" fill="#FFFFFF" />
                <circle cx="280" cy="50" r="3" fill="#EAB308" />
                <circle cx="340" cy="90" r="3" fill="#22C55E" />
              </svg>

              {/* Target HUD crosshairs */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-20 h-20 border border-[#22C55E]/30 rounded-full flex items-center justify-center">
                  <div className="w-10 h-10 border border-[#00FF85]/60 rounded-full" />
                  <div className="w-full h-0.5 bg-[#22C55E]/20 absolute" />
                  <div className="h-full w-0.5 bg-[#22C55E]/20 absolute" />
                </div>
              </div>

              <div className="absolute bottom-2 left-2.5 text-[9px] text-[#86EFAC] bg-[#0A150D]/80 px-2 py-0.5 rounded border border-[#1F3826]">
                LOCK: {currentSubject?.code || 'DC-CS301'} • EXAM TARGET: NOV 2026
              </div>
            </div>

            {/* Real-time Frequency Spectrum Analyzer bars (matching image) */}
            <div className="mt-3 pt-2 border-t border-[#1F3826]">
              <div className="flex items-center justify-between text-[10px] text-[#86EFAC] mb-1.5 font-bold">
                <span>FREQUENCY TELEMETRY (A / B / C / D)</span>
                <span className="text-[#00FF85]">{readinessPct}% SIGNAL PURITY</span>
              </div>
              <div className="flex items-end gap-1 h-8 bg-[#070D08] p-1 rounded border border-[#1A2E20]">
                {[30, 45, 75, 60, 95, 40, 85, 55, 70, 90, 65, 80, 50, 85, 95, 60, 45, 70, 85, 90].map((h, i) => (
                  <div 
                    key={i} 
                    className="flex-1 bg-[#22C55E] rounded-t-xs opacity-85 transition-all duration-300"
                    style={{ height: `${(h * readinessPct) / 100 || 20}%` }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* PANEL 3: Rotating Radar Sonar & Combat Readiness Dial (3 Cols) */}
        <div className="lg:col-span-3 bg-[#0B130D] border border-[#1F3826] rounded-2xl p-4 flex flex-col justify-between items-center text-center">
          <div className="w-full">
            <div className="flex items-center justify-between text-[10px] text-[#6B8F71] font-bold uppercase tracking-wider mb-2">
              <span>RADAR SCAN</span>
              <span className="text-[#22C55E]">ACTIVE</span>
            </div>

            {/* Radar Circle with Rotating Sonar Sweep (matching image) */}
            <div className="w-24 h-24 sm:w-28 sm:h-28 mx-auto my-2 rounded-full border-2 border-[#1E3E26] relative flex items-center justify-center bg-[#060B07] shadow-[inset_0_0_20px_rgba(34,197,94,0.15)] overflow-hidden">
              {/* Concentric rings */}
              <div className="w-16 h-16 rounded-full border border-[#22C55E]/30" />
              <div className="w-8 h-8 rounded-full border border-[#22C55E]/50" />
              
              {/* Cross lines */}
              <div className="w-full h-[1px] bg-[#22C55E]/20 absolute" />
              <div className="h-full w-[1px] bg-[#22C55E]/20 absolute" />

              {/* Rotating radar sweep gradient */}
              <div 
                className="absolute inset-0 rounded-full animate-radar-sweep pointer-events-none"
                style={{
                  background: 'conic-gradient(from 0deg, rgba(34, 197, 94, 0.45) 0deg, transparent 60deg, transparent 360deg)'
                }}
              />

              {/* Centered Readiness Percentage */}
              <div className="relative z-10 text-center">
                <span className="text-xl sm:text-2xl font-black text-white font-orbitron drop-shadow-[0_0_8px_rgba(34,197,94,0.8)]">
                  {readinessPct}%
                </span>
                <span className="block text-[8px] text-[#86EFAC] font-bold">READY</span>
              </div>
            </div>

            <div className="text-[11px] text-[#86EFAC] mt-1 font-semibold">
              {completedChapters} OF {totalChapters} UNITS SECURED
            </div>
          </div>

          <div className="w-full pt-3 border-t border-[#1F3826]">
            <span className="text-[10px] text-[#6B8F71] uppercase tracking-wider block mb-1">
              DATA READ: {currentSubject?.code || 'DC'}
            </span>
            <div className="w-full bg-[#070D08] h-2 rounded-full overflow-hidden border border-[#1F3826]">
              <div 
                className="bg-gradient-to-r from-[#22C55E] to-[#00FF85] h-full transition-all duration-700 shadow-[0_0_8px_rgba(34,197,94,0.8)]"
                style={{ width: `${readinessPct}%` }}
              />
            </div>
          </div>
        </div>

      </div>

      {/* BOTTOM ACTION BAR: Tactical Combat Operations Buttons */}
      <div className="pt-3 border-t border-[#1F3826] flex flex-wrap items-center justify-between gap-3 relative z-10">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#00FF85] animate-ping" />
          <span className="text-xs font-bold text-[#86EFAC]">
            TACTICAL PROTOCOL: SOLVE QUESTIONS & EARN COMBAT VALOR
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => {
              tacticalAudio.playTacticalBeep(1100);
              if (onLaunchQuiz) onLaunchQuiz();
            }}
            className="px-4 py-2 rounded-xl bg-[#22C55E] hover:bg-[#16A34A] text-[#080C09] font-black text-xs transition-all shadow-[0_0_15px_rgba(34,197,94,0.5)] flex items-center gap-1.5 cursor-pointer hover:scale-105 active:scale-95 uppercase tracking-wider font-orbitron"
          >
            <Zap className="w-3.5 h-3.5 fill-current" />
            <span>Launch Combat Quiz</span>
          </button>

          <button
            onClick={() => {
              tacticalAudio.playTacticalBeep(880);
              if (onViewPYQ) onViewPYQ();
            }}
            className="px-4 py-2 rounded-xl bg-[#112216] hover:bg-[#18311F] text-[#00FF85] border border-[#22C55E] font-black text-xs transition-all flex items-center gap-1.5 cursor-pointer hover:scale-105 active:scale-95 uppercase tracking-wider"
          >
            <Target className="w-3.5 h-3.5 text-[#00FF85]" />
            <span>Decrypt PYQs (Past Papers)</span>
          </button>

          <button
            onClick={() => {
              tacticalAudio.playTacticalBeep(750);
              if (onViewNotes) onViewNotes();
            }}
            className="px-4 py-2 rounded-xl bg-[#0F1711] hover:bg-[#16251A] text-white border border-[#1F3826] font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer hover:scale-105 active:scale-95 uppercase tracking-wider"
          >
            <Terminal className="w-3.5 h-3.5 text-[#86EFAC]" />
            <span>Field Dossier Notes</span>
          </button>
        </div>
      </div>
    </div>
  );
}
