import { v4 as uuidv4 } from "uuid";

// ─── Schedule Types ────────────────────────────────────────────────────────────
// "daily"  → every day
// "days:0,2,4" → 0=Sun,1=Mon,2=Tue,3=Wed,4=Thu,5=Fri,6=Sat
export type ScheduleType = "daily" | "days";

export interface RegularHabit {
  id: string;
  name: string;
  description: string | null;
  schedule_type: ScheduleType;
  schedule_days: number[]; // [] means all days (used when schedule_type is "daily")
  order_index: number;
  created_at: string;
}

// ─── Types ────────────────────────────────────────────────────────────────────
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
}

export interface Completion {
  habit_id: string;
  date: string;
  state: boolean;
}

// ─── Storage Keys ─────────────────────────────────────────────────────────────
const KEYS = {
  categories: "discipline_os_categories",
  habits: "discipline_os_habits",
  completions: "discipline_os_completions",
  regularHabits: "discipline_os_regular_habits",
};

// ─── Generic read/write ───────────────────────────────────────────────────────
function readStore<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeStore<T>(key: string, data: T[]): void {
  localStorage.setItem(key, JSON.stringify(data));
}

// ─── Regular Habits API ───────────────────────────────────────────────────────
export async function getRegularHabits(): Promise<RegularHabit[]> {
  return readStore<RegularHabit>(KEYS.regularHabits).sort(
    (a, b) => a.order_index - b.order_index
  );
}

export async function addRegularHabit(
  habit: Omit<RegularHabit, "id" | "order_index" | "created_at">
): Promise<void> {
  const habits = readStore<RegularHabit>(KEYS.regularHabits);
  habits.push({
    id: uuidv4(),
    ...habit,
    order_index: habits.length,
    created_at: new Date().toISOString(),
  });
  writeStore(KEYS.regularHabits, habits);
}

export async function updateRegularHabit(
  id: string,
  updates: Partial<Omit<RegularHabit, "id">>
): Promise<void> {
  const habits = readStore<RegularHabit>(KEYS.regularHabits);
  const idx = habits.findIndex((h) => h.id === id);
  if (idx >= 0) {
    habits[idx] = { ...habits[idx], ...updates };
    writeStore(KEYS.regularHabits, habits);
  }
}

export async function deleteRegularHabit(id: string): Promise<void> {
  writeStore(
    KEYS.regularHabits,
    readStore<RegularHabit>(KEYS.regularHabits).filter((h) => h.id !== id)
  );
}

/** Returns regular habits that are active on the given JS day-of-week (0=Sun…6=Sat) */
export async function getActiveRegularHabitsForDay(
  dayOfWeek: number
): Promise<RegularHabit[]> {
  const all = await getRegularHabits();
  return all.filter((h) => {
    if (h.schedule_type === "daily") return true;
    return h.schedule_days.includes(dayOfWeek);
  });
}

// ─── One-off Habit API ────────────────────────────────────────────────────────
export async function getCategories(): Promise<Category[]> {
  return readStore<Category>(KEYS.categories).sort(
    (a, b) => a.order_index - b.order_index
  );
}

export async function addCategory(name: string): Promise<void> {
  const categories = readStore<Category>(KEYS.categories);
  categories.push({ id: uuidv4(), name, order_index: categories.length });
  writeStore(KEYS.categories, categories);
}

export async function deleteCategory(id: string): Promise<void> {
  writeStore(
    KEYS.categories,
    readStore<Category>(KEYS.categories).filter((c) => c.id !== id)
  );
}

export async function getHabits(): Promise<Habit[]> {
  return readStore<Habit>(KEYS.habits).sort(
    (a, b) => a.order_index - b.order_index
  );
}

export async function insertHabit(habit: Omit<Habit, "id">): Promise<void> {
  const habits = readStore<Habit>(KEYS.habits);
  habits.push({ id: uuidv4(), ...habit });
  writeStore(KEYS.habits, habits);
}

export async function updateHabit(
  id: string,
  updates: Partial<Omit<Habit, "id">>
): Promise<void> {
  const habits = readStore<Habit>(KEYS.habits);
  const idx = habits.findIndex((h) => h.id === id);
  if (idx >= 0) {
    habits[idx] = { ...habits[idx], ...updates };
    writeStore(KEYS.habits, habits);
  }
}

export async function deleteHabit(id: string): Promise<void> {
  const habits = readStore<Habit>(KEYS.habits);
  const toDelete = new Set<string>();
  const collect = (parentId: string) => {
    toDelete.add(parentId);
    habits.filter((h) => h.parent_id === parentId).forEach((h) => collect(h.id));
  };
  collect(id);
  writeStore(KEYS.habits, habits.filter((h) => !toDelete.has(h.id)));
  const completions = readStore<Completion>(KEYS.completions);
  writeStore(
    KEYS.completions,
    completions.filter((c) => !toDelete.has(c.habit_id))
  );
}

export async function getCompletions(): Promise<Completion[]> {
  return readStore<Completion>(KEYS.completions);
}

export async function toggleCompletion(
  habitId: string,
  date: string,
  currentState: boolean
): Promise<boolean> {
  const completions = readStore<Completion>(KEYS.completions);
  const idx = completions.findIndex(
    (c) => c.habit_id === habitId && c.date === date
  );
  const newState = !currentState;
  if (idx >= 0) {
    if (newState) {
      completions[idx].state = true;
    } else {
      completions.splice(idx, 1);
    }
  } else if (newState) {
    completions.push({ habit_id: habitId, date, state: true });
  }
  writeStore(KEYS.completions, completions);
  return newState;
}
