import { useState, useCallback, useEffect, useMemo } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Upload, FileText, Search, X, CheckCircle, AlertCircle, Clock } from 'lucide-react';

interface CustomKwResearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  briefId: number;
  onComplete: () => void;
}

interface ParsedKeyword {
  keyword: string;
  searchVolume?: number;
  relevancy?: string;
  notes?: string;
  [key: string]: any;
}

export function CustomKwResearchModal({ isOpen, onClose, briefId, onComplete }: CustomKwResearchModalProps) {
  const { toast } = useToast();
  const [csvData, setCsvData] = useState<ParsedKeyword[]>([]);
  const [csvFileName, setCsvFileName] = useState<string>('');
  const [instructions, setInstructions] = useState('');
  const [applyTargets, setApplyTargets] = useState<string[]>([]);
  const [parseError, setParseError] = useState<string>('');
  
  const [isPolling, setIsPolling] = useState(false);

  const { data: existingRequests } = useQuery({
    queryKey: ['/api/design-briefs', briefId, 'custom-kw-research'],
    queryFn: async () => {
      const res = await fetch(`/api/design-briefs/${briefId}/custom-kw-research`, { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to fetch');
      return res.json();
    },
    enabled: isOpen,
    refetchInterval: isPolling ? 2000 : false,
  });

  const submitMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', `/api/design-briefs/${briefId}/custom-kw-research`, {
        csvData,
        instructions,
        applyTargets,
      });
      return res.json();
    },
    onSuccess: (data) => {
      toast({
        title: 'Processing Started',
        description: `${data.versionLabel} is being processed. Your directions will be updated shortly.`,
      });
      setIsPolling(true);
      queryClient.invalidateQueries({ queryKey: ['/api/design-briefs', briefId, 'custom-kw-research'] });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to submit keyword research',
        variant: 'destructive',
      });
    },
  });

  const requestsList = useMemo(() => existingRequests ? (Array.isArray(existingRequests) ? existingRequests : existingRequests.requests || []) : [], [existingRequests]);
  const processingRequest = requestsList.find((r: any) => r.status === 'processing' || r.status === 'pending');
  const hasProcessing = !!processingRequest;
  const activeStage = processingRequest?.processingStage || 'scoring_keywords';

  const [wasProcessing, setWasProcessing] = useState(false);

  useEffect(() => {
    if (hasProcessing) {
      setIsPolling(true);
      setWasProcessing(true);
    } else if (wasProcessing && !hasProcessing) {
      setIsPolling(false);
      setWasProcessing(false);
      const latestRequest = requestsList[0];
      if (latestRequest?.status === 'completed') {
        toast({ title: 'Success', description: 'Keyword research has been applied to your directions.' });
        queryClient.invalidateQueries({ queryKey: ['/api/design-briefs', briefId] });
        queryClient.invalidateQueries({ queryKey: ['/api/design-briefs'] });
        setTimeout(() => onComplete(), 300);
      } else if (latestRequest?.status === 'failed') {
        toast({ title: 'Processing Failed', description: latestRequest.errorMessage || 'Something went wrong', variant: 'destructive' });
      }
    }
  }, [hasProcessing, wasProcessing, requestsList, briefId, onComplete]);

  const parseCSVLine = useCallback((line: string): string[] => {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (inQuotes) {
        if (char === '"' && line[i + 1] === '"') {
          current += '"';
          i++;
        } else if (char === '"') {
          inQuotes = false;
        } else {
          current += char;
        }
      } else {
        if (char === '"') {
          inQuotes = true;
        } else if (char === ',') {
          result.push(current.trim());
          current = '';
        } else {
          current += char;
        }
      }
    }
    result.push(current.trim());
    return result;
  }, []);

  const parseCSV = useCallback((text: string) => {
    const lines = text.trim().split(/\r?\n/);
    if (lines.length < 2) {
      setParseError('CSV must have at least a header row and one data row');
      return [];
    }
    
    const headers = parseCSVLine(lines[0]).map(h => h.toLowerCase().replace(/['"]/g, ''));
    
    const kwIndex = headers.findIndex(h => 
      h.includes('keyword') || h.includes('search term') || h.includes('query') || h === 'term' || h === 'phrase'
    );
    if (kwIndex === -1) {
      setParseError('Could not find a keyword column. Make sure your CSV has a column named "keyword", "search term", or similar.');
      return [];
    }
    
    const volIndex = headers.findIndex(h => h.includes('volume') || h.includes('vol') || h.includes('searches'));
    const relIndex = headers.findIndex(h => h.includes('relevancy') || h.includes('relevance') || h.includes('score'));
    const noteIndex = headers.findIndex(h => h.includes('note') || h.includes('comment'));
    
    const parsed: ParsedKeyword[] = [];
    for (let i = 1; i < lines.length; i++) {
      if (!lines[i].trim()) continue;
      const values = parseCSVLine(lines[i]);
      if (!values[kwIndex]) continue;
      
      const kw: ParsedKeyword = { keyword: values[kwIndex] };
      if (volIndex >= 0 && values[volIndex]) kw.searchVolume = parseInt(values[volIndex]) || undefined;
      if (relIndex >= 0 && values[relIndex]) kw.relevancy = values[relIndex];
      if (noteIndex >= 0 && values[noteIndex]) kw.notes = values[noteIndex];
      for (let j = 0; j < headers.length; j++) {
        if (j === kwIndex || j === volIndex || j === relIndex || j === noteIndex) continue;
        if (values[j] && values[j].trim()) {
          kw[headers[j]] = values[j].trim();
        }
      }
      parsed.push(kw);
    }
    
    setParseError('');
    return parsed;
  }, [parseCSVLine]);

  const handleFileUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    if (!file.name.endsWith('.csv')) {
      setParseError('Please upload a CSV file');
      return;
    }
    
    setCsvFileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const parsed = parseCSV(text);
      setCsvData(parsed);
    };
    reader.readAsText(file);
  }, [parseCSV]);

  const toggleTarget = (target: string) => {
    setApplyTargets(prev => 
      prev.includes(target) ? prev.filter(t => t !== target) : [...prev, target]
    );
  };

  const canSubmit = csvData.length > 0 && applyTargets.length > 0 && !submitMutation.isPending && !hasProcessing;

  const PROCESSING_STAGES = [
    { key: 'scoring_keywords', label: 'Scoring keywords', icon: '🔍' },
    { key: 'enhancing_directions', label: 'Enhancing directions', icon: '✨' },
    { key: 'applying_updates', label: 'Applying updates', icon: '💾' },
  ];

  const getStageIndex = (stage: string | null) => {
    if (!stage) return -1;
    return PROCESSING_STAGES.findIndex(s => s.key === stage);
  };

  const handleClose = () => {
    if (!submitMutation.isPending) {
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="w-[95vw] max-w-3xl max-h-[90vh] flex flex-col overflow-hidden bg-card border-keplo-accent/30 text-white p-0">
        <DialogHeader className="px-6 pt-6 pb-0 shrink-0">
          <DialogTitle className="text-xl font-bold text-white flex items-center gap-2">
            <Search className="w-5 h-5 text-[var(--keplo-accent)]" />
            Custom Keyword Research
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto overflow-x-hidden px-6 pb-6">
          <div className="space-y-6 py-4">
            {hasProcessing && (
              <div className="py-8 space-y-8">
                <div className="text-center space-y-2">
                  <div className="relative inline-flex">
                    <Loader2 className="w-12 h-12 text-[var(--keplo-accent)] animate-spin" />
                  </div>
                  <h3 className="text-lg font-bold text-white">Processing Keyword Research</h3>
                  <p className="text-on-surface-variant text-sm">{processingRequest?.versionLabel || 'Custom KW Research'}</p>
                </div>

                <div className="max-w-sm mx-auto space-y-3">
                  {PROCESSING_STAGES.map((stage, idx) => {
                    const activeIdx = getStageIndex(activeStage);
                    const isActive = stage.key === activeStage;
                    const isComplete = activeIdx > idx;
                    const isPending = activeIdx < idx;

                    return (
                      <div
                        key={stage.key}
                        className={`flex items-center gap-3 px-4 py-3 rounded-lg border transition-all duration-300 ${
                          isActive
                            ? 'border-[var(--keplo-accent)]/50 bg-[var(--keplo-accent)]/10'
                            : isComplete
                            ? 'border-green-400/30 bg-green-400/5'
                            : 'border-white/10 bg-surface-low/5 opacity-50'
                        }`}
                      >
                        <div className="shrink-0 w-7 h-7 flex items-center justify-center">
                          {isComplete ? (
                            <CheckCircle className="w-5 h-5 text-green-400" />
                          ) : isActive ? (
                            <Loader2 className="w-5 h-5 text-[var(--keplo-accent)] animate-spin" />
                          ) : (
                            <span className="text-base">{stage.icon}</span>
                          )}
                        </div>
                        <span className={`text-sm font-medium ${
                          isActive ? 'text-[var(--keplo-accent)]' : isComplete ? 'text-green-400' : 'text-muted-foreground'
                        }`}>
                          {stage.label}{isActive ? '...' : ''}
                        </span>
                        {isActive && (
                          <span className="ml-auto flex gap-0.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-[var(--keplo-accent)] animate-bounce" style={{ animationDelay: '0ms' }} />
                            <span className="w-1.5 h-1.5 rounded-full bg-[var(--keplo-accent)] animate-bounce" style={{ animationDelay: '150ms' }} />
                            <span className="w-1.5 h-1.5 rounded-full bg-[var(--keplo-accent)] animate-bounce" style={{ animationDelay: '300ms' }} />
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                <p className="text-center text-muted-foreground text-xs">This may take a minute. You can close this modal — processing will continue in the background.</p>

                <div className="flex justify-center pt-2">
                  <Button
                    onClick={handleClose}
                    variant="outline"
                    className="border-surface-bright text-on-surface hover:text-white hover:border-surface-bright"
                  >
                    Close
                  </Button>
                </div>
              </div>
            )}

            {!hasProcessing && (<>
            <div className="space-y-3">
              <Label className="text-white font-semibold text-base">1. Upload Keyword Research (CSV)</Label>
              <p className="text-on-surface-variant text-sm leading-relaxed">Upload a CSV file with your keyword research. The file must have a "keyword" column — all other columns will be included automatically.</p>
              
              <div className="border-2 border-dashed border-keplo-accent/30 rounded-xl p-6 text-center hover:border-keplo-accent/50 transition-colors">
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleFileUpload}
                  className="hidden"
                  id="csv-upload"
                />
                <label htmlFor="csv-upload" className="cursor-pointer">
                  {csvData.length > 0 ? (
                    <div className="space-y-2">
                      <FileText className="w-10 h-10 text-[var(--keplo-accent)] mx-auto" />
                      <p className="text-[var(--keplo-accent)] font-semibold break-all">{csvFileName}</p>
                      <p className="text-on-surface-variant text-sm">{csvData.length} keywords loaded</p>
                      <p className="text-muted-foreground text-xs">Click to replace</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <Upload className="w-10 h-10 text-muted-foreground mx-auto" />
                      <p className="text-on-surface font-medium">Click to upload CSV</p>
                      <p className="text-muted-foreground text-xs">Supports any CSV format — all columns included</p>
                    </div>
                  )}
                </label>
              </div>
              
              {parseError && (
                <p className="text-red-400 text-sm flex items-center gap-1">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {parseError}
                </p>
              )}
              
              {csvData.length > 0 && (() => {
                const skipKeys = new Set(['keyword']);
                const extraColumns: string[] = [];
                csvData.forEach(kw => {
                  Object.keys(kw).forEach(key => {
                    if (!skipKeys.has(key) && !extraColumns.includes(key) && kw[key] !== undefined && kw[key] !== null && kw[key] !== '') {
                      extraColumns.push(key);
                    }
                  });
                });
                const displayLabel = (key: string) => {
                  if (key === 'searchVolume') return 'Volume';
                  if (key === 'relevancy') return 'Relevancy';
                  if (key === 'notes') return 'Notes';
                  return key.split(/[\s_]+/).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
                };
                const formatValue = (val: any) => {
                  if (val === undefined || val === null || val === '') return '-';
                  if (typeof val === 'number') return val.toLocaleString();
                  return String(val);
                };
                return (
                  <div className="bg-black/30 rounded-lg border border-keplo-accent/10 max-h-48 overflow-y-auto overflow-x-auto">
                    <table className="w-max min-w-full text-sm">
                      <thead className="sticky top-0 bg-card z-10">
                        <tr className="border-b border-keplo-accent/10">
                          <th className="text-left px-3 py-2 text-on-surface-variant font-medium whitespace-nowrap sticky left-0 bg-card z-20">Keyword</th>
                          {extraColumns.map(col => (
                            <th key={col} className="text-right px-3 py-2 text-on-surface-variant font-medium whitespace-nowrap">{displayLabel(col)}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {csvData.slice(0, 20).map((kw, i) => (
                          <tr key={i} className="border-b border-white/5">
                            <td className="px-3 py-2 text-white whitespace-nowrap sticky left-0 bg-black/50 z-10">{kw.keyword}</td>
                            {extraColumns.map(col => (
                              <td key={col} className="px-3 py-2 text-right text-on-surface whitespace-nowrap">{formatValue(kw[col])}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {csvData.length > 20 && (
                      <p className="text-center text-muted-foreground text-xs py-2">
                        Showing first 20 of {csvData.length} keywords
                      </p>
                    )}
                  </div>
                );
              })()}
            </div>

            <div className="space-y-3">
              <Label className="text-white font-semibold text-base">2. AI Instructions (Optional)</Label>
              <p className="text-on-surface-variant text-sm leading-relaxed">Tell our AI what to focus on — specific keywords to prioritize, listing strategies, things to emphasize or avoid.</p>
              <Textarea
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="e.g., Focus on 'organic cotton' and 'sustainable' keywords. Emphasize eco-friendly materials in listing images..."
                className="min-h-[100px] bg-black/30 border-keplo-accent/20 text-white placeholder:text-muted-foreground focus:border-keplo-accent/50"
              />
            </div>

            <div className="space-y-3">
              <Label className="text-white font-semibold text-base">3. Apply To</Label>
              <p className="text-on-surface-variant text-sm">Choose which parts of your listing to update with the keyword insights.</p>
              
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'main_image', label: 'Hero', icon: '🎯' },
                  { id: 'listing_images', label: 'Listing', icon: '📸' },
                  { id: 'aplus', label: 'A+', icon: '✨' },
                ].map(target => (
                  <button
                    key={target.id}
                    onClick={() => toggleTarget(target.id)}
                    className={`p-3 rounded-xl border-2 text-center transition-all ${
                      applyTargets.includes(target.id)
                        ? 'border-[var(--keplo-accent)] bg-card shadow-lg shadow-keplo-accent/20'
                        : 'border-[var(--keplo-accent)] bg-[var(--keplo-accent)] hover:bg-[var(--keplo-accent)]/90'
                    }`}
                  >
                    <div className="flex items-center justify-center gap-1.5">
                      <span className="text-base">{target.icon}</span>
                      <span className={`font-semibold text-sm ${applyTargets.includes(target.id) ? 'text-white' : 'text-black'}`}>
                        {target.label}
                      </span>
                      {applyTargets.includes(target.id) && <CheckCircle className="w-3.5 h-3.5 text-[var(--keplo-accent)]" />}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {existingRequests && (Array.isArray(existingRequests) ? existingRequests : (existingRequests?.requests || [])).length > 0 && (
              <div className="space-y-2">
                <Label className="text-on-surface-variant font-medium text-sm">Previous Submissions</Label>
                <div className="space-y-1">
                  {(Array.isArray(existingRequests) ? existingRequests : (existingRequests?.requests || [])).map((req: any) => (
                    <div key={req.id} className="flex items-center justify-between bg-black/20 rounded-lg px-3 py-2 border border-white/5">
                      <div className="flex items-center gap-2 min-w-0">
                        {req.status === 'completed' && <CheckCircle className="w-4 h-4 text-green-400 shrink-0" />}
                        {req.status === 'processing' && <Loader2 className="w-4 h-4 text-keplo-accent animate-spin shrink-0" />}
                        {req.status === 'failed' && <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />}
                        {req.status === 'pending' && <Clock className="w-4 h-4 text-on-surface-variant shrink-0" />}
                        <span className="text-sm text-on-surface truncate">{req.versionLabel || `Request #${req.id}`}</span>
                      </div>
                      <Badge 
                        variant="outline" 
                        className={`text-xs shrink-0 ml-2 ${
                          req.status === 'completed' ? 'border-green-400/30 text-green-400' :
                          req.status === 'processing' ? 'border-keplo-accent/30 text-keplo-accent' :
                          req.status === 'failed' ? 'border-red-400/30 text-red-400' :
                          'border-surface-bright/30 text-on-surface-variant'
                        }`}
                      >
                        {req.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <Button
                onClick={handleClose}
                variant="outline"
                className="border-surface-bright text-on-surface hover:text-white hover:border-surface-bright"
                disabled={submitMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                onClick={() => submitMutation.mutate()}
                disabled={!canSubmit}
                variant="accent"
                className="font-bold px-6"
              >
                {submitMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4 mr-2" />
                    Apply Keyword Research
                  </>
                )}
              </Button>
            </div>
            </>)}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
