"use client";

import React, { ReactNode } from 'react';
import { useFocusShift } from '../hooks/useFocusShift';

interface AdaptiveContainerProps {
  children: ReactNode;
  role: 'sidebar' | 'content' | 'utility';
}

export const AdaptiveContainer = ({ children, role }: AdaptiveContainerProps) => {
  const { state } = useFocusShift();

  let mutationClasses = 'transition-all duration-700 ease-in-out ';

  if (role === 'sidebar' || role === 'utility') {
    if (state === 'distracted') {
      mutationClasses += 'blur-md opacity-30 pointer-events-none';
    } else if (state === 'fatigued') {
      mutationClasses += 'opacity-10 scale-95 origin-left';
    } else {
      mutationClasses += 'blur-0 opacity-100';
    }
  }

  if (role === 'content') {
    if (state === 'fatigued') {
      mutationClasses += 'text-xl tracking-wide max-w-3xl mx-auto contrast-125 sepia-[0.15]';
    } else if (state === 'distracted') {
      mutationClasses += 'scale-[1.01] shadow-2xl z-10';
    }
  }

  return (
    <div className={mutationClasses}>
      {children}
    </div>
  );
};