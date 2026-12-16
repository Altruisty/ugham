"use client";

import { useMemo, useState } from "react";

export interface CalendarMilestone {
  id: string;
  date: string;
  title: string;
  type: "event" | "personal";
  notes?: string;
}

interface EventCalendarViewProps {
  milestones: CalendarMilestone[];
  onAddPersonalDate?: (payload: { date: string; title: string; notes?: string }) => Promise<void>;
  saving?: boolean;
  darkSurface?: boolean;
}

function parseToYmd(input: string): string | null {
  if (!input) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(input.trim())) return input.trim();
  const parsed = new Date(input);
  if (isNaN(parsed.getTime())) return null;
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, "0");
  const d = String(parsed.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function EventCalendarView({
  milestones,
  onAddPersonalDate,
  saving = false,
  darkSurface = false,
}: EventCalendarViewProps) {
  const [viewYear, setViewYear] = useState<number>(2027);
  const [viewMonth, setViewMonth] = useState<number>(0);
  const [selectedYmd, setSelectedYmd] = useState<string>("2027-01-22");
  const [hoveredYmd, setHoveredYmd] = useState<string | null>(null);
  const [clickedYmd, setClickedYmd] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskNotes, setTaskNotes] = useState("");

  const normalizedMap = useMemo(() => {
    const map: Record<string, CalendarMilestone[]> = {};
    for (const m of milestones) {
      const ymd = parseToYmd(m.date);
      if (!ymd) continue;
      if (!map[ymd]) map[ymd] = [];
      map[ymd].push(m);
    }
    return map;
  }, [milestones]);

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  const firstDayIdx = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const cells: Array<{ day: number | null; ymd: string | null }> = [];
  for (let i = 0; i < firstDayIdx; i++) cells.push({ day: null, ymd: null });
  for (let d = 1; d <= daysInMonth; d++) {
    const ymd = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    cells.push({ day: d, ymd });
  }

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const selectedItems = normalizedMap[selectedYmd] || [];

  return (
    <div
      style={{
        background: darkSurface ? "rgba(255,255,255,0.08)" : "#ffffff",
        borderRadius: "18px",
        border: darkSurface ? "1px solid rgba(255,255,255,0.16)" : "1px solid #e2e8f0",
        padding: "16px",
        display: "flex",
        flexDirection: "column",
        gap: "12px",
        color: darkSurface ? "#ffffff" : "#0f172a",
        position: "relative",
      }}
    >
      {/* Calendar Top Bar */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
        <div>
          <span style={{ fontSize: "10px", fontWeight: 800, color: darkSurface ? "#f0abfc" : "#7C3AED", textTransform: "uppercase", letterSpacing: "0.06em", display: "block" }}>
            SCHEDULE CALENDAR
          </span>
          <strong style={{ fontFamily: "'Outfit', sans-serif", fontSize: "16px", color: darkSurface ? "#ffffff" : "#0f172a" }}>
            {monthNames[viewMonth]} {viewYear}
          </strong>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <button
            type="button"
            onClick={prevMonth}
            aria-label="Previous Month"
            style={{
              width: "30px",
              height: "30px",
              borderRadius: "8px",
              border: darkSurface ? "1px solid rgba(255,255,255,0.22)" : "1px solid #cbd5e1",
              background: darkSurface ? "rgba(255,255,255,0.1)" : "#f8fafc",
              color: darkSurface ? "#ffffff" : "#0f172a",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            ‹
          </button>
          <button
            type="button"
            onClick={() => {
              setViewYear(2027);
              setViewMonth(1);
              setSelectedYmd("2027-02-27");
            }}
            style={{
              height: "30px",
              padding: "0 9px",
              borderRadius: "8px",
              border: darkSurface ? "1px solid rgba(240,171,252,0.35)" : "1px solid #e9d5ff",
              background: darkSurface ? "rgba(192,38,211,0.25)" : "#faf5ff",
              color: darkSurface ? "#ffffff" : "#7C3AED",
              fontSize: "11px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Finale
          </button>
          <button
            type="button"
            onClick={nextMonth}
            aria-label="Next Month"
            style={{
              width: "30px",
              height: "30px",
              borderRadius: "8px",
              border: darkSurface ? "1px solid rgba(255,255,255,0.22)" : "1px solid #cbd5e1",
              background: darkSurface ? "rgba(255,255,255,0.1)" : "#f8fafc",
              color: darkSurface ? "#ffffff" : "#0f172a",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            ›
          </button>
        </div>
      </div>

      {/* Weekday Row + Cells */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: "4px", textAlign: "center" }}>
        {dayNames.map((dn) => (
          <div key={dn} style={{ fontSize: "10px", fontWeight: 700, color: darkSurface ? "#cbd5e1" : "#64748b", paddingBottom: "4px" }}>
            {dn}
          </div>
        ))}

        {cells.map((cell, idx) => {
          if (!cell.day || !cell.ymd) {
            return <div key={`empty-${idx}`} style={{ height: "34px" }} />;
          }
          const items = normalizedMap[cell.ymd] || [];
          const hasEvent = items.some((x) => x.type === "event");
          const hasPersonal = items.some((x) => x.type === "personal");
          const isMarked = hasEvent || hasPersonal;
          const isSelected = selectedYmd === cell.ymd;
          const isHovered = hoveredYmd === cell.ymd;
          const isClicked = clickedYmd === cell.ymd;
          const showPurposeTooltip = (isHovered || isClicked) && items.length > 0;
          const colIdx = idx % 7;

          return (
            <div
              key={cell.ymd}
              style={{ position: "relative" }}
              onMouseEnter={() => {
                if (isMarked && typeof window !== "undefined" && window.matchMedia?.("(hover: hover) and (pointer: fine)").matches) {
                  setHoveredYmd(cell.ymd);
                }
              }}
              onMouseLeave={() => setHoveredYmd(null)}
            >
              <button
                type="button"
                onClick={() => {
                  setSelectedYmd(cell.ymd!);
                  if (isMarked) {
                    setClickedYmd((prev) => (prev === cell.ymd ? null : cell.ymd));
                  } else {
                    setClickedYmd(null);
                  }
                }}
                style={{
                  width: "100%",
                  height: "34px",
                  borderRadius: "8px",
                  border: isSelected
                    ? "2px solid #f0abfc"
                    : hasEvent
                      ? darkSurface
                        ? "1px solid rgba(240,171,252,0.5)"
                        : "1px solid rgba(124, 58, 237, 0.35)"
                      : "1px solid transparent",
                  background: isSelected
                    ? "linear-gradient(135deg, #7C3AED 0%, #C026D3 100%)"
                    : hasEvent
                      ? darkSurface
                        ? "rgba(192,38,211,0.28)"
                        : "#faf5ff"
                      : hasPersonal
                        ? darkSurface
                          ? "rgba(124,58,237,0.28)"
                          : "#f3e8ff"
                        : darkSurface
                          ? "rgba(255,255,255,0.06)"
                          : "#f8fafc",
                  color: isSelected
                    ? "#ffffff"
                    : darkSurface
                      ? "#ffffff"
                      : hasEvent
                        ? "#5b21b6"
                        : "#0f172a",
                  fontSize: "12px",
                  fontWeight: isSelected || isMarked ? 800 : 600,
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: 0,
                }}
              >
                <span>{cell.day}</span>
                {isMarked && (
                  <span
                    style={{
                      width: "5px",
                      height: "5px",
                      borderRadius: "2px",
                      background: isSelected || darkSurface ? "#ffffff" : hasEvent ? "#C026D3" : "#7C3AED",
                      marginTop: "1px",
                    }}
                  />
                )}
              </button>

              {/* Premium Hover & Mobile Tap Purpose Box for Marked Dates */}
              {showPurposeTooltip && (
                <div
                  role="tooltip"
                  onClick={(e) => {
                    e.stopPropagation();
                    setClickedYmd(null);
                  }}
                  style={{
                    position: "absolute",
                    bottom: "calc(100% + 8px)",
                    left: colIdx <= 1 ? "0px" : colIdx >= 5 ? "auto" : "50%",
                    right: colIdx >= 5 ? "0px" : "auto",
                    transform: colIdx <= 1 || colIdx >= 5 ? "none" : "translateX(-50%)",
                    minWidth: "180px",
                    maxWidth: "min(230px, 78vw)",
                    zIndex: 60,
                    background: "#0f172a",
                    color: "#ffffff",
                    borderRadius: "12px",
                    padding: "10px 12px",
                    border: "1px solid rgba(192, 132, 252, 0.45)",
                    boxShadow: "0 14px 32px rgba(15, 23, 42, 0.35)",
                    textAlign: "left",
                    cursor: isClicked ? "pointer" : "default",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                    <span style={{ fontSize: "10px", fontWeight: 800, color: "#f0abfc", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                      {cell.ymd} • Purpose
                    </span>
                    <button
                      type="button"
                      aria-label="Close popup"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setClickedYmd(null);
                        setHoveredYmd(null);
                      }}
                      style={{
                        background: "rgba(255,255,255,0.12)",
                        border: "none",
                        borderRadius: "6px",
                        color: "#ffffff",
                        fontSize: "12px",
                        fontWeight: 800,
                        padding: "3px 7px",
                        cursor: "pointer",
                        lineHeight: 1,
                      }}
                    >
                      ✕
                    </button>
                  </div>
                  {items.map((it) => (
                    <div key={it.id} style={{ fontSize: "12px", lineHeight: 1.4, marginTop: "4px" }}>
                      <strong style={{ color: "#ffffff", display: "block" }}>{it.title}</strong>
                      {it.notes && <span style={{ color: "#cbd5e1", fontSize: "11px" }}>{it.notes}</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Compact Purpose Summary Pill for Dark Surface / Mobile Tap */}
      {darkSurface && selectedItems.length > 0 && (
        <div
          style={{
            marginTop: "2px",
            padding: "10px 12px",
            borderRadius: "10px",
            background: "rgba(15, 23, 42, 0.72)",
            border: "1px solid rgba(240, 171, 252, 0.35)",
            textAlign: "left",
          }}
        >
          <div style={{ fontSize: "10px", fontWeight: 800, color: "#f0abfc", textTransform: "uppercase", letterSpacing: "0.06em" }}>
            {selectedYmd} • Marked Purpose
          </div>
          {selectedItems.map((it) => (
            <div key={it.id} style={{ fontSize: "12px", marginTop: "3px", lineHeight: 1.35 }}>
              <strong style={{ color: "#ffffff" }}>{it.title}</strong>
              {it.notes && <span style={{ color: "#cbd5e1" }}> — {it.notes}</span>}
            </div>
          ))}
        </div>
      )}

      {/* Selected Day Agenda & Quick Add */}
      {!darkSurface && (
        <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: "12px", display: "flex", flexDirection: "column", gap: "8px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
            <span style={{ fontSize: "12px", fontWeight: 800, color: "#0f172a" }}>
              {selectedYmd} Agenda ({selectedItems.length})
            </span>
            {onAddPersonalDate && (
              <button
                type="button"
                onClick={() => setShowAddForm((p) => !p)}
                style={{
                  padding: "5px 10px",
                  borderRadius: "7px",
                  border: "1px solid #ddd6fe",
                  background: "#faf5ff",
                  color: "#7C3AED",
                  fontSize: "11px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {showAddForm ? "Close" : "+ Add Task"}
              </button>
            )}
          </div>

          {showAddForm && onAddPersonalDate && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!taskTitle.trim()) return;
                await onAddPersonalDate({
                  date: selectedYmd,
                  title: taskTitle.trim(),
                  notes: taskNotes.trim() || undefined,
                });
                setTaskTitle("");
                setTaskNotes("");
                setShowAddForm(false);
              }}
              style={{ display: "flex", flexDirection: "column", gap: "6px", padding: "10px", borderRadius: "10px", background: "#f8fafc", border: "1px solid #e2e8f0" }}
            >
              <input
                type="text"
                required
                placeholder={`Task for ${selectedYmd}...`}
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                style={{ height: "34px", padding: "0 10px", borderRadius: "7px", border: "1px solid #cbd5e1", fontSize: "12px", background: "#ffffff" }}
              />
              <div style={{ display: "flex", gap: "6px" }}>
                <input
                  type="text"
                  placeholder="Note (optional)"
                  value={taskNotes}
                  onChange={(e) => setTaskNotes(e.target.value)}
                  style={{ flex: 1, height: "34px", padding: "0 10px", borderRadius: "7px", border: "1px solid #cbd5e1", fontSize: "12px", background: "#ffffff" }}
                />
                <button
                  type="submit"
                  disabled={saving}
                  style={{
                    height: "34px",
                    padding: "0 12px",
                    borderRadius: "7px",
                    border: "none",
                    background: "linear-gradient(135deg, #7C3AED 0%, #C026D3 100%)",
                    color: "#ffffff",
                    fontSize: "11.5px",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  {saving ? "..." : "Save"}
                </button>
              </div>
            </form>
          )}

          {selectedItems.length === 0 ? (
            <div style={{ fontSize: "12px", color: "#64748b", padding: "8px 10px", borderRadius: "8px", background: "#f8fafc" }}>
              Hover or click any highlighted purple date to view purpose or add tasks.
            </div>
          ) : (
            selectedItems.map((item) => (
              <div
                key={item.id}
                style={{
                  padding: "9px 12px",
                  borderRadius: "10px",
                  background: item.type === "event" ? "#faf5ff" : "#f8fafc",
                  border: item.type === "event" ? "1px solid #e9d5ff" : "1px solid #e2e8f0",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", gap: "6px", alignItems: "center" }}>
                  <strong style={{ fontSize: "12.5px", color: "#0f172a" }}>{item.title}</strong>
                  <span style={{ fontSize: "10px", fontWeight: 800, color: "#7C3AED", textTransform: "uppercase" }}>
                    {item.type === "event" ? "Official" : "Personal"}
                  </span>
                </div>
                {item.notes && <div style={{ fontSize: "11.5px", color: "#475569", marginTop: "2px" }}>{item.notes}</div>}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
