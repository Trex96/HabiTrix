import React, { useMemo } from "react";
import { format, subDays, eachDayOfInterval } from "date-fns";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from "recharts";
import { Habit } from "@/store/useHabitStore";

interface ConsistencyGraphProps {
  habits: Habit[];
  completions: Record<string, boolean>;
}

export const ConsistencyGraph: React.FC<ConsistencyGraphProps> = ({ habits, completions }) => {
  const data = useMemo(() => {
    const end = new Date();
    const start = subDays(end, 30);
    const range = eachDayOfInterval({ start, end });

    return range.map((date) => {
      const dateStr = format(date, "yyyy-MM-dd");
      const total = habits.length;
      const completed = habits.filter(h => completions[`${h.id}-${dateStr}`]).length;
      const score = total > 0 ? (completed / total) * 5 : 0;

      return {
        date: format(date, "MMM d"),
        score: parseFloat(score.toFixed(1)),
      };
    });
  }, [habits, completions]);

  return (
    <div className="h-[200px] w-full mt-8">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data}>
          <defs>
            <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis 
            dataKey="date" 
            hide 
          />
          <YAxis hide domain={[0, 5]} />
          <Tooltip 
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                return (
                  <div className="bg-zinc-900 border border-zinc-800 p-2 rounded-lg shadow-xl">
                    <p className="text-[10px] text-zinc-500 font-bold uppercase">{payload[0].payload.date}</p>
                    <p className="text-xs font-bold text-green-400">{payload[0].value} / 5</p>
                  </div>
                );
              }
              return null;
            }}
          />
          <Area
            type="monotone"
            dataKey="score"
            stroke="#22c55e"
            strokeWidth={2}
            fillOpacity={1}
            fill="url(#colorScore)"
            animationDuration={2000}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};
