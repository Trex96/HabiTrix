import React, { useEffect, useState } from "react";
import { format, isToday, startOfToday } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, X, BarChart2, RefreshCw } from "lucide-react";
import { Layout } from "@/components/Layout";
import { HabitCard } from "@/components/HabitCard";
import { RegularHabitCard } from "@/components/RegularHabitCard";
import { Heatmap } from "@/components/Heatmap";
import { ConsistencyGraph } from "@/components/ConsistencyGraph";
import { useHabitStore } from "@/store/useHabitStore";
import { Button } from "@/components/ui/button";
import { HabitDialog } from "@/components/HabitDialog";
import { RegularHabitsDialog } from "@/components/RegularHabitsDialog";
import { cn } from "@/lib/utils";

export const Dashboard: React.FC = () => {
  const {
    fetchData,
    fetchRegularHabits,
    habits,
    regularHabits,
    completions,
    selectedDate,
    setSelectedDate,
    loading,
    toggleHabit,
  } = useHabitStore();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isRegularDialogOpen, setIsRegularDialogOpen] = useState(false);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [heatmapRange, setHeatmapRange] = useState<"1m" | "6m" | "1y">("6m");

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Re-fetch regular habits when date changes (different day = different schedule)
  useEffect(() => {
    fetchRegularHabits();
  }, [selectedDate, fetchRegularHabits]);

  const dateObj = new Date(selectedDate + "T00:00:00");
  const isSelectedToday = isToday(dateObj);
  const mainHabits = habits.filter((h) => !h.parent_id);

  // Combined total for score calculation
  const getTodayScore = () => {
    const totalOneOff = mainHabits.length;
    const totalRegular = regularHabits.length;
    const total = totalOneOff + totalRegular;
    if (total === 0) return 0;
    const completedOneOff = mainHabits.filter(
      (h) => completions[`${h.id}-${selectedDate}`]
    ).length;
    const completedRegular = regularHabits.filter(
      (h) => completions[`${h.id}-${selectedDate}`]
    ).length;
    return ((completedOneOff + completedRegular) / total) * 5;
  };

  const hasAnyHabits = mainHabits.length > 0 || regularHabits.length > 0;

  return (
    <Layout>
      <div className="flex flex-col min-h-[80vh]">

        {/* Top Navigation */}
        <div className="flex justify-between items-center mb-16">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowAnalytics(!showAnalytics)}
            className="p-3 rounded-2xl bg-zinc-900/50 border border-zinc-800/50 text-zinc-400 hover:text-white transition-all"
          >
            {showAnalytics ? <X className="w-6 h-6" /> : <BarChart2 className="w-6 h-6" />}
          </motion.button>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              className="text-zinc-500 hover:text-zinc-200 transition-colors uppercase tracking-[0.25em] text-[9px] font-black border border-zinc-800/50 hover:border-zinc-700 rounded-xl px-4 h-9"
              onClick={() => setIsRegularDialogOpen(true)}
            >
              <RefreshCw className="w-3 h-3 mr-1.5" />
              Regular Habits
            </Button>
            <Button
              variant="ghost"
              className="text-zinc-500 hover:text-zinc-200 transition-colors uppercase tracking-[0.25em] text-[9px] font-black border border-zinc-800/50 hover:border-zinc-700 rounded-xl px-4 h-9"
              onClick={() => setIsDialogOpen(true)}
            >
              <Plus className="w-3.5 h-3.5 mr-1.5" />
              New Ritual
            </Button>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {!showAnalytics ? (
            <motion.div
              key="home"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="flex-1 flex flex-col"
            >
              {/* Date Header */}
              <div className="mb-12">
                <h1 className="text-5xl md:text-7xl font-bold tracking-tighter mb-2">
                  {isSelectedToday ? "Today" : format(dateObj, "MMM d")}
                </h1>
                <div className="flex items-center gap-4">
                  <div className="h-px w-12 bg-zinc-800" />
                  <p className="text-zinc-500 font-medium text-sm uppercase tracking-[0.2em]">
                    {format(dateObj, "EEEE, yyyy")}
                  </p>
                </div>
              </div>

              {/* Checklist */}
              <div className="flex-1 space-y-1">
                {loading ? (
                  <div className="py-20 flex justify-center">
                    <div className="w-4 h-4 bg-zinc-800 rounded-full animate-pulse" />
                  </div>
                ) : (
                  <>
                    {/* Regular habits section */}
                    {regularHabits.length > 0 && (
                      <div className="mb-6">
                        <p className="text-[9px] uppercase tracking-[0.25em] text-zinc-700 font-bold mb-3 ml-1">
                          Regular
                        </p>
                        <div className="space-y-2">
                          {regularHabits.map((habit, index) => (
                            <motion.div
                              key={habit.id}
                              initial={{ opacity: 0, x: -10 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: index * 0.05 }}
                            >
                              <RegularHabitCard
                                habit={habit}
                                date={selectedDate}
                                isCompleted={!!completions[`${habit.id}-${selectedDate}`]}
                                onToggle={() => toggleHabit(habit.id, selectedDate)}
                              />
                            </motion.div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* One-off habits section */}
                    {mainHabits.length > 0 && (
                      <div>
                        {regularHabits.length > 0 && (
                          <p className="text-[9px] uppercase tracking-[0.25em] text-zinc-700 font-bold mb-3 ml-1">
                            Rituals
                          </p>
                        )}
                        <div className="space-y-2">
                          {mainHabits.map((habit, index) => (
                            <motion.div
                              key={habit.id}
                              initial={{ opacity: 0, x: -10 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: (regularHabits.length + index) * 0.05 }}
                            >
                              <HabitCard habit={habit} date={selectedDate} />
                            </motion.div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Empty state */}
                    {!hasAnyHabits && (
                      <div className="py-32 text-center">
                        <p className="text-zinc-600 italic">
                          "The journey of a thousand miles begins with a single step."
                        </p>
                        <div className="flex justify-center gap-3 mt-4">
                          <Button
                            variant="link"
                            className="text-zinc-500 hover:text-white"
                            onClick={() => setIsRegularDialogOpen(true)}
                          >
                            Set up regular habits
                          </Button>
                          <span className="text-zinc-700 self-center">or</span>
                          <Button
                            variant="link"
                            className="text-zinc-400 hover:text-white"
                            onClick={() => setIsDialogOpen(true)}
                          >
                            Begin your ritual
                          </Button>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Footer Score */}
              {!loading && hasAnyHabits && (
                <div className="mt-20 pt-8 border-t border-zinc-900 flex justify-between items-end">
                  <div>
                    <p className="text-[10px] uppercase tracking-widest text-zinc-600 mb-1">
                      Daily Discipline
                    </p>
                    <p className="text-2xl font-bold text-zinc-400">
                      {getTodayScore().toFixed(1)}{" "}
                      <span className="text-zinc-700 text-lg">/ 5.0</span>
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-zinc-600 text-xs hover:bg-zinc-900"
                    onClick={() => setSelectedDate(format(startOfToday(), "yyyy-MM-dd"))}
                  >
                    Reset to Today
                  </Button>
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="analytics"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-16"
            >
              <div>
                <h2 className="text-3xl font-bold tracking-tight mb-8">
                  Discipline Analytics
                </h2>

                <div className="space-y-6">
                  <div className="flex justify-between items-center">
                    <p className="text-xs uppercase tracking-widest text-zinc-500 font-bold">
                      Intensity Grid
                    </p>
                    <div className="flex bg-zinc-900/50 p-1 rounded-xl border border-zinc-800/50">
                      {(["1m", "6m", "1y"] as const).map((r) => (
                        <button
                          key={r}
                          onClick={() => setHeatmapRange(r)}
                          className={cn(
                            "px-3 py-1 text-[10px] font-bold uppercase transition-all rounded-lg",
                            heatmapRange === r
                              ? "bg-zinc-800 text-white"
                              : "text-zinc-600 hover:text-zinc-400"
                          )}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="bg-zinc-900/20 p-5 pt-4 rounded-[2rem] border border-zinc-800/30">
                    <Heatmap
                      habits={habits}
                      completions={completions}
                      range={heatmapRange}
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-6">
                <p className="text-xs uppercase tracking-widest text-zinc-500 font-bold">
                  Consistency Trend
                </p>
                <div className="bg-zinc-900/20 p-8 rounded-[2rem] border border-zinc-800/30">
                  <ConsistencyGraph habits={habits} completions={completions} />
                </div>
              </div>

              <div className="pt-8 text-center">
                <p className="text-zinc-600 text-sm italic">
                  "We are what we repeatedly do."
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <HabitDialog open={isDialogOpen} onOpenChange={setIsDialogOpen} />
      <RegularHabitsDialog
        open={isRegularDialogOpen}
        onOpenChange={(open) => {
          setIsRegularDialogOpen(open);
          // Refresh regular habits when dialog closes
          if (!open) fetchRegularHabits();
        }}
      />
    </Layout>
  );
};
