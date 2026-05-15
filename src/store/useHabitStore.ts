import { create } from "zustand";
import {
  getCategories,
  getHabits,
  getCompletions,
  insertHabit,
  updateHabit as dbUpdateHabit,
  deleteHabit as dbDeleteHabit,
  deleteCategory as dbDeleteCategory,
  addCategory as dbAddCategory,
  toggleCompletion,
  getActiveRegularHabitsForDay,
  RegularHabit,
} from "@/db";

export interface Category {
  id: string;
  name: string;
  order_index: number;
}

export interface Habit {
  id: string;
  category_id: string | null;
  parent_id: string | null;
  name: string;
  description: string | null;
  order_index: number;
  sub_habits?: Habit[];
  completed?: boolean;
}

interface HabitState {
  categories: Category[];
  habits: Habit[];
  regularHabits: RegularHabit[];
  completions: Record<string, boolean>;
  loading: boolean;
  selectedDate: string;

  setSelectedDate: (date: string) => void;
  fetchData: () => Promise<void>;
  fetchRegularHabits: () => Promise<void>;
  addCategory: (name: string) => Promise<void>;
  addHabit: (habit: Omit<Habit, "id">) => Promise<void>;
  updateHabit: (id: string, updates: Partial<Omit<Habit, "id">>) => Promise<void>;
  toggleHabit: (habitId: string, date: string) => Promise<void>;
  deleteHabit: (habitId: string) => Promise<void>;
  deleteCategory: (categoryId: string) => Promise<void>;
}

export const useHabitStore = create<HabitState>((set, get) => ({
  categories: [],
  habits: [],
  regularHabits: [],
  completions: {},
  loading: false,
  selectedDate: new Date().toISOString().split("T")[0],

  setSelectedDate: (date) => set({ selectedDate: date }),

  fetchData: async () => {
    try {
      set({ loading: true });
      const selectedDate = get().selectedDate;
      const dayOfWeek = new Date(selectedDate + "T00:00:00").getDay();

      const [categories, habits, completionsList, regularHabits] = await Promise.all([
        getCategories(),
        getHabits(),
        getCompletions(),
        getActiveRegularHabitsForDay(dayOfWeek),
      ]);

      const completionMap: Record<string, boolean> = {};
      completionsList.forEach((c) => {
        if (c.state) completionMap[`${c.habit_id}-${c.date}`] = true;
      });

      set({ categories, habits, regularHabits, completions: completionMap, loading: false });
    } catch (error) {
      console.error("Failed to fetch data:", error);
      set({ loading: false });
    }
  },

  fetchRegularHabits: async () => {
    try {
      const selectedDate = get().selectedDate;
      const dayOfWeek = new Date(selectedDate + "T00:00:00").getDay();
      const regularHabits = await getActiveRegularHabitsForDay(dayOfWeek);
      set({ regularHabits });
    } catch (error) {
      console.error("Failed to fetch regular habits:", error);
    }
  },

  addCategory: async (name) => {
    try {
      await dbAddCategory(name);
      await get().fetchData();
    } catch (error) {
      console.error("Failed to add category:", error);
    }
  },

  addHabit: async (habit) => {
    try {
      await insertHabit(habit);
      await get().fetchData();
    } catch (error) {
      console.error("Failed to add habit:", error);
      throw error;
    }
  },

  updateHabit: async (id, updates) => {
    try {
      await dbUpdateHabit(id, updates);
      // Optimistic update — no full refetch needed for simple renames
      set((state) => ({
        habits: state.habits.map((h) =>
          h.id === id ? { ...h, ...updates } : h
        ),
      }));
    } catch (error) {
      console.error("Failed to update habit:", error);
    }
  },

  toggleHabit: async (habitId, date) => {
    const key = `${habitId}-${date}`;
    const currentState = get().completions[key] || false;
    try {
      const newState = await toggleCompletion(habitId, date, currentState);
      set((state) => ({
        completions: { ...state.completions, [key]: newState },
      }));
    } catch (error) {
      console.error("Failed to toggle habit:", error);
    }
  },

  deleteHabit: async (habitId) => {
    try {
      await dbDeleteHabit(habitId);
      await get().fetchData();
    } catch (error) {
      console.error("Failed to delete habit:", error);
    }
  },

  deleteCategory: async (categoryId) => {
    try {
      await dbDeleteCategory(categoryId);
      await get().fetchData();
    } catch (error) {
      console.error("Failed to delete category:", error);
    }
  },
}));
