import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useHabitStore } from "@/store/useHabitStore";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { ChevronDown } from "lucide-react";

interface HabitDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const HabitDialog: React.FC<HabitDialogProps> = ({ open, onOpenChange }) => {
  const { addHabit, habits } = useHabitStore();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [parentId, setParentId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      await addHabit({
        name,
        description,
        parent_id: parentId,
        category_id: null,
        order_index: habits.length,
      });

      setName("");
      setDescription("");
      setParentId(null);
      onOpenChange(false);
    } catch (error) {
      console.error("Submission failed:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedParent = habits.find(h => h.id === parentId);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-zinc-950 border-zinc-800 text-white sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold tracking-tight">New Discipline</DialogTitle>
          <DialogDescription className="text-zinc-500">
            Create a new habit or nested routine to track.
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-6 py-4">
          <div className="space-y-2">
            <Label htmlFor="name" className="text-zinc-400">Habit Name</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Morning Meditation"
              className="bg-zinc-900 border-zinc-800 focus:ring-cyan-500/20 focus:border-cyan-500 transition-all"
              disabled={isSubmitting}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description" className="text-zinc-400">Description (Optional)</Label>
            <Input
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Keep it brief..."
              className="bg-zinc-900 border-zinc-800"
              disabled={isSubmitting}
            />
          </div>

          <div className="space-y-2">
            <Label className="text-zinc-400">Nest Under (Optional)</Label>
            <DropdownMenu>
              <DropdownMenuTrigger asChild disabled={isSubmitting}>
                <Button variant="outline" className="w-full justify-between bg-zinc-900 border-zinc-800 text-zinc-300">
                  {selectedParent ? selectedParent.name : "None (Top Level)"}
                  <ChevronDown className="w-4 h-4 ml-2 opacity-50" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="bg-zinc-900 border-zinc-800 text-zinc-300 w-[var(--radix-dropdown-menu-trigger-width)]">
                <DropdownMenuItem onClick={() => setParentId(null)}>None (Top Level)</DropdownMenuItem>
                {habits.filter(h => !h.parent_id).map(h => (
                  <DropdownMenuItem key={h.id} onClick={() => setParentId(h.id)}>
                    {h.name}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <DialogFooter className="pt-4">
            <Button 
              type="submit" 
              className="w-full bg-white text-black hover:bg-zinc-200 font-bold h-12 rounded-xl"
              disabled={isSubmitting || !name.trim()}
            >
              {isSubmitting ? "Creating..." : "Start Discipline"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
