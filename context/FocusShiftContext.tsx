"use client";

import React, { createContext, useState, useContext, ReactNode } from 'react';

export type CognitiveState = 'focused' | 'distracted' | 'fatigued';
export type CameraStatus = 'idle' | 'loading' | 'active' | 'permission-denied' | 'error';

export interface FocusShiftTelemetry {
  state: CognitiveState;
  focusScore: number;
  blinkRate: number;
  gazeDeviation: number;
}

export interface FocusShiftConfig {
  sensitivity: 'high' | 'low';
  fpsLimit: number; // Περιορισμός FPS για εξοικονόμηση CPU/Μπαταρίας
  alertThreshold: number;
}

interface FocusShiftContextType {
  telemetry: FocusShiftTelemetry;
  config: FocusShiftConfig;
  cameraStatus: CameraStatus;
  setTelemetry: React.Dispatch<React.SetStateAction<FocusShiftTelemetry>>;
  setCameraStatus: (status: CameraStatus) => void;
  updateConfig: (newConfig: Partial<FocusShiftConfig>) => void;
}

const FocusShiftContext = createContext<FocusShiftContextType | undefined>(undefined);

export const FocusShiftProvider = ({ 
  children, 
  initialConfig 
}: { 
  children: ReactNode; 
  initialConfig?: Partial<FocusShiftConfig>;
}) => {
  const [config, setConfig] = useState<FocusShiftConfig>({
    sensitivity: 'high',
    fpsLimit: 10, // 10 frames το δευτερόλεπτο είναι ιδανικά για ανάλυση προσώπου χωρίς lag
    alertThreshold: 40,
    ...initialConfig
  });

  const [telemetry, setTelemetry] = useState<FocusShiftTelemetry>({
    state: 'focused',
    focusScore: 100,
    blinkRate: 0,
    gazeDeviation: 0,
  });

  const [cameraStatus, setCameraStatus] = useState<CameraStatus>('idle');

  const updateConfig = (newConfig: Partial<FocusShiftConfig>) => {
    setConfig(prev => ({ ...prev, ...newConfig }));
  };

  return (
    <FocusShiftContext.Provider value={{ telemetry, config, cameraStatus, setTelemetry, setCameraStatus, updateConfig }}>
      {children}
    </FocusShiftContext.Provider>
  );
};

export const useFocusShiftContext = () => {
  const context = useContext(FocusShiftContext);
  if (!context) {
    throw new Error('useFocusShiftContext must be used within a FocusShiftProvider');
  }
  return context;
};