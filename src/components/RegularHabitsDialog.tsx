import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Trash2, CalendarDays, Clock, Pencil, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  RegularHabit,
  ScheduleType,
  getRegularHabits,
  addRegularHabit,
  updateRegularHabit,
  deleteRegularHabit,
} from "@/db";
import { cn } from "@/lib/utils";

interface RegularHabitsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const DAYS = [
  { label: "Sun", value: 0 },
  { label: "Mon", value: 1 },
  { label: "Tue", value: 2 },
  { label: "Wed", value: 3 },
  { label: "Thu", value: 4 },
  { label: "Fri", value: 5 },
  { label: "Sat", value: 6 },
];

const SCHEDULE_PRESETS = [
  { label: "Weekdays", days: [1, 2, 3, 4, 5] },
  { label: "Weekend", days: [0, 6] },
  { label: "Mon/Wed/Fri", days: [1, 3, 5] },
  { label: "Tue/Thu", days: [2, 4] },
];

interface HabitFormState {
  name: string;
  description: string;
  scheduleType: ScheduleType;
  selectedDays: number[];
}

const defaultForm = (): HabitFormState => ({
  name: "",
  description: "",
  scheduleType: "daily",
  selectedDays: [],
});

type Mode = "list" | "add" | { type: "edit"; habit: RegularHabit };

export const RegularHabitsDialog: React.FC<RegularHabitsDialogProps> = ({
  open,
  onOpenChange,
}) => {
  const [habits, setHabits] = useState<RegularHabit[]>([]);
  const [mode, setMode] = useState<Mode>("list");
  const [form, setForm] = useState<HabitFormState>(defaultForm());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  useEffect(() => {
    if (open) { load(); setMode("list"); }
  }, [open]);

  const load = async () => {
    const data = await getRegularHabits();
    setHabits(data);
  };

  // ─── Form helpers ──────────────────────────────────────────────────────────
  const toggleDay = (day: number) =>
    setForm((f) => ({
      ...f,
      selectedDays: f.selectedDays.includes(day)
        ? f.selectedDays.filter((d) => d !== day)
        : [...f.selectedDays, day],
    }));

  const applyPreset = (days: number[]) =>
    setForm((f) => ({ ...f, selectedDays: days }));

  const openAdd = () => {
    setForm(defaultForm());
    setMode("add");
  };

  const openEdit = (habit: RegularHabit) => {
    setForm({
      name: habit.name,
      description: habit.description ?? "",
      scheduleType: habit.schedule_type,
      selectedDays: [...habit.schedule_days],
    });
    setMode({ type: "edit", habit });
  };

  const cancelForm = () => {
    setForm(defaultForm());
    setMode("list");
  };

  const isFormValid =
    form.name.trim() !== "" &&
    (form.scheduleType === "daily" || form.selectedDays.length > 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim() || null,
        schedule_type: form.scheduleType,
        schedule_days: form.scheduleType === "daily" ? [] : [...form.selectedDays].sort(),
      };

      if (typeof mode === "object" && mode.type === "edit") {
        await updateRegularHabit(mode.habit.id, payload);
      } else {
        await addRegularHabit(payload);
      }
      await load();
      cancelForm();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    await deleteRegularHabit(id);
    setDeleteTarget(null);
    await load();
  };

  const getScheduleLabel = (habit: RegularHabit): string => {
    if (habit.schedule_type === "daily") return "Every day";
    if (habit.schedule_days.length === 7) return "Every day";
    const sorted = [...habit.schedule_days].sort();
    if (JSON.stringify(sorted) === JSON.stringify([1, 2, 3, 4, 5])) return "Weekdays";
    if (JSON.stringify(sorted) === JSON.stringify([0, 6])) return "Weekends";
    return habit.schedule_days.map((d) => DAYS[d]?.label).join(", ");
  };

  const isEditing = typeof mode === "object" && mode.type === "edit";
  const isForm = mode === "add" || isEditing;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-zinc-950 border-zinc-800 text-white sm:max-w-[520px] max-h-[85vh] flex flex-col p-0 gap-0 overflow-hidden">

        {/* Header */}
        <div className="px-7 pt-7 pb-5 border-b border-zinc-900 flex items-center gap-4">
          <div className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 shrink-0">
            <CalendarDays className="w-4 h-4 text-zinc-400" />
          </div>
          <DialogHeader className="flex-1 min-w-0">
            <DialogTitle className="text-xl font-bold tracking-tight">
              {mode === "add" ? "New Regular Habit" : isEditing ? "Edit Habit" : "Regular Habits"}
            </DialogTitle>
            <DialogDescription className="text-zinc-500 text-xs mt-0.5">
              {isForm ? "Configure name, notes, and schedule." : "Habits that recur on a schedule."}
            </DialogDescription>
          </DialogHeader>
          {isForm && (
            <button
              onClick={cancelForm}
              className="shrink-0 p-2 rounded-xl hover:bg-zinc-800 text-zinc-500 hover:text-zinc-200 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto">
          <AnimatePresence mode="wait">
            {/* ── List view ─────────────────────────────────────────────── */}
            {!isForm && (
              <motion.div
                key="list"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="px-7 py-4 space-y-2"
              >
                {habits.length === 0 && (
                  <div className="py-12 text-center">
                    <div className="w-12 h-12 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center mx-auto mb-4">
                      <Clock className="w-5 h-5 text-zinc-600" />
                    </div>
                    <p className="text-zinc-500 text-sm">No regular habits yet.</p>
                  </div>
                )}

                <AnimatePresence initial={false}>
                  {habits.map((habit) => (
                    <motion.div
                      key={habit.id}
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: -12, height: 0, marginBottom: 0 }}
                      transition={{ duration: 0.25 }}
                      className="group flex items-center gap-4 p-4 rounded-2xl bg-zinc-900/40 border border-zinc-800/50 hover:border-zinc-700 transition-all"
                    >
                      {/* Day dots */}
                      <div className="flex gap-[3px] shrink-0">
                        {DAYS.map((d) => (
                          <div
                            key={d.value}
                            className={cn(
                              "w-2 h-2 rounded-full",
                              habit.schedule_type === "daily" || habit.schedule_days.includes(d.value)
                                ? "bg-green-500/70"
                                : "bg-zinc-800"
                            )}
                          />
                        ))}
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-zinc-100 truncate">
                          {habit.name}
                        </p>
                        <p className="text-[10px] text-zinc-500 mt-0.5 uppercase tracking-wider font-medium">
                          {getScheduleLabel(habit)}
                        </p>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => openEdit(habit)}
                          className="p-2 hover:bg-zinc-800 rounded-xl text-zinc-500 hover:text-zinc-200 transition-colors"
                          title="Edit"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>

                        {deleteTarget === habit.id ? (
                          <div className="flex items-center gap-1 bg-zinc-900 border border-zinc-800 rounded-xl p-1">
                            <button
                              onClick={() => handleDelete(habit.id)}
                              className="px-2.5 py-1 bg-red-500/20 hover:bg-red-500/30 text-red-400 text-[10px] font-bold rounded-lg transition-colors"
                            >
                              Delete
                            </button>
                            <button
                              onClick={() => setDeleteTarget(null)}
                              className="p-1 hover:bg-zinc-800 rounded-lg text-zinc-500"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setDeleteTarget(habit.id)}
                            className="p-2 hover:bg-red-500/10 rounded-xl text-zinc-600 hover:text-red-400 transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </motion.div>
            )}

            {/* ── Form view (add or edit) ─────────────────────────────── */}
            {isForm && (
              <motion.form
                key="form"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                onSubmit={handleSubmit}
                className="px-7 py-6 space-y-5"
              >
                {/* Name */}
                <div className="space-y-1.5">
                  <Label className="text-zinc-400 text-xs uppercase tracking-widest">
                    Habit Name
                  </Label>
                  <Input
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="e.g. Morning Run"
                    autoFocus
                    className="bg-zinc-900 border-zinc-800 focus:border-zinc-600 text-white placeholder:text-zinc-700"
                  />
                </div>

                {/* Description */}
                <div className="space-y-1.5">
                  <Label className="text-zinc-400 text-xs uppercase tracking-widest">
                    Notes <span className="text-zinc-700">(optional)</span>
                  </Label>
                  <Input
                    value={form.description}
                    onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                    placeholder="Keep it brief..."
                    className="bg-zinc-900 border-zinc-800 focus:border-zinc-600 text-white placeholder:text-zinc-700"
                  />
                </div>

                {/* Frequency type */}
                <div className="space-y-2">
                  <Label className="text-zinc-400 text-xs uppercase tracking-widest">
                    Frequency
                  </Label>
                  <div className="flex gap-2">
                    {(["daily", "days"] as ScheduleType[]).map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, scheduleType: type }))}
                        className={cn(
                          "flex-1 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider border transition-all",
                          form.scheduleType === type
                            ? "bg-white text-black border-white"
                            : "bg-transparent text-zinc-400 border-zinc-800 hover:border-zinc-700"
                        )}
                      >
                        {type === "daily" ? "Every Day" : "Specific Days"}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Day picker */}
                <AnimatePresence>
                  {form.scheduleType === "days" && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="space-y-3 overflow-hidden"
                    >
                      {/* Presets */}
                      <div className="flex flex-wrap gap-1.5">
                        {SCHEDULE_PRESETS.map((p) => {
                          const active =
                            JSON.stringify([...form.selectedDays].sort()) ===
                            JSON.stringify([...p.days].sort());
                          return (
                            <button
                              key={p.label}
                              type="button"
                              onClick={() => applyPreset(p.days)}
                              className={cn(
                                "px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider border transition-all",
                                active
                                  ? "bg-zinc-700 text-white border-zinc-600"
                                  : "bg-transparent text-zinc-600 border-zinc-800 hover:border-zinc-700 hover:text-zinc-400"
                              )}
                            >
                              {p.label}
                            </button>
                          );
                        })}
                      </div>

                      {/* Day toggles */}
                      <div className="flex gap-1.5">
                        {DAYS.map((d) => (
                          <button
                            key={d.value}
                            type="button"
                            onClick={() => toggleDay(d.value)}
                            className={cn(
                              "flex-1 py-2 rounded-xl text-[10px] font-bold uppercase tracking-wider border transition-all",
                              form.selectedDays.includes(d.value)
                                ? "bg-green-500/20 text-green-400 border-green-500/40"
                                : "bg-transparent text-zinc-600 border-zinc-800 hover:border-zinc-700"
                            )}
                          >
                            {d.label}
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Submit */}
                <div className="flex gap-3 pt-2">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={cancelForm}
                    className="flex-1 text-zinc-500 hover:text-zinc-200 border border-zinc-800 hover:bg-zinc-900 rounded-xl"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={isSubmitting || !isFormValid}
                    className="flex-1 bg-white text-black hover:bg-zinc-200 font-bold rounded-xl"
                  >
                    {isSubmitting ? "Saving..." : isEditing ? "Save Changes" : "Add Habit"}
                  </Button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>
        </div>

        {/* Footer — only in list view */}
        {!isForm && (
          <div className="px-7 py-5 border-t border-zinc-900">
            <Button
              onClick={openAdd}
              className="w-full bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-800 hover:border-zinc-700 rounded-xl font-medium gap-2"
              variant="ghost"
            >
              <Plus className="w-4 h-4" />
              New Regular Habit
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
