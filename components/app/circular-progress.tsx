"use client";

import { useEffect, useState, useRef } from "react";

interface CircularProgressProps {
  percentage: number;
  size: number;
  strokeWidth: number;
  circleColor?: string;
  progressColor?: string;
}

export function CircularProgress({
  percentage,
  size,
  strokeWidth,
  circleColor = "#e2e8f0",
  progressColor = "#7B3FE4",
}: CircularProgressProps) {
  const [progress, setProgress] = useState(0);
  const requestRef = useRef<number | null>(null);
  const mounted = useRef(false);

  // Animation effect with RAF for smoother animation
  useEffect(() => {
    mounted.current = true;

    // Start from current progress and animate to target
    const start = progress;
    const target = percentage;
    const duration = 500; // ms
    let startTime: number | null = null;

    const animateProgress = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // Ease out cubic: progress = 1 - (1 - progress)^3
      const easedProgress = 1 - Math.pow(1 - progress, 3);
      const currentProgress = start + (target - start) * easedProgress;

      if (mounted.current) {
        setProgress(currentProgress);
      }

      if (progress < 1 && mounted.current) {
        requestRef.current = requestAnimationFrame(animateProgress);
      }
    };

    requestRef.current = requestAnimationFrame(animateProgress);

    return () => {
      mounted.current = false;
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
    };
  }, [percentage]);

  // Calculate circle properties
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <div className="relative" style={{ width: size, height: size }}>
      {/* Background circle */}
      <svg width={size} height={size} className="transform -rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={circleColor}
          strokeWidth={strokeWidth}
          className="dark:opacity-20"
        />

        {/* Progress circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={progressColor}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
        />
      </svg>

      {/* Percentage text */}
      <div className="absolute inset-0 flex items-center justify-center flex-col">
        <span className="text-3xl font-bold">{Math.round(progress)}%</span>
        <span className="text-sm text-muted-foreground">Vested</span>
      </div>
    </div>
  );
}
