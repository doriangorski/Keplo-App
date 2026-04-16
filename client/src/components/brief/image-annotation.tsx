import { useState, useCallback } from 'react';
import { Star, MessageSquare, Check, X, Pencil } from 'lucide-react';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';

interface ImageAnnotation {
  id: number;
  briefId: number;
  elementId: number;
  imageUrl: string;
  isStarred: boolean | null;
  comment: string | null;
  userId: string;
}

interface ImageAnnotationStarProps {
  elementId: number;
  imageUrl: string;
  annotations: ImageAnnotation[];
  onToggleStar: (imageUrl: string, isStarred: boolean) => void;
  readOnly?: boolean;
}

export function ImageAnnotationStar({ elementId, imageUrl, annotations, onToggleStar, readOnly = false }: ImageAnnotationStarProps) {
  const annotation = annotations.find(a => a.imageUrl === imageUrl);
  const isStarred = annotation?.isStarred ?? false;

  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        if (!readOnly) {
          onToggleStar(imageUrl, !isStarred);
        }
      }}
      className={`absolute top-2 left-2 z-20 w-8 h-8 flex items-center justify-center rounded-full transition-all duration-200 ${
        readOnly ? 'cursor-default' : 'cursor-pointer hover:scale-110'
      } ${
        isStarred
          ? 'bg-amber-500/90 text-white shadow-lg shadow-amber-500/30'
          : 'bg-black/50 text-white/70 hover:bg-black/70 hover:text-on-surface'
      }`}
      title={readOnly ? (isStarred ? 'Starred' : '') : (isStarred ? 'Remove star' : 'Star this image')}
    >
      <Star className={`w-4 h-4 ${isStarred ? 'fill-current' : ''}`} />
    </button>
  );
}

interface ImageAnnotationNoteProps {
  elementId: number;
  imageUrl: string;
  annotations: ImageAnnotation[];
  onSaveComment: (imageUrl: string, comment: string | null) => void;
  readOnly?: boolean;
}

export function ImageAnnotationNote({ elementId, imageUrl, annotations, onSaveComment, readOnly = false }: ImageAnnotationNoteProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState('');

  const annotation = annotations.find(a => a.imageUrl === imageUrl);
  const comment = annotation?.comment || '';

  const handleStartEdit = useCallback(() => {
    setEditText(comment);
    setIsEditing(true);
  }, [comment]);

  const handleSave = useCallback(() => {
    const trimmed = editText.trim();
    onSaveComment(imageUrl, trimmed || null);
    setIsEditing(false);
  }, [editText, imageUrl, onSaveComment]);

  const handleCancel = useCallback(() => {
    setIsEditing(false);
    setEditText('');
  }, []);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSave();
    }
    if (e.key === 'Escape') {
      handleCancel();
    }
  }, [handleSave, handleCancel]);

  if (readOnly) {
    if (!comment) return null;
    return (
      <div className="mt-2 px-2">
        <div className="flex items-start gap-1.5 text-xs">
          <MessageSquare className="w-3 h-3 mt-0.5 text-amber-400/70 flex-shrink-0" />
          <p className="text-foreground dark:text-gray-300 leading-relaxed break-words">{comment}</p>
        </div>
      </div>
    );
  }

  if (isEditing) {
    return (
      <div className="mt-2 px-2">
        <Textarea
          value={editText}
          onChange={(e) => setEditText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Add a note for your designer..."
          className="min-h-[48px] max-h-[80px] text-xs bg-gray-100 dark:bg-[#1A202C] border-gray-300 dark:border-[#4A5568] text-foreground dark:text-gray-200 placeholder:text-gray-400 dark:placeholder:text-gray-500 resize-none focus:border-amber-500/50 focus:ring-amber-500/20"
          autoFocus
          rows={2}
        />
        <div className="flex items-center gap-1.5 mt-1.5">
          <Button
            onClick={handleSave}
            size="sm"
            className="h-6 px-2 text-[10px] bg-amber-600 hover:bg-amber-500 text-white"
          >
            <Check className="w-3 h-3 mr-1" /> Save
          </Button>
          <Button
            onClick={handleCancel}
            size="sm"
            variant="ghost"
            className="h-6 px-2 text-[10px] text-gray-400 hover:text-on-surface"
          >
            <X className="w-3 h-3 mr-1" /> Cancel
          </Button>
        </div>
      </div>
    );
  }

  if (comment) {
    return (
      <div className="mt-2 px-2">
        <div className="flex items-start gap-1.5 group/note">
          <MessageSquare className="w-3 h-3 mt-0.5 text-amber-400/70 flex-shrink-0" />
          <p className="text-xs text-foreground dark:text-gray-300 leading-relaxed break-words flex-1">{comment}</p>
          <button
            onClick={(e) => { e.stopPropagation(); handleStartEdit(); }}
            className="opacity-0 group-hover/note:opacity-100 transition-opacity p-0.5 text-gray-400 dark:text-gray-500 hover:text-foreground dark:hover:text-gray-300"
            title="Edit note"
          >
            <Pencil className="w-3 h-3" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-2 px-2">
      <button
        onClick={(e) => { e.stopPropagation(); handleStartEdit(); }}
        className="text-[11px] text-gray-500 hover:text-amber-400/80 transition-colors flex items-center gap-1"
      >
        <MessageSquare className="w-3 h-3" />
        Add note…
      </button>
    </div>
  );
}

export function useImageAnnotations(elementId: number | undefined, enabled: boolean = true) {
  const queryClient = useQueryClient();

  const { data: annotations = [] } = useQuery<ImageAnnotation[]>({
    queryKey: ['/api/brief-elements', elementId, 'image-annotations'],
    queryFn: async () => {
      if (!elementId) return [];
      const res = await fetch(`/api/brief-elements/${elementId}/image-annotations`, { credentials: 'include' });
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!elementId && enabled,
    staleTime: 30000,
  });

  const mutation = useMutation({
    mutationFn: async (data: { imageUrl: string; isStarred?: boolean; comment?: string | null }) => {
      const res = await apiRequest('POST', `/api/brief-elements/${elementId}/image-annotations`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/brief-elements', elementId, 'image-annotations'] });
    },
  });

  const toggleStar = useCallback((imageUrl: string, isStarred: boolean) => {
    const existing = annotations.find(a => a.imageUrl === imageUrl);
    mutation.mutate({ imageUrl, isStarred, comment: existing?.comment });
  }, [annotations, mutation]);

  const saveComment = useCallback((imageUrl: string, comment: string | null) => {
    const existing = annotations.find(a => a.imageUrl === imageUrl);
    mutation.mutate({ imageUrl, comment, isStarred: existing?.isStarred ?? false });
  }, [annotations, mutation]);

  return { annotations, toggleStar, saveComment };
}

export function getStarredBorderClass(annotations: ImageAnnotation[], imageUrl: string): string {
  const annotation = annotations.find(a => a.imageUrl === imageUrl);
  if (annotation?.isStarred) {
    return 'border-2 border-amber-400 shadow-amber-400/20 shadow-lg';
  }
  return '';
}
