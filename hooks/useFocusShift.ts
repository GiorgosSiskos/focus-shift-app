"use client";

import { useEffect, useRef, useCallback } from 'react';
import { useFocusShiftContext, CognitiveState, FocusShiftTelemetry } from '../context/FocusShiftContext';

declare global {
  interface Window {
    FaceMesh: any;
    Camera: any;
  }
}

export const useFocusShift = (externalCanvasRef?: React.RefObject<HTMLCanvasElement | null>) => {
  const { telemetry, setTelemetry, cameraStatus, setCameraStatus } = useFocusShiftContext();
  
  const streamRef = useRef<MediaStream | null>(null);
  const videoElementRef = useRef<HTMLVideoElement | null>(null);
  const faceMeshRef = useRef<any>(null);
  const cameraInstanceRef = useRef<any>(null);
  
  const consecutiveDistractedRef = useRef<number>(0);
  const consecutiveFatiguedRef = useRef<number>(0);
  const isComponentMounted = useRef<boolean>(true);
  const lastScoreRef = useRef<number>(100);

  const calculateState = (score: number): CognitiveState => {
    if (score > 75) return 'focused';
    if (score > 45) return 'distracted';
    return 'fatigued';
  };

  const loadScript = (src: string): Promise<void> => {
    return new Promise((resolve, reject) => {
      if (document.querySelector(`script[src="${src}"]`)) {
        resolve();
        return;
      }
      const script = document.createElement('script');
      script.src = src;
      script.crossOrigin = "anonymous";
      script.onload = () => resolve();
      script.onerror = () => reject(new Error(`Failed to load script: ${src}`));
      document.head.appendChild(script);
    });
  };

  // Ο ΖΩΝΤΑΝΟΣ ΜΗΧΑΝΙΣΜΟΣ ΣΧΕΔΙΑΣΗΣ CYBER HUD
  const onFaceMeshResults = useCallback((results: any) => {
    if (!isComponentMounted.current) return;

    const canvas = externalCanvasRef?.current;
    const ctx = canvas?.getContext('2d');

    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      // Ζωγραφίζουμε το αληθινό frame της κάμερας στο UI
      ctx.drawImage(results.image, 0, 0, canvas.width, canvas.height);
    }

    if (!results.multiFaceLandmarks || results.multiFaceLandmarks.length === 0) {
      consecutiveFatiguedRef.current++;
      if (consecutiveFatiguedRef.current > 15) {
        setTelemetry(prev => ({ ...prev, focusScore: Math.max(20, prev.focusScore - 1), state: 'fatigued' }));
      }
      return;
    }

    const landmarks = results.multiFaceLandmarks[0];

    // Υπολογισμός EAR (Μάτια)
    const p1 = landmarks[33];
    const p2 = landmarks[160];
    const p3 = landmarks[158];
    const p4 = landmarks[133];
    const p5 = landmarks[153];
    const p6 = landmarks[144];

    const vertical1 = Math.sqrt(Math.pow(p2.x - p6.x, 2) + Math.pow(p2.y - p6.y, 2));
    const vertical2 = Math.sqrt(Math.pow(p3.x - p5.x, 2) + Math.pow(p3.y - p5.y, 2));
    const horizontal = Math.sqrt(Math.pow(p1.x - p4.x, 2) + Math.pow(p1.y - p4.y, 2));
    const leftEAR = (vertical1 + vertical2) / (2.0 * horizontal);

    // Υπολογισμός Gaze
    const iris = landmarks[468];
    let gazeDeviation = 0;
    if (iris && p1 && p4) {
      const eyeCenterWidth = (p1.x + p4.x) / 2;
      gazeDeviation = Math.abs(iris.x - eyeCenterWidth) * 1000;
    }

    // ΖΩΓΡΑΦΙΚΗ ΤΩΝ AI LANDMARKS ΣΤΗΝ ΟΘΟΝΗ (The Wow Factor)
    if (canvas && ctx) {
      ctx.fillStyle = '#10b981'; // Emerald Green
      // Επιλέγουμε key σημεία γύρω από τα μάτια, το πρόσωπο και την ίριδα
      const activePoints = [
        33, 133, 160, 159, 158, 144, 145, 153, 468, // Αριστερό Μάτι & Ίριδα
        263, 362, 387, 386, 385, 373, 374, 380, 473, // Δεξί Μάτι & Ίριδα
        10, 152, 234, 454, 54, 136, 172, 397, 284 // Περίγραμμα Προσώπου
      ];

      activePoints.forEach(idx => {
        const pt = landmarks[idx];
        if (pt) {
          ctx.beginPath();
          ctx.arc(pt.x * canvas.width, pt.y * canvas.height, 2, 0, 2 * Math.PI);
          ctx.fill();
        }
      });

      // Σχεδίαση Target Box αν είναι Focused
      ctx.strokeStyle = leftEAR < 0.22 ? '#f43f5e' : gazeDeviation > 15 ? '#f59e0b' : '#10b981';
      ctx.lineWidth = 2;
      ctx.strokeRect(canvas.width * 0.15, canvas.height * 0.15, canvas.width * 0.7, canvas.height * 0.7);
    }

    // AI Decision Making
    let scoreDelta = 0;
    if (leftEAR < 0.22) {
      consecutiveFatiguedRef.current++;
      consecutiveDistractedRef.current = 0;
      if (consecutiveFatiguedRef.current > 5) scoreDelta = -3;
    } else if (gazeDeviation > 15) {
      consecutiveDistractedRef.current++;
      consecutiveFatiguedRef.current = 0;
      if (consecutiveDistractedRef.current > 8) scoreDelta = -2;
    } else {
      consecutiveDistractedRef.current = 0;
      consecutiveFatiguedRef.current = 0;
      scoreDelta = 1;
    }

    setTelemetry((prev) => {
      const nextScore = Math.max(20, Math.min(100, prev.focusScore + scoreDelta));
      const nextState = calculateState(nextScore);
      lastScoreRef.current = nextScore;

      return {
        state: nextState,
        focusScore: Math.round(nextScore),
        blinkRate: leftEAR < 0.22 ? 32 : 12,
        gazeDeviation: Math.round(gazeDeviation)
      };
    });

  }, [externalCanvasRef, setTelemetry]);

  const startTracking = useCallback(async () => {
    if (cameraStatus === 'active') return;
    setCameraStatus('loading');

    try {
      await loadScript('https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils/camera_utils.js');
      await loadScript('https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/face_mesh.js');

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, frameRate: { ideal: 15 } },
        audio: false
      });

      streamRef.current = stream;

      const video = document.createElement('video');
      video.srcObject = stream;
      video.muted = true;
      video.playsInline = true;
      videoElementRef.current = video;

      await video.play();

      const faceMesh = new window.FaceMesh({
        locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`
      });

      faceMesh.setOptions({
        maxNumFaces: 1,
        refineLandmarks: true,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5
      });

      faceMesh.onResults(onFaceMeshResults);
      faceMeshRef.current = faceMesh;

      const camera = new window.Camera(video, {
        onFrame: async () => {
          if (video && faceMeshRef.current) {
            await faceMeshRef.current.send({ image: video });
          }
        },
        width: 640,
        height: 480
      });

      camera.start();
      cameraInstanceRef.current = camera;
      setCameraStatus('active');

    } catch (error) {
      console.error("AI Initialization Error:", error);
      setCameraStatus('error');
    }
  }, [cameraStatus, onFaceMeshResults, setCameraStatus]);

  const stopTracking = useCallback(() => {
    if (cameraInstanceRef.current) cameraInstanceRef.current.stop();
    if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
    
    streamRef.current = null;
    videoElementRef.current = null;
    faceMeshRef.current = null;
    cameraInstanceRef.current = null;
    
    if (isComponentMounted.current) {
      setCameraStatus('idle');
      setTelemetry({ state: 'focused', focusScore: 100, blinkRate: 0, gazeDeviation: 0 });
    }
  }, [setCameraStatus, setTelemetry]);

  useEffect(() => {
    isComponentMounted.current = true;
    return () => {
      isComponentMounted.current = false;
      if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
    };
  }, []);

  return {
    state: telemetry.state,
    focusScore: telemetry.focusScore,
    telemetry,
    cameraStatus,
    startTracking,
    stopTracking,
    forceState: (score: number) => {
      lastScoreRef.current = score;
      let state = calculateState(score);
      setTelemetry(prev => ({ ...prev, focusScore: score, state }));
    }
  };
};