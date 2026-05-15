import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, ChevronRight, Pencil, Trash2, MoreVertical } from "lucide-react";
import { cn } from "@/lib/utils";
import { Habit, useHabitStore } from "@/store/useHabitStore";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface HabitCardProps {
  habit: Habit;
  date: string;
  isNested?: boolean;
}

export const HabitCard: React.FC<HabitCardProps> = ({
  habit,
  date,
  isNested = false,
}) => {
  const [isExpanded, setIsExpanded] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(habit.name);
  const [editDesc, setEditDesc] = useState(habit.description ?? "");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const { completions, toggleHabit, habits, deleteHabit, updateHabit } =
    useHabitStore();

  const isCompleted = !!completions[`${habit.id}-${date}`];
  const subHabits = habits.filter((h) => h.parent_id === habit.id);
  const hasSubHabits = subHabits.length > 0;

  // Focus input when edit mode opens
  useEffect(() => {
    if (isEditing) inputRef.current?.focus();
  }, [isEditing]);

  const handleSaveEdit = async () => {
    const trimmedName = editName.trim();
    if (!trimmedName) {
      setEditName(habit.name); // revert if empty
      setIsEditing(false);
      return;
    }
    await updateHabit(habit.id, {
      name: trimmedName,
      description: editDesc.trim() || null,
    });
    setIsEditing(false);
  };

  const handleCancelEdit = () => {
    setEditName(habit.name);
    setEditDesc(habit.description ?? "");
    setIsEditing(false);
  };

  const handleDelete = async () => {
    await deleteHabit(habit.id);
    setConfirmDelete(false);
  };

  return (
    <div className={cn("group flex flex-col", isNested ? "mt-3" : "mb-3")}>
      <div className="flex items-start gap-3">
        {/* Nesting guide line */}
        {isNested && (
          <div className="shrink-0 flex">
            <div className="w-px bg-zinc-800 ml-3 mr-5 relative self-stretch">
              <div className="absolute top-5 left-0 w-4 h-px bg-zinc-800" />
            </div>
          </div>
        )}

        <div className="flex-1 flex flex-col">
          {/* Card row */}
          <div
            className={cn(
              "flex items-center gap-4 px-5 py-4 rounded-2xl border transition-all duration-500",
              isCompleted
                ? "bg-green-500/8 border-green-500/25"
                : "bg-zinc-900/20 hover:bg-zinc-900/40 border-zinc-800/50 hover:border-zinc-700"
            )}
          >
            {/* Checkbox */}
            <motion.button
              whileTap={{ scale: 0.8 }}
              onClick={() => toggleHabit(habit.id, date)}
              className={cn(
                "shrink-0 w-7 h-7 rounded-full border-2 flex items-center justify-center transition-all duration-500",
                isCompleted
                  ? "bg-green-500 border-green-500 shadow-[0_0_18px_rgba(34,197,94,0.35)]"
                  : "border-zinc-700 group-hover:border-zinc-500"
              )}
            >
              <AnimatePresence>
                {isCompleted && (
                  <motion.div
                    initial={{ scale: 0, rotate: -45 }}
                    animate={{ scale: 1, rotate: 0 }}
                    exit={{ scale: 0 }}
                    transition={{ type: "spring", stiffness: 400, damping: 20 }}
                  >
                    <Check className="w-4 h-4 text-black stroke-[3.5]" />
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.button>

            {/* Name / Inline Editor */}
            <div
              className="flex-1 min-w-0 cursor-pointer"
              onClick={() => hasSubHabits && !isEditing && setIsExpanded(!isExpanded)}
            >
              {isEditing ? (
                <div className="space-y-1.5" onClick={(e) => e.stopPropagation()}>
                  <input
                    ref={inputRef}
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleSaveEdit();
                      if (e.key === "Escape") handleCancelEdit();
                    }}
                    className="w-full bg-transparent text-zinc-100 font-semibold text-lg tracking-tight border-b border-zinc-600 focus:border-zinc-400 outline-none pb-0.5 transition-colors"
                    placeholder="Habit name..."
                  />
                  <input
                    value={editDesc}
                    onChange={(e) => setEditDesc(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleSaveEdit();
                      if (e.key === "Escape") handleCancelEdit();
                    }}
                    className="w-full bg-transparent text-zinc-500 text-sm border-b border-zinc-800 focus:border-zinc-700 outline-none pb-0.5 transition-colors"
                    placeholder="Add a note (optional)..."
                  />
                  <div className="flex gap-3 pt-1">
                    <button
                      onClick={handleSaveEdit}
                      className="text-[10px] font-bold uppercase tracking-widest text-green-400 hover:text-green-300 transition-colors"
                    >
                      Save
                    </button>
                    <button
                      onClick={handleCancelEdit}
                      className="text-[10px] font-bold uppercase tracking-widest text-zinc-600 hover:text-zinc-400 transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <h3
                    className={cn(
                      "font-semibold text-lg tracking-tight transition-all duration-500 truncate",
                      isCompleted
                        ? "text-green-400/50 line-through"
                        : "text-zinc-100"
                    )}
                  >
                    {habit.name}
                  </h3>
                  {habit.description && !isCompleted && (
                    <p className="text-xs text-zinc-500 mt-0.5 truncate">
                      {habit.description}
                    </p>
                  )}
                </>
              )}
            </div>

            {/* Actions */}
            {!isEditing && (
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200 shrink-0">
                {/* Expand toggle */}
                {hasSubHabits && (
                  <motion.button
                    animate={{ rotate: isExpanded ? 90 : 0 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsExpanded(!isExpanded);
                    }}
                    className="p-1.5 hover:bg-zinc-800 rounded-xl text-zinc-500 hover:text-zinc-300 transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </motion.button>
                )}

                {/* Three-dot menu */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className="p-1.5 hover:bg-zinc-800 rounded-xl text-zinc-600 hover:text-zinc-300 transition-colors">
                      <MoreVertical className="w-4 h-4" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    className="bg-zinc-900 border-zinc-800 text-zinc-200 min-w-[160px] rounded-2xl p-1.5 shadow-2xl"
                    align="end"
                  >
                    <DropdownMenuItem
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl cursor-pointer hover:bg-zinc-800 focus:bg-zinc-800 text-sm"
                      onClick={() => {
                        setEditName(habit.name);
                        setEditDesc(habit.description ?? "");
                        setIsEditing(true);
                      }}
                    >
                      <Pencil className="w-3.5 h-3.5 text-zinc-400" />
                      Rename
                    </DropdownMenuItem>

                    <DropdownMenuSeparator className="bg-zinc-800 my-1" />

                    {confirmDelete ? (
                      <div className="px-3 py-2 space-y-2">
                        <p className="text-[10px] text-zinc-500 uppercase tracking-wider">
                          Are you sure?
                        </p>
                        <div className="flex gap-2">
                          <button
                            onClick={handleDelete}
                            className="flex-1 py-1.5 bg-red-500/20 hover:bg-red-500/30 text-red-400 text-xs font-bold rounded-lg transition-colors"
                          >
                            Delete
                          </button>
                          <button
                            onClick={() => setConfirmDelete(false)}
                            className="flex-1 py-1.5 bg-zinc-800 text-zinc-400 text-xs font-bold rounded-lg transition-colors"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <DropdownMenuItem
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl cursor-pointer text-red-400 hover:bg-red-500/10 focus:bg-red-500/10 text-sm"
                        onClick={() => setConfirmDelete(true)}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            )}
          </div>

          {/* Sub-habits */}
          <AnimatePresence>
            {isExpanded && hasSubHabits && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                className="overflow-hidden pl-4"
              >
                {subHabits.map((sub) => (
                  <HabitCard key={sub.id} habit={sub} date={date} isNested />
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};
