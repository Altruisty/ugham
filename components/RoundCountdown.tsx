"use client";

import { useEffect, useRef, useState } from "react";

interface RoundCountdownProps {
  targetIso: string;
  label: string;
  compact?: boolean;
  size?: "sm" | "md" | "lg";
  accentColor?: string;
  darkSurface?: boolean;
}

export interface EventPhaseItem {
  label: string;
  targetIso: string;
}

export const HACKPICK_PHASES: EventPhaseItem[] = [
  { label: "Registration Closes In", targetIso: "2027-01-15T23:59:59+05:30" },
  { label: "Round 1 Starts In", targetIso: "2027-01-22T09:00:00+05:30" },
  { label: "Round 1 Completes In", targetIso: "2027-01-25T23:59:59+05:30" },
  { label: "Round 2 Starts In", targetIso: "2027-02-01T09:00:00+05:30" },
  { label: "Round 2 Completes In", targetIso: "2027-02-10T23:59:59+05:30" },
  { label: "Grand Finale Starts In", targetIso: "2027-02-27T09:00:00+05:30" },
];

export const SHEPITCH_PHASES: EventPhaseItem[] = [
  { label: "Round 1 Starts In", targetIso: "2027-03-01T09:00:00+05:30" },
  { label: "Round 1 Completes In", targetIso: "2027-03-10T23:59:59+05:30" },
  { label: "Round 2 Starts In", targetIso: "2027-03-18T09:00:00+05:30" },
  { label: "Round 2 Completes In", targetIso: "2027-03-28T23:59:59+05:30" },
  { label: "Grand Finale Starts In", targetIso: "2027-04-12T09:00:00+05:30" },
];

function RollingTimerUnit({
  value,
  minHeight = "1.25em",
  color,
  fontSize,
  fontWeight = 900,
}: {
  value: string;
  minHeight?: string;
  color: string;
  fontSize: string;
  fontWeight?: number;
}) {
  const prevRef = useRef<string>(value);
  const [animState, setAnimState] = useState<{ curr: string; prev: string | null; tick: number }>({
    curr: value,
    prev: null,
    tick: 0,
  });

  useEffect(() => {
    if (prevRef.current !== value) {
      const oldVal = prevRef.current;
      prevRef.current = value;
      setAnimState((s) => ({ curr: value, prev: oldVal, tick: s.tick + 1 }));
    }
  }, [value]);

  return (
    <span
      style={{
        position: "relative",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
        height: minHeight,
        lineHeight: minHeight,
        fontFamily: "'Outfit', sans-serif",
        fontSize,
        fontWeight,
        color,
        fontVariantNumeric: "tabular-nums",
        minWidth: "1.6em",
      }}
    >
      {animState.prev !== null && (
        <span key={`out-${animState.tick}`} className="ugham-digit-exit">
          {animState.prev}
        </span>
      )}
      <span key={`in-${animState.tick}`} className={animState.tick > 0 ? "ugham-digit-enter" : undefined}>
        {animState.curr}
      </span>
    </span>
  );
}

export default function RoundCountdown({
  targetIso,
  label,
  compact = false,
  size = "md",
  accentColor = "#7C3AED",
  darkSurface = false,
}: RoundCountdownProps) {
  const [remaining, setRemaining] = useState<{ d: number; h: number; m: number; s: number; ended: boolean } | null>(null);

  useEffect(() => {
    const compute = () => {
      const target = new Date(targetIso).getTime();
      const diff = target - Date.now();
      if (isNaN(target) || diff <= 0) {
        return { d: 0, h: 0, m: 0, s: 0, ended: true };
      }
      const d = Math.floor(diff / (1000 * 60 * 60 * 24));
      const h = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const m = Math.floor((diff / (1000 * 60)) % 60);
      const s = Math.floor((diff / 1000) % 60);
      return { d, h, m, s, ended: false };
    };

    setRemaining(compute());
    const id = setInterval(() => setRemaining(compute()), 1000);
    return () => clearInterval(id);
  }, [targetIso]);

  if (!remaining) {
    return (
      <span style={{ fontSize: "12px", fontWeight: 700, color: accentColor }}>
        {label}: Syncing timer...
      </span>
    );
  }

  // Stop showing timers completely once the round or milestone has ended
  if (remaining.ended) {
    return null;
  }

  const pad = (n: number) => String(n).padStart(2, "0");

  if (size === "lg") {
    return (
      <div
        style={{
          padding: "18px 22px",
          borderRadius: "18px",
          background: darkSurface ? "rgba(255, 255, 255, 0.06)" : "#f8fafc",
          border: darkSurface ? `1.5px solid ${accentColor}55` : `1.5px solid ${accentColor}33`,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "16px",
        }}
      >
        <div>
          <span
            style={{
              fontSize: "10.5px",
              fontWeight: 800,
              color: accentColor,
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              display: "block",
              marginBottom: "2px",
            }}
          >
            LIVE UPCOMING COUNTDOWN
          </span>
          <strong style={{ fontSize: "16.5px", color: darkSurface ? "#ffffff" : "#0f172a" }}>{label}</strong>
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, minmax(66px, 1fr))",
            gap: "10px",
          }}
        >
          {[
            { val: pad(remaining.d), unit: "Days" },
            { val: pad(remaining.h), unit: "Hours" },
            { val: pad(remaining.m), unit: "Mins" },
            { val: pad(remaining.s), unit: "Secs" },
          ].map((u) => (
            <div
              key={u.unit}
              style={{
                padding: "10px 10px",
                borderRadius: "12px",
                background: darkSurface ? "rgba(15, 23, 42, 0.72)" : "#ffffff",
                border: darkSurface ? "1px solid rgba(255, 255, 255, 0.16)" : "1px solid #e2e8f0",
                textAlign: "center",
                boxShadow: darkSurface ? "none" : "0 4px 12px rgba(15, 23, 42, 0.04)",
              }}
            >
              <RollingTimerUnit value={u.val} fontSize="28px" color={accentColor} />
              <div
                style={{
                  fontSize: "10px",
                  fontWeight: 700,
                  color: darkSurface ? "#94a3b8" : "#64748b",
                  textTransform: "uppercase",
                  marginTop: "3px",
                  letterSpacing: "0.05em",
                }}
              >
                {u.unit}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (compact) {
    return (
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "8px",
          padding: "7px 13px",
          borderRadius: "10px",
          background: darkSurface ? "rgba(255,255,255,0.08)" : "#faf5ff",
          border: darkSurface ? `1px solid ${accentColor}55` : "1px solid #e9d5ff",
          fontSize: "12.5px",
          fontWeight: 800,
          color: darkSurface ? "#ffffff" : "#0f172a",
        }}
      >
        <span style={{ color: accentColor }}>{label}:</span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "3px" }}>
          <RollingTimerUnit value={String(remaining.d)} fontSize="13.5px" color={darkSurface ? "#ffffff" : "#0f172a"} />
          <span style={{ fontSize: "10px", opacity: 0.7 }}>d</span>
          <span>:</span>
          <RollingTimerUnit value={pad(remaining.h)} fontSize="13.5px" color={darkSurface ? "#ffffff" : "#0f172a"} />
          <span style={{ fontSize: "10px", opacity: 0.7 }}>h</span>
          <span>:</span>
          <RollingTimerUnit value={pad(remaining.m)} fontSize="13.5px" color={darkSurface ? "#ffffff" : "#0f172a"} />
          <span style={{ fontSize: "10px", opacity: 0.7 }}>m</span>
          <span>:</span>
          <RollingTimerUnit value={pad(remaining.s)} fontSize="13.5px" color={accentColor} />
          <span style={{ fontSize: "10px", opacity: 0.7 }}>s</span>
        </span>
      </div>
    );
  }

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        flexWrap: "wrap",
        gap: "12px",
        padding: "12px 16px",
        borderRadius: "14px",
        background: darkSurface ? "rgba(255,255,255,0.07)" : "#ffffff",
        border: darkSurface ? "1px solid rgba(255,255,255,0.16)" : "1px solid #e2e8f0",
      }}
    >
      <span style={{ fontSize: "13px", fontWeight: 700, color: darkSurface ? "#e2e8f0" : "#334155" }}>{label}</span>
      <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
        {[
          { val: pad(remaining.d), unit: "D" },
          { val: pad(remaining.h), unit: "H" },
          { val: pad(remaining.m), unit: "M" },
          { val: pad(remaining.s), unit: "S" },
        ].map((u) => (
          <span
            key={u.unit}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "3px",
              padding: "6px 10px",
              borderRadius: "9px",
              background: darkSurface ? "rgba(15, 23, 42, 0.7)" : "#faf5ff",
              border: darkSurface ? "1px solid rgba(255,255,255,0.16)" : "1px solid #e9d5ff",
            }}
          >
            <RollingTimerUnit value={u.val} fontSize="16px" color={accentColor} />
            <span style={{ fontSize: "10px", color: darkSurface ? "#94a3b8" : "#64748b", fontWeight: 700 }}>
              {u.unit}
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}

export function SequentialEventTimer({
  phases,
  size = "md",
  accentColor = "#7C3AED",
  darkSurface = false,
}: {
  phases: EventPhaseItem[];
  size?: "sm" | "md" | "lg";
  accentColor?: string;
  darkSurface?: boolean;
}) {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 5000);
    return () => clearInterval(id);
  }, []);

  void tick;
  const now = Date.now();
  const nextPhase = phases.find((p) => new Date(p.targetIso).getTime() > now);

  if (!nextPhase) {
    return null;
  }

  return (
    <RoundCountdown
      targetIso={nextPhase.targetIso}
      label={nextPhase.label}
      size={size}
      compact={size === "sm"}
      accentColor={accentColor}
      darkSurface={darkSurface}
    />
  );
}
