import { useState, useRef, useEffect } from 'react';
import { StickyNote, Trash2, Check } from 'lucide-react';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { useMutation } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { queryClient } from '@/lib/queryClient';

interface DesignerNotePinProps {
  elementId: number;
  initialNotes: string | null;
  isSharedView: boolean;
}

export function DesignerNotePin({ elementId, initialNotes, isSharedView }: DesignerNotePinProps) {
  const [notes, setNotes] = useState(initialNotes || '');
  const [isSaved, setIsSaved] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSavedRef = useRef(initialNotes || '');

  useEffect(() => {
    setNotes(initialNotes || '');
    lastSavedRef.current = initialNotes || '';
  }, [initialNotes]);

  const mutation = useMutation({
    mutationFn: async (newNotes: string | null) => {
      const res = await apiRequest('PATCH', `/api/brief-elements/${elementId}/designer-notes`, { notes: newNotes });
      return res.json();
    },
    onSuccess: (_data, variables) => {
      lastSavedRef.current = variables || '';
      setIsSaved(true);
      setTimeout(() => setIsSaved(false), 2000);
      queryClient.invalidateQueries({ queryKey: ['/api/briefs'] });
    },
  });

  const handleBlur = () => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const trimmed = notes.trim();
    if (trimmed !== lastSavedRef.current) {
      debounceRef.current = setTimeout(() => {
        mutation.mutate(trimmed || null);
      }, 500);
    }
  };

  const handleDelete = () => {
    setNotes('');
    if (debounceRef.current) clearTimeout(debounceRef.current);
    mutation.mutate(null);
  };

  const hasNote = !!(notes && notes.trim());

  if (isSharedView && !hasNote) return null;

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <button
          className="relative flex items-center justify-center w-7 h-7 rounded-md hover:bg-white/10 transition-colors"
          title={hasNote ? 'View designer note' : 'Add designer note'}
        >
          <StickyNote className={`w-4 h-4 ${hasNote ? 'text-amber-400' : 'text-gray-500'}`} />
          {hasNote && (
            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-amber-400 rounded-full" />
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" sideOffset={8} className="w-80">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-white">Designer Note</span>
            {isSaved && (
              <span className="flex items-center gap-1 text-xs text-emerald-400">
                <Check className="w-3 h-3" />
                Saved
              </span>
            )}
          </div>

          {isSharedView ? (
            <p className="text-sm text-on-surface-variant whitespace-pre-wrap">{notes}</p>
          ) : (
            <>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                onBlur={handleBlur}
                placeholder="Leave a note for the designer..."
                className="min-h-[80px] text-sm resize-none bg-black/30 border-surface-bright/30"
              />
              {hasNote && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleDelete}
                  className="text-red-400 hover:text-red-300 hover:bg-red-400/10 h-7 px-2 text-xs"
                >
                  <Trash2 className="w-3 h-3 mr-1" />
                  Delete note
                </Button>
              )}
            </>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
