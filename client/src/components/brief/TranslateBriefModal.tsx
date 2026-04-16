import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Languages, Loader2, CheckCircle } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';

interface TranslateBriefModalProps {
  isOpen: boolean;
  onClose: () => void;
  briefId: number;
  onTranslated: () => void;
  currentMarketplace?: string;
}

const MARKETPLACE_OPTIONS = [
  { value: 'us', label: 'US', language: 'English' },
  { value: 'uk', label: 'UK', language: 'English (British)' },
  { value: 'de', label: 'DE', language: 'German' },
  { value: 'fr', label: 'FR', language: 'French' },
  { value: 'it', label: 'IT', language: 'Italian' },
  { value: 'es', label: 'ES', language: 'Spanish' },
  { value: 'ca', label: 'CA', language: 'English (Canadian)' },
  { value: 'mx', label: 'MX', language: 'Spanish (Mexican)' },
  { value: 'jp', label: 'JP', language: 'Japanese' },
  { value: 'au', label: 'AU', language: 'English (Australian)' },
  { value: 'nl', label: 'NL', language: 'Dutch' },
  { value: 'se', label: 'SE', language: 'Swedish' },
  { value: 'pl', label: 'PL', language: 'Polish' },
  { value: 'br', label: 'BR', language: 'Portuguese (Brazilian)' },
];

export function TranslateBriefModal({ isOpen, onClose, briefId, onTranslated, currentMarketplace }: TranslateBriefModalProps) {
  const [selectedMarketplace, setSelectedMarketplace] = useState<string>('');
  const [isTranslating, setIsTranslating] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const { toast } = useToast();

  const handleTranslate = async () => {
    if (!selectedMarketplace) {
      toast({
        title: 'Select a marketplace',
        description: 'Please choose a target language/marketplace to translate to.',
        variant: 'destructive',
      });
      return;
    }

    setIsTranslating(true);
    try {
      console.log('🔍 TRANSLATE DEBUG - Frontend: sending request', { briefId, marketplace: selectedMarketplace, timestamp: new Date().toISOString() });
      const response = await apiRequest('POST', `/api/design-briefs/${briefId}/translate`, {
        marketplace: selectedMarketplace,
      }, { timeout: 120000 });

      const data = await response.json();

      if (data.success) {
        setIsComplete(true);
        toast({
          title: 'Translation Complete',
          description: `${data.translatedCount} element(s) translated to ${data.language}.`,
        });
        onTranslated();
        setTimeout(() => {
          setIsComplete(false);
          setSelectedMarketplace('');
          onClose();
        }, 1500);
      } else {
        throw new Error(data.message || 'Translation failed');
      }
    } catch (error: any) {
      toast({
        title: 'Translation Failed',
        description: error.message || 'Failed to translate brief content. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsTranslating(false);
    }
  };

  const handleOpenChange = (open: boolean) => {
    if (!open && !isTranslating) {
      setIsComplete(false);
      setSelectedMarketplace('');
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="w-[95vw] sm:max-w-md bg-card border border-keplo-accent/30 text-white max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-white text-lg">
            <Languages className="w-5 h-5 text-emerald-400" />
            Translate Brief Content
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <p className="text-sm text-on-surface-variant">
            Translate all creative directions, text overlays, titles, and descriptions to a different Amazon marketplace language.
          </p>

          <div className="space-y-2">
            <label className="text-sm font-medium text-on-surface">Target Marketplace</label>
            <Select value={selectedMarketplace} onValueChange={setSelectedMarketplace} disabled={isTranslating}>
              <SelectTrigger className="bg-surface-base text-white">
                <SelectValue placeholder="Select marketplace language..." />
              </SelectTrigger>
              <SelectContent className="bg-surface-base z-[9999]">
                {MARKETPLACE_OPTIONS.map((option) => (
                  <SelectItem
                    key={option.value}
                    value={option.value}
                    className="text-white hover:bg-surface-low focus:bg-surface-low"
                  >
                    <span className="font-medium">{option.label}</span>
                    <span className="text-on-surface-variant ml-2">— {option.language}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {currentMarketplace && (
            <p className="text-xs text-muted-foreground">
              Current marketplace: <span className="text-keplo-accent font-medium">{currentMarketplace.toUpperCase()}</span>
            </p>
          )}

          <Button
            onClick={handleTranslate}
            disabled={isTranslating || !selectedMarketplace || isComplete}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white border border-emerald-400/50 font-bold"
          >
            {isComplete ? (
              <>
                <CheckCircle className="w-4 h-4 mr-2" />
                Translation Complete
              </>
            ) : isTranslating ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Translating...
              </>
            ) : (
              <>
                <Languages className="w-4 h-4 mr-2" />
                Translate
              </>
            )}
          </Button>

          <p className="text-xs text-amber-400/80 leading-relaxed">
            ⚠️ This will translate all creative directions and text overlays. Original content is saved in version history.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}