import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { RegularHabit } from "@/db";

interface RegularHabitCardProps {
  habit: RegularHabit;
  date: string;
  isCompleted: boolean;
  onToggle: () => void;
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export const RegularHabitCard: React.FC<RegularHabitCardProps> = ({
  habit,
  isCompleted,
  onToggle,
}) => {
  const scheduleLabel =
    habit.schedule_type === "daily"
      ? "Every day"
      : habit.schedule_days.map((d) => DAYS[d]).join(" · ");

  return (
    <div
      className={cn(
        "group flex items-center gap-4 px-5 py-4 rounded-2xl border transition-all duration-500",
        isCompleted
          ? "bg-green-500/5 border-green-500/20"
          : "bg-zinc-900/10 border-zinc-800/40 hover:border-zinc-700/60 hover:bg-zinc-900/20"
      )}
    >
      {/* Checkbox */}
      <motion.button
        whileTap={{ scale: 0.8 }}
        onClick={onToggle}
        className={cn(
          "shrink-0 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all duration-500",
          isCompleted
            ? "bg-green-500 border-green-500 shadow-[0_0_16px_rgba(34,197,94,0.35)]"
            : "border-zinc-700 group-hover:border-zinc-500"
        )}
      >
        <AnimatePresence>
          {isCompleted && (
            <motion.div
              initial={{ scale: 0, rotate: -30 }}
              animate={{ scale: 1, rotate: 0 }}
              exit={{ scale: 0 }}
              transition={{ type: "spring", stiffness: 400, damping: 20 }}
            >
              <Check className="w-3 h-3 text-black stroke-[3]" />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.button>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <p
          className={cn(
            "font-semibold tracking-tight transition-all duration-500 text-lg",
            isCompleted ? "text-green-400/50 line-through" : "text-zinc-100"
          )}
        >
          {habit.name}
        </p>
        {habit.description && !isCompleted && (
          <p className="text-xs text-zinc-500 mt-0.5">{habit.description}</p>
        )}
      </div>

      {/* Schedule Badge */}
      <div className="shrink-0 flex items-center gap-1.5 opacity-40 group-hover:opacity-70 transition-opacity">
        <RefreshCw className="w-3 h-3 text-zinc-500" />
        <span className="text-[9px] text-zinc-500 uppercase tracking-widest font-bold">
          {scheduleLabel}
        </span>
      </div>
    </div>
  );
};
