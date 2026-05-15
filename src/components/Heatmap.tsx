import React, { useMemo, useState, useRef } from "react";
import {
  format,
  eachDayOfInterval,
  subDays,
  startOfToday,
  startOfWeek,
} from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { Habit } from "@/store/useHabitStore";

interface HeatmapProps {
  habits: Habit[];
  completions: Record<string, boolean>;
  range?: "1m" | "6m" | "1y";
}

const DAY_LABELS = ["Mon", "", "Wed", "", "Fri", "", "Sun"];

// Max cell size in px — grid will be capped to this × numWeeks width
// This prevents cells from bloating on small ranges (1M = 5 cols only)
const MAX_CELL_PX = 42;
const GAP_PX = 4;
const DAY_LABEL_WIDTH = 32; // px for the day-label column

export const Heatmap: React.FC<HeatmapProps> = ({
  habits,
  completions,
  range = "6m",
}) => {
  const [tooltip, setTooltip] = useState<{
    date: Date;
    x: number;
    y: number;
    stats: ReturnType<typeof getDayStats>;
  } | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);

  const days = useMemo(() => {
    switch (range) {
      case "1m": return 30;
      case "6m": return 182;
      case "1y": return 365;
    }
  }, [range]);

  const { weeks, monthMarkers } = useMemo(() => {
    const end = startOfToday();
    const start = subDays(end, days - 1);
    const paddedStart = startOfWeek(start, { weekStartsOn: 1 });
    const allDays = eachDayOfInterval({ start: paddedStart, end });

    const weeks: (Date | null)[][] = [];
    let week: (Date | null)[] = [];

    allDays.forEach((date) => {
      week.push(date < start ? null : date);
      if (week.length === 7) {
        weeks.push(week);
        week = [];
      }
    });
    if (week.length > 0) {
      while (week.length < 7) week.push(null);
      weeks.push(week);
    }

    const markers: { col: number; label: string }[] = [];
    weeks.forEach((w, colIdx) => {
      const firstReal = w.find((d) => d !== null) as Date | undefined;
      if (!firstReal) return;
      if (firstReal.getDate() <= 7) {
        const label = format(firstReal, "MMM");
        if (!markers.length || markers[markers.length - 1].label !== label) {
          markers.push({ col: colIdx, label });
        }
      }
    });

    return { weeks, monthMarkers: markers };
  }, [days]);

  function getDayStats(date: Date) {
    const dateStr = format(date, "yyyy-MM-dd");
    const total = habits.length;
    const completed = total > 0
      ? habits.filter((h) => completions[`${h.id}-${dateStr}`]).length
      : 0;
    const missed = total - completed;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
    const score = total > 0 ? (completed / total) * 5 : 0;
    const isFuture = date > startOfToday();
    return { score, completed, missed, percent, dateStr, isFuture, total };
  }

  function getCellStyle(stats: ReturnType<typeof getDayStats>) {
    if (stats.isFuture) return { bg: "bg-zinc-900/20", glow: false };
    if (stats.total === 0 || stats.score === 0) return { bg: "bg-zinc-800/60", glow: false };
    if (stats.score < 1.5) return { bg: "bg-emerald-950", glow: false };
    if (stats.score < 3) return { bg: "bg-emerald-800/60", glow: false };
    if (stats.score < 4.5) return { bg: "bg-emerald-500/80", glow: true };
    return { bg: "bg-emerald-400", glow: true };
  }

  const handleMouseEnter = (e: React.MouseEvent, date: Date, stats: ReturnType<typeof getDayStats>) => {
    const rect = (e.target as HTMLElement).getBoundingClientRect();
    const containerRect = containerRef.current?.getBoundingClientRect();
    if (!containerRect) return;
    setTooltip({
      date,
      x: rect.left - containerRect.left + rect.width / 2,
      y: rect.top - containerRect.top,
      stats,
    });
  };

  // Cap the grid width so small ranges don't produce giant cells
  const gridMaxPx = weeks.length * (MAX_CELL_PX + GAP_PX);

  return (
    <div ref={containerRef} className="relative w-full select-none">

      {/* Constrained wrapper — keeps month labels + grid aligned */}
      <div style={{ maxWidth: `min(100%, ${gridMaxPx + DAY_LABEL_WIDTH}px)` }}>
        {/* Month labels */}
        <div className="relative h-5 mb-2 ml-8">
          {monthMarkers.map((m, i) => (
            <span
              key={i}
              className="absolute text-[10px] font-bold text-zinc-500 uppercase tracking-widest"
              style={{ left: `calc(${(m.col / weeks.length) * 100}%)` }}
            >
              {m.label}
            </span>
          ))}
        </div>

        <div className="flex w-full gap-0">
          {/* Day labels */}
          <div
            className="flex flex-col justify-around pr-2 shrink-0"
            style={{ width: `${DAY_LABEL_WIDTH}px` }}
          >
            {DAY_LABELS.map((label, i) => (
              <span
                key={i}
                className="text-[9px] font-semibold text-zinc-600 leading-none h-[13px] flex items-center"
              >
                {label}
              </span>
            ))}
          </div>

          {/* Grid */}
          <div
            className="grid flex-1"
            style={{
              gridTemplateColumns: `repeat(${weeks.length}, 1fr)`,
              gap: `${GAP_PX}px`,
            }}
          >
            {weeks.map((week, colIdx) =>
              week.map((date, rowIdx) => {
                if (!date) {
                  return (
                    <div
                      key={`${colIdx}-${rowIdx}`}
                      style={{ aspectRatio: "1" }}
                    />
                  );
                }
                const stats = getDayStats(date);
                const { bg, glow } = getCellStyle(stats);
                return (
                  <motion.div
                    key={`${colIdx}-${rowIdx}`}
                    whileHover={{ scale: 1.3, zIndex: 20 }}
                    transition={{ type: "spring", stiffness: 400, damping: 25 }}
                    className={cn(
                      "rounded-md cursor-pointer transition-colors duration-500 relative",
                      bg,
                      glow && "shadow-[0_0_8px_rgba(52,211,153,0.4)]"
                    )}
                    style={{ aspectRatio: "1" }}
                    onMouseEnter={(e) => handleMouseEnter(e, date, stats)}
                    onMouseLeave={() => setTooltip(null)}
                  />
                );
              })
            )}
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center justify-end gap-1.5 mt-3 ml-8">
          <span className="text-[9px] text-zinc-700 font-medium mr-0.5">Less</span>
          {[
            "bg-zinc-800/60",
            "bg-emerald-950",
            "bg-emerald-800/60",
            "bg-emerald-500/80",
            "bg-emerald-400",
          ].map((c, i) => (
            <div key={i} className={cn("w-3 h-3 rounded-[3px]", c)} />
          ))}
          <span className="text-[9px] text-zinc-700 font-medium ml-0.5">More</span>
        </div>
      </div>

      {/* Floating Tooltip */}
      <AnimatePresence>
        {tooltip && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="absolute z-50 pointer-events-none"
            style={{
              left: tooltip.x,
              top: tooltip.y - 12,
              transform: "translate(-50%, -100%)",
            }}
          >
            <div className="bg-zinc-950 border border-zinc-800/80 rounded-2xl p-3.5 shadow-2xl min-w-[155px] backdrop-blur-sm">
              <p className="text-[11px] font-bold text-zinc-300 mb-2.5">
                {format(tooltip.date, "MMM d, yyyy")}
              </p>
              <div className="space-y-1.5">
                <div className="flex justify-between gap-6 items-center">
                  <span className="text-[10px] text-zinc-600">Score</span>
                  <span className="text-[11px] font-bold text-emerald-400">
                    {tooltip.stats.score.toFixed(1)}
                    <span className="text-zinc-700 font-normal"> / 5</span>
                  </span>
                </div>
                <div className="flex justify-between gap-6 items-center">
                  <span className="text-[10px] text-zinc-600">Completed</span>
                  <span className="text-[10px] font-semibold text-zinc-300">
                    {tooltip.stats.completed}
                  </span>
                </div>
                <div className="flex justify-between gap-6 items-center">
                  <span className="text-[10px] text-zinc-600">Missed</span>
                  <span className="text-[10px] font-semibold text-zinc-600">
                    {tooltip.stats.missed}
                  </span>
                </div>
                {/* Progress bar */}
                <div className="mt-2.5 h-[3px] rounded-full bg-zinc-800 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${tooltip.stats.percent}%` }}
                    transition={{ duration: 0.5, ease: "easeOut" }}
                    className="h-full bg-emerald-500 rounded-full"
                  />
                </div>
                <p className="text-right text-[9px] text-zinc-700 mt-0.5">
                  {tooltip.stats.percent}% complete
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
