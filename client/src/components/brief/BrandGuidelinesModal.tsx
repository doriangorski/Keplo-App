import { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { Loader2, X, Check, Upload, ImageIcon, ChevronsUpDown, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BrandGuidelinesModalProps {
  isOpen: boolean;
  onClose: () => void;
  briefId: number;
  onSave: () => void;
}

interface BrandGuidelinesData {
  fonts: string[];
  brandingStyle: string | null;
  colors: {
    primary: string;
    secondary: string;
    accent: string;
  };
  logoUrl: string | null;
  notes: string | null;
}

const FONT_CATEGORIES: Record<string, string[]> = {
  'Sans Serif': ['Inter', 'Roboto', 'Open Sans', 'Lato', 'Poppins', 'Montserrat', 'Nunito', 'Raleway', 'Work Sans', 'DM Sans', 'Manrope', 'Mulish', 'Rubik', 'Source Sans 3', 'Outfit', 'Plus Jakarta Sans', 'Figtree', 'Lexend', 'Urbanist', 'Albert Sans', 'Red Hat Display', 'Commissioner', 'Instrument Sans', 'Geist'],
  'Serif': ['Playfair Display', 'Merriweather', 'Lora', 'PT Serif', 'Noto Serif', 'EB Garamond', 'Libre Baskerville', 'Cormorant Garamond', 'Crimson Text', 'Bitter', 'Spectral', 'DM Serif Display', 'Fraunces', 'Young Serif', 'Instrument Serif'],
  'Display': ['Oswald', 'Anton', 'Bebas Neue', 'Archivo Black', 'Righteous', 'Fredoka One', 'Abril Fatface', 'Alfaslab One', 'Bungee', 'Lobster', 'Pacifico', 'Permanent Marker', 'Satisfy', 'Caveat', 'Dancing Script'],
  'Monospace': ['JetBrains Mono', 'Fira Code', 'Source Code Pro', 'IBM Plex Mono', 'Roboto Mono', 'Space Mono', 'Ubuntu Mono'],
  'Premium / Brand': ['Futura', 'Helvetica Neue', 'Avenir', 'Proxima Nova', 'Brandon Grotesque', 'Gotham', 'Circular', 'Gilroy', 'Campton', 'Centra No.2']
};

const POPULAR_FONTS = Object.values(FONT_CATEGORIES).flat();

const GOOGLE_FONT_CATEGORIES = ['Sans Serif', 'Serif', 'Display', 'Monospace'] as const;

const BRANDING_STYLES = [
  { value: 'Modern', description: 'Clean lines and contemporary feel' },
  { value: 'Classic', description: 'Timeless and traditional' },
  { value: 'Bold', description: 'Strong and impactful' },
  { value: 'Minimalist', description: 'Simple and uncluttered' },
  { value: 'Playful', description: 'Fun and energetic' },
  { value: 'Elegant', description: 'Sophisticated and refined' },
  { value: 'Professional', description: 'Business-like and trustworthy' },
  { value: 'Rustic', description: 'Natural and handcrafted' }
];

const DEFAULT_COLORS = {
  primary: '#1e293b',
  secondary: '#475569',
  accent: '#eab308'
};

export function BrandGuidelinesModal({ isOpen, onClose, briefId, onSave }: BrandGuidelinesModalProps) {
  const { toast } = useToast();
  const [fontPopoverOpen, setFontPopoverOpen] = useState(false);
  const [selectedFonts, setSelectedFonts] = useState<string[]>([]);
  const [selectedStyles, setSelectedStyles] = useState<string[]>([]);
  const [colors, setColors] = useState(DEFAULT_COLORS);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const googleFonts = GOOGLE_FONT_CATEGORIES.flatMap(cat => FONT_CATEGORIES[cat]);
    const families = googleFonts.map(f => `family=${f.replace(/ /g, '+')}`).join('&');
    const linkId = 'brand-guidelines-google-fonts';

    if (!document.getElementById(linkId)) {
      const link = document.createElement('link');
      link.id = linkId;
      link.rel = 'stylesheet';
      link.href = `https://fonts.googleapis.com/css2?${families}&display=swap`;
      document.head.appendChild(link);
    }

    return () => {
      const existing = document.getElementById(linkId);
      if (existing) {
        existing.remove();
      }
    };
  }, [isOpen]);

  const { data: existingGuidelines, isLoading: isLoadingGuidelines, isError } = useQuery<BrandGuidelinesData>({
    queryKey: [`/api/briefs/${briefId}/brand-guidelines`],
    enabled: isOpen && briefId > 0,
    retry: false,
  });

  useEffect(() => {
    if (existingGuidelines) {
      setSelectedFonts(existingGuidelines.fonts || []);
      setSelectedStyles(existingGuidelines.brandingStyle ? existingGuidelines.brandingStyle.split(', ') : []);
      setColors({
        primary: existingGuidelines.colors?.primary || DEFAULT_COLORS.primary,
        secondary: existingGuidelines.colors?.secondary || DEFAULT_COLORS.secondary,
        accent: existingGuidelines.colors?.accent || DEFAULT_COLORS.accent
      });
      setLogoUrl(existingGuidelines.logoUrl || null);
      setLogoPreview(existingGuidelines.logoUrl || null);
      setNotes(existingGuidelines.notes || '');
    }
  }, [existingGuidelines]);

  const guidelinesExist = Boolean(existingGuidelines && !isError);

  const saveMutation = useMutation({
    mutationFn: async (data: BrandGuidelinesData) => {
      const method = guidelinesExist ? 'PATCH' : 'POST';
      const response = await apiRequest(method, `/api/briefs/${briefId}/brand-guidelines`, data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: 'Brand Guidelines Saved',
        description: 'Your brand guidelines have been saved successfully.',
      });
      queryClient.invalidateQueries({ queryKey: [`/api/briefs/${briefId}/brand-guidelines`] });
      onSave();
      onClose();
    },
    onError: (error: any) => {
      toast({
        title: 'Save Failed',
        description: error.message || 'Failed to save brand guidelines. Please try again.',
        variant: 'destructive',
      });
    }
  });

  const handleFontSelect = (font: string) => {
    setSelectedFonts(prev => 
      prev.includes(font) 
        ? prev.filter(f => f !== font)
        : [...prev, font]
    );
  };

  const handleRemoveFont = (font: string) => {
    setSelectedFonts(prev => prev.filter(f => f !== font));
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast({
        title: 'Invalid File',
        description: 'Please upload an image file.',
        variant: 'destructive',
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      setLogoPreview(event.target?.result as string);
    };
    reader.readAsDataURL(file);

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('image', file);

      const response = await fetch(`/api/briefs/${briefId}/custom-images`, {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });

      if (response.ok) {
        const data = await response.json();
        const uploadedUrl = data.imageUrl || data.url;
        setLogoUrl(uploadedUrl);
        toast({
          title: 'Logo Uploaded',
          description: 'Your logo has been uploaded successfully.',
        });
      } else {
        const errorData = await response.json().catch(() => ({}));
        toast({
          title: 'Upload Failed',
          description: errorData.message || 'Failed to upload logo. Please try again.',
          variant: 'destructive',
        });
      }
    } catch (err) {
      console.error('Logo upload error:', err);
      toast({
        title: 'Upload Error',
        description: 'An error occurred while uploading. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleSave = () => {
    const data: BrandGuidelinesData = {
      fonts: selectedFonts,
      brandingStyle: selectedStyles.length > 0 ? selectedStyles.join(', ') : null,
      colors,
      logoUrl,
      notes: notes.trim() || null,
    };
    saveMutation.mutate(data);
  };

  const handleClose = () => {
    onClose();
  };

  const [usedImageAnalysis, setUsedImageAnalysis] = useState(false);

  const handleAISuggest = async () => {
    setIsLoadingSuggestions(true);
    setShowSuggestions(true);
    setSuggestions([]);
    setUsedImageAnalysis(false);
    try {
      const response = await apiRequest('POST', '/api/brand-guidelines/suggest', { briefId });
      const data = await response.json();
      if (data.suggestions && data.suggestions.length > 0) {
        setSuggestions(data.suggestions);
        setUsedImageAnalysis(!!data.usedImageAnalysis);
      } else {
        toast({
          title: 'No Suggestions',
          description: 'Could not generate suggestions for this product. Try again later.',
          variant: 'destructive',
        });
        setShowSuggestions(false);
      }
    } catch (error: any) {
      console.error('AI suggest error:', error);
      toast({
        title: 'Suggestion Failed',
        description: error.message || 'Failed to generate brand suggestions. Please try again.',
        variant: 'destructive',
      });
      setShowSuggestions(false);
    } finally {
      setIsLoadingSuggestions(false);
    }
  };

  const handlePickSuggestion = (suggestion: any) => {
    setSelectedFonts(suggestion.fonts || []);
    setSelectedStyles(suggestion.styles || []);
    setColors({
      primary: suggestion.colors?.primary || DEFAULT_COLORS.primary,
      secondary: suggestion.colors?.secondary || DEFAULT_COLORS.secondary,
      accent: suggestion.colors?.accent || DEFAULT_COLORS.accent,
    });
    let combinedNotes = suggestion.notes || '';
    if (suggestion.photographyDirection) {
      const pd = suggestion.photographyDirection;
      const photoNotes = [
        pd.lighting && `Lighting: ${pd.lighting}`,
        pd.composition && `Composition: ${pd.composition}`,
        pd.styling && `Styling: ${pd.styling}`,
        pd.mood && `Mood: ${pd.mood}`,
        pd.alwaysInclude && `Always include: ${pd.alwaysInclude}`,
        pd.avoid && `Avoid: ${pd.avoid}`,
      ].filter(Boolean).join('\n');
      if (photoNotes) {
        combinedNotes = combinedNotes ? `${combinedNotes}\n\nPhotography Direction:\n${photoNotes}` : `Photography Direction:\n${photoNotes}`;
      }
    }
    setNotes(combinedNotes);
    setShowSuggestions(false);
    setSuggestions([]);
    toast({
      title: 'Guidelines Applied',
      description: `"${suggestion.name}" brand direction applied. Review and save when ready.`,
    });
  };
  
  useEffect(() => {
    if (!isOpen) {
      setSelectedFonts([]);
      setSelectedStyles([]);
      setColors(DEFAULT_COLORS);
      setLogoUrl(null);
      setLogoPreview(null);
      setNotes('');
      setFontPopoverOpen(false);
      setSuggestions([]);
      setShowSuggestions(false);
      setIsLoadingSuggestions(false);
      setUsedImageAnalysis(false);
    }
  }, [isOpen]);

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="w-[95vw] max-w-3xl bg-card border-border text-white max-h-[90vh] overflow-y-auto z-50">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold">Brand Guidelines</DialogTitle>
        </DialogHeader>

        {isLoadingGuidelines ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 text-keplo-accent animate-spin" />
          </div>
        ) : (
          <div className="overflow-y-auto max-h-[calc(90vh-140px)] pr-1">
            <div className="space-y-6">
              {/* AI Suggest Button */}
              <div className="flex items-center gap-3">
                <Button
                  type="button"
                  onClick={handleAISuggest}
                  disabled={isLoadingSuggestions}
                  className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white font-medium px-4 py-2"
                >
                  {isLoadingSuggestions ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Analysing Product...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 mr-2" />
                      AI Brand Suggestions
                    </>
                  )}
                </Button>
                <span className="text-xs text-on-surface-variant">Get AI-powered brand direction based on your product</span>
              </div>

              {/* Suggestion Cards */}
              {showSuggestions && (
                <div className="space-y-3">
                  {isLoadingSuggestions ? (
                    <div className="flex items-center justify-center py-8">
                      <div className="text-center space-y-3">
                        <Loader2 className="w-8 h-8 text-purple-400 animate-spin mx-auto" />
                        <p className="text-sm text-on-surface-variant">Analysing your product images and extracting brand DNA...</p>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-2">
                        <Label className="text-on-surface text-sm">Pick a brand direction</Label>
                        {usedImageAnalysis && (
                          <Badge className="bg-emerald-900/50 text-emerald-400 border-emerald-700 text-[10px] px-1.5 py-0">
                            <ImageIcon className="w-3 h-3 mr-1 inline" />
                            Image analysed
                          </Badge>
                        )}
                      </div>
                      <div className="grid grid-cols-1 gap-3">
                        {suggestions.map((s, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => handlePickSuggestion(s)}
                            className="text-left p-4 rounded-lg border-2 bg-surface-high/50 hover:border-purple-500 hover:bg-surface-low transition-all group"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="font-semibold text-white group-hover:text-purple-300 transition-colors">{s.name}</span>
                                  <div className="flex gap-1">
                                    {s.styles?.map((style: string) => (
                                      <Badge key={style} variant="secondary" className="bg-surface-bright text-on-surface text-[10px] px-1.5 py-0">
                                        {style}
                                      </Badge>
                                    ))}
                                  </div>
                                </div>
                                <p className="text-xs text-on-surface-variant mb-2">{s.description}</p>
                                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                                  <span>Fonts: {s.fonts?.join(', ')}</span>
                                </div>
                                {s.photographyDirection?.mood && (
                                  <div className="mt-2 pt-2 border-t/50">
                                    <span className="text-[10px] text-purple-400 font-medium uppercase tracking-wider">Photography</span>
                                    <p className="text-[11px] text-on-surface-variant mt-0.5">
                                      {s.photographyDirection.mood}
                                      {s.photographyDirection.lighting && ` · ${s.photographyDirection.lighting.substring(0, 80)}${s.photographyDirection.lighting.length > 80 ? '...' : ''}`}
                                    </p>
                                  </div>
                                )}
                              </div>
                              <div className="flex flex-col items-end gap-1.5 shrink-0">
                                <div className="flex gap-1">
                                  <div className="w-6 h-6 rounded-full" style={{ backgroundColor: s.colors?.primary }} title={`Primary: ${s.colors?.primary}`} />
                                  <div className="w-6 h-6 rounded-full" style={{ backgroundColor: s.colors?.secondary }} title={`Secondary: ${s.colors?.secondary}`} />
                                  <div className="w-6 h-6 rounded-full" style={{ backgroundColor: s.colors?.accent }} title={`Accent: ${s.colors?.accent}`} />
                                </div>
                                <span className="text-[10px] text-purple-400 opacity-0 group-hover:opacity-100 transition-opacity">Click to apply</span>
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}

              <div className="space-y-2">
                <Label className="text-on-surface">Fonts</Label>
                <Popover open={fontPopoverOpen} onOpenChange={setFontPopoverOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={fontPopoverOpen}
                      className="w-full justify-between bg-surface-low text-white hover:bg-surface-bright"
                    >
                      {selectedFonts.length > 0 
                        ? `${selectedFonts.length} font(s) selected`
                        : 'Select fonts...'}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[400px] p-0 bg-surface-low z-[100]" align="start" sideOffset={5}>
                    <Command className="bg-surface-low">
                      <CommandInput placeholder="Search fonts..." className="text-white" />
                      <CommandList className="max-h-[300px] overflow-y-auto overscroll-contain" onWheel={(e) => e.stopPropagation()}>
                        <CommandEmpty className="text-on-surface-variant">No font found.</CommandEmpty>
                        {Object.entries(FONT_CATEGORIES).map(([category, fonts]) => (
                          <CommandGroup key={category} heading={category}>
                            {fonts.map((font) => (
                              <CommandItem
                                key={font}
                                value={font}
                                onSelect={() => handleFontSelect(font)}
                                className="text-white hover:bg-surface-bright cursor-pointer"
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    selectedFonts.includes(font) ? "opacity-100 text-keplo-accent" : "opacity-0"
                                  )}
                                />
                                <span style={{ fontFamily: font }}>{font}</span>
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        ))}
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
                {selectedFonts.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {selectedFonts.map((font) => (
                      <Badge
                        key={font}
                        variant="secondary"
                        className="bg-keplo-accent/20 text-keplo-accent border border-keplo-accent/30 pr-1"
                      >
                        {font}
                        <button
                          onClick={() => handleRemoveFont(font)}
                          className="ml-1 hover:bg-keplo-accent/30 rounded-full p-0.5"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label className="text-on-surface">Branding Style</Label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {BRANDING_STYLES.map((style) => (
                    <button
                      key={style.value}
                      type="button"
                      onClick={() => setSelectedStyles(prev => 
                        prev.includes(style.value) 
                          ? prev.filter(s => s !== style.value) 
                          : [...prev, style.value]
                      )}
                      className={cn(
                        "px-3 py-2.5 rounded-md border-2 text-center transition-all",
                        selectedStyles.includes(style.value)
                          ? "border-keplo-accent bg-keplo-accent text-black font-semibold ring-2 ring-keplo-accent ring-offset-2 ring-offset-surface-base shadow-lg"
                          : "border-surface-bright bg-surface-low text-white hover:border-surface-bright hover:bg-surface-bright"
                      )}
                    >
                      <span className={cn(
                        "text-sm",
                        selectedStyles.includes(style.value) ? "text-black font-semibold" : "text-white"
                      )}>
                        {selectedStyles.includes(style.value) && <Check className="inline w-3 h-3 mr-1" />}
                        {style.value}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-on-surface">Brand Colors</Label>
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label className="text-xs text-on-surface-variant">Primary</Label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={colors.primary}
                        onChange={(e) => setColors(prev => ({ ...prev, primary: e.target.value }))}
                        className="w-10 h-10 rounded cursor-pointer border-0 bg-transparent"
                      />
                      <Input
                        value={colors.primary}
                        onChange={(e) => setColors(prev => ({ ...prev, primary: e.target.value }))}
                        className="flex-1 bg-surface-low text-white text-xs"
                        placeholder="#000000"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs text-on-surface-variant">Secondary</Label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={colors.secondary}
                        onChange={(e) => setColors(prev => ({ ...prev, secondary: e.target.value }))}
                        className="w-10 h-10 rounded cursor-pointer border-0 bg-transparent"
                      />
                      <Input
                        value={colors.secondary}
                        onChange={(e) => setColors(prev => ({ ...prev, secondary: e.target.value }))}
                        className="flex-1 bg-surface-low text-white text-xs"
                        placeholder="#000000"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs text-on-surface-variant">Accent</Label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={colors.accent}
                        onChange={(e) => setColors(prev => ({ ...prev, accent: e.target.value }))}
                        className="w-10 h-10 rounded cursor-pointer border-0 bg-transparent"
                      />
                      <Input
                        value={colors.accent}
                        onChange={(e) => setColors(prev => ({ ...prev, accent: e.target.value }))}
                        className="flex-1 bg-surface-low text-white text-xs"
                        placeholder="#000000"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-on-surface">Logo</Label>
                <div className="flex items-start gap-4">
                  <div className="flex-1">
                    <label className="flex items-center justify-center gap-2 px-4 py-6 border-2 border-dashed rounded-lg cursor-pointer hover:border-surface-bright transition-colors">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleLogoUpload}
                        className="hidden"
                        disabled={isUploading}
                      />
                      {isUploading ? (
                        <Loader2 className="w-6 h-6 text-keplo-accent animate-spin" />
                      ) : (
                        <Upload className="w-6 h-6 text-on-surface-variant" />
                      )}
                      <span className="text-on-surface-variant text-sm">
                        {isUploading ? 'Uploading...' : 'Click to upload logo'}
                      </span>
                    </label>
                  </div>
                  {logoPreview && (
                    <div className="relative w-24 h-24 bg-surface-low rounded-lg overflow-hidden">
                      <img
                        src={logoPreview}
                        alt="Logo preview"
                        className="w-full h-full object-contain"
                      />
                      <button
                        onClick={() => {
                          setLogoUrl(null);
                          setLogoPreview(null);
                        }}
                        className="absolute top-1 right-1 p-1 bg-surface-base/80 rounded-full hover:bg-surface-base"
                      >
                        <X className="w-3 h-3 text-white" />
                      </button>
                    </div>
                  )}
                  {!logoPreview && (
                    <div className="w-24 h-24 bg-surface-low rounded-lg flex items-center justify-center">
                      <ImageIcon className="w-8 h-8 text-muted-foreground" />
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-on-surface">Additional Notes</Label>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Any additional brand guidelines or notes..."
                  className="bg-surface-low text-white placeholder:text-muted-foreground min-h-[100px]"
                />
              </div>
            </div>
          </div>
        )}

        <DialogFooter className="flex gap-3 pt-4 border-t mt-4">
          <Button
            variant="outline"
            onClick={handleClose}
            className="border-surface-bright text-on-surface hover:bg-surface-bright hover:text-white hover:border-surface-bright font-medium"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={saveMutation.isPending || isLoadingGuidelines}
            variant="accent"
            className="font-semibold px-6"
          >
            {saveMutation.isPending ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              'Save Guidelines'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
