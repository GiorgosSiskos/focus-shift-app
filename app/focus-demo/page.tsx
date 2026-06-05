"use client";

import React, { useRef, useState, useEffect } from 'react';
import { FocusShiftProvider } from '../../context/FocusShiftContext';
import { useFocusShift } from '../../hooks/useFocusShift';
import { AdaptiveContainer } from '../../components/AdaptiveContainer';

interface EmployeeLog {
  id: string;
  employeeName: string;
  date: string;
  totalTime: string;
  unfocusedTime: string;
  avgScore: number;
  status: string;
  badges: string[];
}

function DashboardContent() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { state, focusScore, cameraStatus, startTracking, stopTracking, forceState } = useFocusShift(canvasRef);

  // --- CORE STATES ---
  const [currentView, setCurrentView] = useState<'employee' | 'employer'>('employee');
  const [employeeName, setEmployeeName] = useState('Γιώργος Παπαδόπουλος');
  const [totalSeconds, setTotalSeconds] = useState(0);
  const [distractedSeconds, setDistractedSeconds] = useState(0);
  const [scoresList, setScoresList] = useState<number[]>([]);
  const [database, setDatabase] = useState<EmployeeLog[]>([]);

  // --- FEATURE 1: SMART BREAK STATES ---
  const [continuousFatigueSeconds, setContinuousFatigueSeconds] = useState(0);
  const [isBreakLocked, setIsBreakLocked] = useState(false);

  // --- FEATURE 2: NEURO-AUDIO INTEGRATION STATES ---
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscillatorRef = useRef<OscillatorNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);

  // --- FEATURE 3: GAMIFICATION STATES ---
  const [focusStreak, setFocusStreak] = useState(0);
  const [unlockedBadges, setUnlockedBadges] = useState<string[]>([]);

  // --- FEATURE 4: SMART NOTIFICATIONS STATES ---
  const [mockNotification, setMockNotification] = useState<string | null>(null);
  const [blockedNotificationsCount, setBlockedNotificationsCount] = useState(0);

  // Φόρτωση δεδομένων της βάσης (localStorage)
  useEffect(() => {
    const savedLogs = localStorage.getItem('focus_shift_v2_db');
    if (savedLogs) {
      setDatabase(JSON.parse(savedLogs));
    } else {
      const initialMock: EmployeeLog[] = [
        { id: '1', employeeName: 'Ελένη Καρρά', date: 'Πριν από 1 ώρα', totalTime: '4ώ 20λ', unfocusedTime: '15λ', avgScore: 88, status: 'High Productivity', badges: ['Deep Work Master', 'Notification Shield'] },
        { id: '2', employeeName: 'Νίκος Λεοντής', date: 'Πριν από 2 ώρες', totalTime: '2ώ 10λ', unfocusedTime: '1ώ 05λ', avgScore: 52, status: 'High Distraction', badges: [] },
      ];
      localStorage.setItem('focus_shift_v2_db', JSON.stringify(initialMock));
      setDatabase(initialMock);
    }
  }, []);

  // --- AUDIO GENERATOR ENGINE (Binaural Beats Synth) ---
  const startNeuroAudio = () => {
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      if (!oscillatorRef.current && audioCtxRef.current) {
        const ctx = audioCtxRef.current;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(140, ctx.currentTime); // 140Hz Brain Focus Wave
        gain.gain.setValueAtTime(0.04, ctx.currentTime); // Πολύ απαλή ένταση
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        oscillatorRef.current = osc;
        gainNodeRef.current = gain;
        setIsAudioPlaying(true);
      }
    } catch (e) { console.error("Audio synth error", e); }
  };

  const stopNeuroAudio = () => {
    if (oscillatorRef.current) {
      try { oscillatorRef.current.stop(); } catch(e){}
      oscillatorRef.current.disconnect();
      oscillatorRef.current = null;
      setIsAudioPlaying(false);
    }
  };

  // --- ΚΕΝΤΡΙΚΟ LIVE TIMING & LOGIC LOOP ---
  useEffect(() => {
    let interval: NodeJS.Timeout;

    if (cameraStatus === 'active' && !isBreakLocked) {
      interval = setInterval(() => {
        setTotalSeconds(prev => prev + 1);
        setScoresList(prev => [...prev, focusScore]);

        // 1. Έλεγχος Focus & Gamification Streaks
        if (state === 'focused') {
          setFocusStreak(prev => {
            const next = prev + 1;
            if (next === 10 && !unlockedBadges.includes('Deep Work Master')) {
              setUnlockedBadges(b => [...b, 'Deep Work Master']);
            }
            return next;
          });
          setContinuousFatigueSeconds(0);
        } else {
          setFocusStreak(0); // Σπάει το streak
        }

        // 2. Έλεγχος Distraction & Audio Activation
        if (state === 'distracted') {
          setDistractedSeconds(prev => prev + 1);
          setContinuousFatigueSeconds(0);
          startNeuroAudio(); // Ενεργοποίηση Lo-Fi Ήχου Focus αυτόματα
        } else if (state !== 'distracted') {
          stopNeuroAudio(); // Κλείσιμο ήχου αν διορθωθεί
        }

        // 3. Έλεγχος Fatigue & Smart Break Trigger
        if (state === 'fatigued') {
          setDistractedSeconds(prev => prev + 1);
          setContinuousFatigueSeconds(prev => {
            const next = prev + 1;
            if (next >= 8) { // Αν μείνει κουρασμένος για 8 δευτερόλεπτα (Επιτάχυνση για το Demo)
              setIsBreakLocked(true);
              stopTracking();
            }
            return next;
          });
        }

      }, 1000);
    }

    return () => clearInterval(interval);
  }, [cameraStatus, state, focusScore, isBreakLocked, unlockedBadges]);

  // --- FEATURE 4: SMART NOTIFICATIONS SIMULATOR ---
  useEffect(() => {
    let notifInterval: NodeJS.Timeout;

    if (cameraStatus === 'active' && !isBreakLocked) {
      notifInterval = setInterval(() => {
        const messages = [
          "Slack: Μήνυμα από τον Manager: 'Έχεις έτοιμο το report;'",
          "Email: Επείγουσα ειδοποίηση από Client",
          "Facebook: Ο Νίκος σχολίασε τη δημοσίευσή σου"
        ];
        const randomMsg = messages[Math.floor(Math.random() * messages.length)];

        if (state === 'focused') {
          // Μπλοκάρισμα ειδοποίησης
          setBlockedNotificationsCount(prev => {
            const next = prev + 1;
            if (next === 3 && !unlockedBadges.includes('Notification Shield')) {
              setUnlockedBadges(b => [...b, 'Notification Shield']);
            }
            return next;
          });
        } else {
          // Εμφάνιση ειδοποίησης
          setMockNotification(randomMsg);
          setTimeout(() => setMockNotification(null), 4000);
        }
      }, 7000); // Trigger κάθε 7 δευτερόλεπτα
    }

    return () => clearInterval(notifInterval);
  }, [cameraStatus, state, isBreakLocked, unlockedBadges]);

  // --- ΑΠΟΘΗΚΕΥΣΗ ΣΤΗ ΒΑΣΗ ΕΡΓΟΔΟΤΗ ---
  const handleSaveSession = () => {
    if (totalSeconds === 0) return alert("Δεν υπάρχει καταγεγραμμένος χρόνος.");
    
    stopTracking();
    stopNeuroAudio();

    const avg = scoresList.length > 0 ? Math.round(scoresList.reduce((a, b) => a + b, 0) / scoresList.length) : focusScore;
    let finalStatus = 'High Productivity';
    if (avg < 50) finalStatus = 'Heavy Fatigue';
    else if (distractedSeconds / totalSeconds > 0.4) finalStatus = 'High Distraction';

    const newLog: EmployeeLog = {
      id: Date.now().toString(),
      employeeName,
      date: 'Μόλις τώρα',
      totalTime: `${Math.floor(totalSeconds / 60)}λ ${totalSeconds % 60}δ`,
      unfocusedTime: `${Math.floor(distractedSeconds / 60)}δ ${distractedSeconds % 60}δ`,
      avgScore: avg,
      status: finalStatus,
      badges: unlockedBadges
    };

    const updatedDB = [newLog, ...database];
    setDatabase(updatedDB);
    localStorage.setItem('focus_shift_v2_db', JSON.stringify(updatedDB));

    // Reset
    setTotalSeconds(0);
    setDistractedSeconds(0);
    setScoresList([]);
    setUnlockedBadges([]);
    setBlockedNotificationsCount(0);
    alert("Η συνεδρία παραδόθηκε στον εργοδότη με όλα τα Badges και τα Analytics!");
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-100 p-6 font-sans relative">
      
      {/* FEATURE 1: SMART BREAK POP-UP OVERLAY */}
      {isBreakLocked && (
        <div className="absolute inset-0 bg-black/95 z-50 backdrop-blur-2xl flex flex-col items-center justify-center text-center p-6">
          <div className="w-20 h-20 bg-rose-500/10 border border-rose-500 text-rose-500 rounded-full flex items-center justify-center text-3xl mb-6 animate-pulse">⚠️</div>
          <h1 className="text-3xl font-black text-white mb-2">CRITICAL COGNITIVE FATIGUE DETECTED</h1>
          <p className="text-slate-400 max-w-md text-sm mb-6 leading-relaxed">
            Το AI ανίχνευσε συνεχή πνευματική κόπωση για μεγάλο χρονικό διάστημα. Η οθόνη κλειδώθηκε αυτόματα για να προστατέψει την υγεία σου. Κάνε ένα διάλειμμα 5 λεπτών.
          </p>
          <button 
            onClick={() => { setIsBreakLocked(false); setContinuousFatigueSeconds(0); }}
            className="px-6 py-3 bg-white text-black font-bold rounded-xl text-xs uppercase tracking-wider hover:bg-slate-200 transition-all"
          >
            Επιστροφή στην Εργασία
          </button>
        </div>
      )}

      {/* TOP NAVIGATION */}
      <div className="mb-6 p-4 bg-slate-900/60 border border-slate-800 rounded-2xl flex flex-col sm:flex-row justify-between items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="w-2.5 h-2.5 rounded-full bg-cyan-500 animate-pulse"></div>
          <span className="font-black text-xs tracking-widest text-white uppercase">FocusShift Corporate Hub v2.0</span>
        </div>
        
        <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800">
          <button onClick={() => setCurrentView('employee')} className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${currentView === 'employee' ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:text-white'}`}>💻 Employee View</button>
          <button onClick={() => setCurrentView('employer')} className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${currentView === 'employer' ? 'bg-rose-500 text-white' : 'text-slate-400 hover:text-white'}`}>📊 Manager Dashboard</button>
        </div>
      </div>

      {/* ========================================== */}
      {/* EMPLOYEE VIEW                              */}
      {/* ========================================== */}
      {currentView === 'employee' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* MAIN COLUMN */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            
            {/* CONTROL BAR */}
            <div className="p-6 bg-slate-900/30 border border-slate-800 rounded-3xl flex flex-col md:flex-row justify-between items-center gap-4 shadow-xl">
              <div>
                <label className="text-[10px] uppercase font-bold text-slate-500 block mb-1">Employee Profile</label>
                <input type="text" value={employeeName} onChange={(e) => setEmployeeName(e.target.value)} className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs font-bold text-white focus:outline-none"/>
              </div>
              <div className="flex items-center gap-2">
                {cameraStatus !== 'active' ? (
                  <button onClick={startTracking} className="px-5 py-3 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black rounded-xl text-xs uppercase tracking-wider transition-all">Start Shift</button>
                ) : (
                  <button onClick={handleSaveSession} className="px-5 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-xl text-xs uppercase tracking-wider transition-all">💾 Submit to Database</button>
                )}
              </div>
            </div>

            {/* LIVE WORKSPACE */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <AdaptiveContainer role="sidebar">
                <div className="bg-slate-900/20 border border-slate-800/60 rounded-3xl p-5 h-[280px]">
                  <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-3">Enterprise Channels</h4>
                  <div className="space-y-1 text-xs text-slate-400">
                    <div className="p-2.5 bg-slate-900 rounded-xl text-cyan-400 border border-slate-800 font-bold"># deployment-core</div>
                    <div className="p-2.5"># analytics-stream</div>
                  </div>
                </div>
              </AdaptiveContainer>

              <div className="md:col-span-2">
                <AdaptiveContainer role="content">
                  <div className="bg-slate-900/30 border border-slate-800/60 rounded-3xl p-6 h-[280px] relative">
                    {/* FEATURE 4: SMART NOTIFICATION BLOCK INDICATOR */}
                    {state === 'focused' && cameraStatus === 'active' && (
                      <div className="absolute top-4 right-4 px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[9px] font-bold uppercase rounded-lg tracking-wider animate-pulse">
                        🛡️ Notification Shield Active
                      </div>
                    )}
                    
                    <h2 className="text-xl font-black mb-2 text-white">Active Operational Panel</h2>
                    <p className="text-slate-300 text-xs leading-relaxed mb-4">
                      Αυτός είναι ο χώρος εργασίας σου. Το σύστημα πλέον προστατεύει αυτόματα τη συγκέντρωσή σου μπλοκάροντας ειδοποιήσεις, ενεργοποιώντας νευρο-ακουστική μουσική όταν αφαιρείσαι και προτείνοντας διαλείμματα.
                    </p>

                    {/* REAL LIVE NOTIFICATION TOAST */}
                    {mockNotification && (
                      <div className="p-3 bg-slate-950 border-l-4 border-amber-500 text-slate-200 text-xs rounded-xl shadow-2xl animate-bounce mt-4 max-w-sm">
                        <span className="block font-bold text-amber-400">Incoming Distraction Alert:</span>
                        {mockNotification}
                      </div>
                    )}
                  </div>
                </AdaptiveContainer>
              </div>
            </div>

          </div>

          {/* AI AND STATS COLUMN */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            <div className="bg-slate-900/40 border border-slate-800 rounded-3xl p-5 flex flex-col gap-4">
              <h3 className="font-bold text-white text-xs uppercase tracking-wider">AI NEURAL NODE</h3>
              
              <div className="relative aspect-video w-full bg-slate-950 rounded-2xl overflow-hidden border border-slate-800 flex items-center justify-center">
                {cameraStatus !== 'active' && <span className="text-slate-600 text-xs font-mono">CAMERA OFFLINE</span>}
                <canvas ref={canvasRef} width={320} height={240} className={`w-full h-full object-cover ${cameraStatus === 'active' ? 'opacity-100' : 'opacity-0 absolute'}`} />
              </div>

              {/* TIMERS & FEATURES DISPLAY */}
              <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-2.5 font-mono text-[11px]">
                <div className="flex justify-between"><span className="text-slate-500">Total Clocked Time:</span><span className="text-slate-200 font-bold">{totalSeconds}δ</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Unfocused Time:</span><span className="text-rose-400 font-bold">{distractedSeconds}δ</span></div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Focus Streak:</span>
                  <span className="text-emerald-400 font-bold">{focusStreak}s {focusStreak >= 5 && '🔥'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Neuro-Audio Track:</span>
                  <span className={`font-bold ${isAudioPlaying ? 'text-cyan-400 animate-pulse' : 'text-slate-600'}`}>
                    {isAudioPlaying ? '🎵 FOCUS_WAVE_140HZ' : 'MUTED'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Blocked Distractions:</span>
                  <span className="text-emerald-400 font-bold">{blockedNotificationsCount}</span>
                </div>
              </div>

              {/* FEATURE 3: UNLOCKED BADGES DISPLAY */}
              {unlockedBadges.length > 0 && (
                <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl">
                  <span className="text-[9px] font-bold text-slate-500 uppercase block mb-1.5">Unlocked Gamification Badges:</span>
                  <div className="flex flex-wrap gap-1">
                    {unlockedBadges.map(b => (
                      <span key={b} className="px-2 py-0.5 bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-[9px] font-bold rounded">🏆 {b}</span>
                    ))}
                  </div>
                </div>
              )}

              {/* OVERRIDES FOR QUICK PRESENTATION */}
              <div className="flex justify-between items-center pt-2 border-t border-slate-800 text-[10px]">
                <span className="text-slate-500 font-bold uppercase">Pitch Controls:</span>
                <div className="flex gap-1">
                  <button onClick={() => forceState(95)} className="px-1.5 py-0.5 bg-slate-800 text-[9px] rounded font-bold">FOCUS</button>
                  <button onClick={() => forceState(55)} className="px-1.5 py-0.5 bg-slate-800 text-[9px] rounded font-bold">DISTRACT</button>
                  <button onClick={() => forceState(25)} className="px-1.5 py-0.5 bg-slate-800 text-[9px] rounded font-bold">FATIGUE</button>
                </div>
              </div>
            </div>
          </div>

        </div>
      )}

      {/* ========================================== */}
      {/* EMPLOYER VIEW (MANAGER DASHBOARD)          */}
      {/* ========================================== */}
      {currentView === 'employer' && (
        <div className="bg-slate-900/20 border border-slate-800 rounded-3xl p-6 shadow-2xl animate-fadeIn">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-2xl font-black text-white uppercase tracking-tight">Enterprise Staff Efficiency Center</h2>
              <p className="text-xs text-slate-400 mt-1">Real-time biometrics analytics database for corporate compliance</p>
            </div>
          </div>

          {/* MASTER ANALYTICS */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="p-4 bg-slate-900/50 border border-slate-800 rounded-2xl">
              <span className="text-slate-500 text-[10px] font-bold uppercase block">Company Efficiency Avg</span>
              <span className="text-2xl font-mono font-bold text-emerald-400 mt-1 block">
                {database.length > 0 ? Math.round(database.reduce((acc, curr) => acc + curr.avgScore, 0) / database.length) : 0}%
              </span>
            </div>
            <div className="p-4 bg-slate-900/50 border border-slate-800 rounded-2xl">
              <span className="text-slate-500 text-[10px] font-bold uppercase block">Total Badges Awarded</span>
              <span className="text-2xl font-mono font-bold text-cyan-400 mt-1 block">
                {database.reduce((acc, curr) => acc + (curr.badges?.length || 0), 0)} Badges
              </span>
            </div>
            <div className="p-4 bg-slate-900/50 border border-slate-800 rounded-2xl">
              <span className="text-slate-500 text-[10px] font-bold uppercase block">Privacy Enforcement</span>
              <span className="text-2xl font-mono font-bold text-slate-400 mt-1 block">100% Wasm Edge AI</span>
            </div>
          </div>

          {/* TABLE LOGS */}
          <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950/60">
            <table className="w-full text-left border-collapse text-xs font-mono">
              <thead>
                <tr className="bg-slate-900 text-slate-400 border-b border-slate-800 uppercase tracking-wider text-[10px] font-bold">
                  <th className="p-4">Υπάλληλος</th>
                  <th className="p-4">Ημερομηνία</th>
                  <th className="p-4">Συνολικός Χρόνος</th>
                  <th className="p-4">Χρόνος Αφαίρεσης</th>
                  <th className="p-4">Μέσος Όρος Focus</th>
                  <th className="p-4">Badges Υπαλλήλου</th>
                  <th className="p-4">AI Διάγνωση</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900">
                {database.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-900/30 transition-colors">
                    <td className="p-4 font-sans font-bold text-slate-100">{log.employeeName}</td>
                    <td className="p-4 text-slate-500">{log.date}</td>
                    <td className="p-4 text-slate-200 font-bold">{log.totalTime}</td>
                    <td className="p-4 text-rose-400">{log.unfocusedTime}</td>
                    <td className="p-4 font-bold text-cyan-400 text-sm">{log.avgScore}%</td>
                    <td className="p-4">
                      <div className="flex flex-wrap gap-1">
                        {log.badges && log.badges.length > 0 ? (
                          log.badges.map(b => (
                            <span key={b} className="px-1.5 py-0.5 bg-cyan-950/40 text-cyan-400 text-[9px] border border-cyan-900/50 rounded">🏆 {b}</span>
                          ))
                        ) : (
                          <span className="text-slate-600">-</span>
                        )}
                      </div>
                    </td>
                    <td className="p-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        log.status === 'High Productivity' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'
                      }`}>{log.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
}

export default function UltimatePresentationSuite() {
  return (
    <FocusShiftProvider>
      <DashboardContent />
    </FocusShiftProvider>
  );
}