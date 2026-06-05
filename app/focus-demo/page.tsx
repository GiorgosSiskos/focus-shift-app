"use client";
import React, { useState, useEffect, useRef } from 'react';
import { Camera, Coffee, Brain, ShieldAlert, MessageSquare, Send } from 'lucide-react';

export default function FocusShiftApp() {
  // --- States ---
  const [state, setState] = useState<'focus' | 'distracted' | 'break'>('focus');
  const [focusSeconds, setFocusSeconds] = useState(0);
  const [distractedSeconds, setDistractedSeconds] = useState(0);
  const [breakCount, setBreakCount] = useState(0);
  const [managerReply, setManagerReply] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isApprovedLeave, setIsApprovedLeave] = useState(false);
  const [inputExcuse, setInputExcuse] = useState("");

  const audioRef = useRef<HTMLAudioElement | null>(null);

  // --- AI Manager Call ---
  const askAiManager = async () => {
    if (!inputExcuse || isLoading) return;
    setIsLoading(true);
    setManagerReply("Ο AI Προϊστάμενος εξετάζει το αίτημα...");
    
    try {
      const res = await fetch('/api/manager', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ excuse: inputExcuse, breakCount })
      });
      const data = await res.json();
      setManagerReply(data.message);
      
      if (data.approved) {
        setBreakCount(p => p + 1);
        setIsApprovedLeave(true);
      } else {
        setIsApprovedLeave(false);
      }
    } catch (err) {
      setManagerReply("Απέτυχε η σύνδεση με το γραφείο.");
    } finally {
      setIsLoading(false);
      setInputExcuse("");
    }
  };

  // --- Logic Loop ---
  useEffect(() => {
    const timer = setInterval(() => {
      if (state === 'focus') {
        setFocusSeconds(prev => prev + 1);
      } else if (state === 'distracted') {
        setDistractedSeconds(prev => prev + 1);
        
        // Όριο 120 δευτερόλεπτα (2 λεπτά) και έλεγχος για άδεια
        if (distractedSeconds > 120 && !isApprovedLeave) {
          setState('break');
          if (audioRef.current) audioRef.current.play();
        }
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [state, distractedSeconds, isApprovedLeave]);

  // --- Return/Reset Logic ---
  const handleReturn = () => {
    setState('focus');
    setDistractedSeconds(0);
    setIsApprovedLeave(false);
    setManagerReply("");
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  };

  return (
    <div className="min-h-screen bg-black text-white font-sans p-4 md:p-8">
      {/* Header */}
      <div className="max-w-4xl mx-auto flex justify-between items-center mb-8 border-b border-gray-800 pb-4">
        <div className="flex items-center gap-2">
          <Brain className="text-red-500 w-8 h-8" />
          <h1 className="text-2xl font-black tracking-tighter">FOCUS-SHIFT <span className="text-red-600">ULTIMATE</span></h1>
        </div>
        <div className="flex gap-4">
          <div className="text-center">
            <p className="text-xs text-gray-500 uppercase">Focus Time</p>
            <p className="text-xl font-mono text-green-400">{Math.floor(focusSeconds / 60)}:{(focusSeconds % 60).toString().padStart(2, '0')}</p>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Main Camera View */}
        <div className="md:col-span-2 relative aspect-video bg-gray-900 rounded-3xl overflow-hidden border-2 border-gray-800">
          <div className="absolute inset-0 flex items-center justify-center">
            <Camera className="w-20 h-20 text-gray-800 animate-pulse" />
            <p className="absolute bottom-4 text-xs text-gray-500">AI HARDWARE TRACKING ACTIVE</p>
          </div>
          
          {/* Status Overlay */}
          <div className={`absolute inset-0 flex flex-col items-center justify-center transition-all duration-500 ${state === 'break' ? 'bg-red-900/90' : 'bg-transparent'}`}>
            {state === 'break' && (
              <>
                <ShieldAlert className="w-24 h-24 text-white animate-bounce" />
                <h2 className="text-4xl font-black mt-4">UNAUTHORIZED ABSENCE</h2>
                <button onClick={handleReturn} className="mt-6 px-8 py-3 bg-white text-black font-bold rounded-full hover:bg-gray-200">ΕΠΙΣΤΡΟΦΗ ΣΤΗ ΘΕΣΗ</button>
              </>
            )}
          </div>

          <div className="absolute top-4 left-4 px-4 py-1 bg-black/50 backdrop-blur-md rounded-full border border-white/10 flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${state === 'focus' ? 'bg-green-500' : 'bg-red-500'} animate-pulse`} />
            <span className="text-xs font-bold uppercase">{state}</span>
          </div>
        </div>

        {/* AI Manager Sidebar */}
        <div className="space-y-4">
          <div className="bg-gray-900 p-6 rounded-3xl border border-gray-800 shadow-2xl">
            <div className="flex items-center gap-2 mb-4 text-red-500">
              <MessageSquare className="w-5 h-5" />
              <h2 className="font-bold text-sm uppercase">AI Corporate Overseer</h2>
            </div>
            
            <div className="space-y-4">
              <div className="bg-black p-3 rounded-xl border border-gray-800 min-h-[100px] text-sm italic text-gray-300">
                {managerReply ? managerReply : "Περιμένω δικαιολογία για να εξετάσω το αίτημα αδείας σου..."}
              </div>

              <div className="relative">
                <input 
                  type="text"
                  value={inputExcuse}
                  onChange={(e) => setInputExcuse(e.target.value)}
                  disabled={isLoading}
                  placeholder="Γράψε δικαιολογία..."
                  className="w-full bg-gray-800 border border-gray-700 rounded-2xl p-3 pr-12 text-sm focus:outline-none focus:border-red-600 transition-all"
                  onKeyDown={(e) => e.key === 'Enter' && askAiManager()}
                />
                <button 
                  onClick={askAiManager}
                  disabled={isLoading}
                  className="absolute right-2 top-2 p-1.5 bg-red-600 rounded-xl hover:bg-red-500 transition-colors"
                >
                  <Send className="w-4 h-4 text-white" />
                </button>
              </div>

              <div className="flex justify-between items-center pt-2 border-t border-gray-800 mt-4">
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <Coffee className="w-4 h-4" />
                  <span>Breaks: {breakCount}/3</span>
                </div>
                <div className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${isApprovedLeave ? 'bg-green-500/20 text-green-500' : 'bg-yellow-500/20 text-yellow-500'}`}>
                  {isApprovedLeave ? "✓ APPROVED" : "⚠ NO PERMIT"}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-gray-900/50 p-4 rounded-2xl border border-gray-800">
             <p className="text-[10px] text-gray-600 uppercase font-bold mb-1">System Logs</p>
             <div className="font-mono text-[10px] text-gray-500 space-y-1">
                <p>&gt; Buffer: 120s active</p>
                <p>&gt; AI_Status: Online</p>
                <p>&gt; Security: Strict</p>
             </div>
          </div>
        </div>
      </div>

      {/* Hidden Alarm Audio */}
      <audio ref={audioRef} loop src="https://actions.google.com/sounds/v1/alarms/alarm_clock.ogg" />
      
      {/* Controls Simulation for Testing */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 flex gap-4 bg-gray-900/80 backdrop-blur p-2 rounded-full border border-white/10">
        <button onClick={() => setState('focus')} className="px-4 py-1 text-xs font-bold rounded-full hover:bg-white/10">SET FOCUS</button>
        <button onClick={() => setState('distracted')} className="px-4 py-1 text-xs font-bold rounded-full hover:bg-white/10">SET DISTRACTED</button>
      </div>
    </div>
  );
}