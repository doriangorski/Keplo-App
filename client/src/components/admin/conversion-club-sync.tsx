import { useState, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { apiRequest } from "@/lib/queryClient";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { 
  Upload, 
  FileSpreadsheet, 
  Users, 
  UserPlus, 
  UserMinus, 
  RefreshCw,
  CheckCircle, 
  AlertCircle,
  Loader2,
  X,
  Shield
} from "lucide-react";

interface SyncResults {
  added: number;
  updated: number;
  removed: number;
  totalProcessed: number;
  errors: string[];
}

interface PreviewData {
  totalInCsv: number;
  toAdd: number;
  toUpdate: number;
  toRemove: number;
  protectedCount: number;
  addEmails: string[];
  removeEmails: string[];
  protectedEmails: string[];
}

export function ConversionClubSync() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [preview, setPreview] = useState<PreviewData | null>(null);
  const [syncResults, setSyncResults] = useState<SyncResults | null>(null);

  const previewMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      const response = await fetch('/api/admin/conversion-club/csv-preview', {
        method: 'POST',
        body: formData,
        credentials: 'include'
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to preview CSV');
      }
      return response.json();
    },
    onSuccess: (data) => {
      setPreview(data.preview);
    },
    onError: (error: Error) => {
      toast({
        title: "Preview Failed",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const syncMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      const response = await fetch('/api/admin/conversion-club/csv-sync', {
        method: 'POST',
        body: formData,
        credentials: 'include'
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to sync CSV');
      }
      return response.json();
    },
    onSuccess: (data) => {
      setSyncResults(data.results);
      setPreview(null);
      queryClient.invalidateQueries({ queryKey: ['/api/admin/users'] });
      toast({
        title: "Sync Completed",
        description: `Added ${data.results.added}, Updated ${data.results.updated}, Removed ${data.results.removed}`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Sync Failed",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    
    const files = e.dataTransfer.files;
    if (files.length > 0 && files[0].name.endsWith('.csv')) {
      const file = files[0];
      setSelectedFile(file);
      setSyncResults(null);
      previewMutation.mutate(file);
    } else {
      toast({
        title: "Invalid File",
        description: "Please upload a CSV file",
        variant: "destructive",
      });
    }
  }, [previewMutation]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const file = files[0];
      setSelectedFile(file);
      setSyncResults(null);
      previewMutation.mutate(file);
    }
  }, [previewMutation]);

  const handleSync = useCallback(() => {
    if (selectedFile) {
      syncMutation.mutate(selectedFile);
    }
  }, [selectedFile, syncMutation]);

  const handleClear = useCallback(() => {
    setSelectedFile(null);
    setPreview(null);
    setSyncResults(null);
  }, []);

  return (
    <div className="space-y-6">
      <Card className="keplo-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-white">
            <FileSpreadsheet className="h-5 w-5 text-keplo-accent" />
            Stan CSV Conversion Club Sync
          </CardTitle>
          <CardDescription className="text-on-surface-variant">
            Upload a Stan audience CSV file to sync Conversion Club members. This performs a full sync - members not in the CSV will be removed.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div
            className={`
              border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer
              ${isDragOver 
                ? 'border-keplo-accent bg-keplo-accent/10' 
                : 'border-surface-bright hover:border-surface-bright bg-surface-low/50'
              }
            `}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => document.getElementById('csv-file-input')?.click()}
            data-testid="csv-drop-zone"
          >
            <input
              id="csv-file-input"
              type="file"
              accept=".csv"
              className="hidden"
              onChange={handleFileSelect}
              data-testid="csv-file-input"
            />
            
            {selectedFile ? (
              <div className="flex items-center justify-center gap-3">
                <FileSpreadsheet className="h-8 w-8 text-keplo-accent" />
                <div className="text-left">
                  <p className="text-white font-medium">{selectedFile.name}</p>
                  <p className="text-on-surface-variant text-sm">
                    {(selectedFile.size / 1024).toFixed(1)} KB
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="ml-4 text-on-surface-variant hover:text-white"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleClear();
                  }}
                  data-testid="clear-file-button"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <>
                <Upload className={`h-12 w-12 mx-auto mb-4 ${isDragOver ? 'text-keplo-accent' : 'text-muted-foreground'}`} />
                <p className="text-white font-medium mb-1">
                  Drop your Stan CSV file here
                </p>
                <p className="text-on-surface-variant text-sm">
                  or click to browse
                </p>
              </>
            )}
          </div>

          {previewMutation.isPending && (
            <div className="flex items-center justify-center gap-2 py-4">
              <Loader2 className="h-5 w-5 animate-spin text-keplo-accent" />
              <span className="text-on-surface-variant">Analyzing CSV file...</span>
            </div>
          )}

          {preview && (
            <Card className="bg-surface-low border-surface-bright">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-white flex items-center gap-2">
                  <Users className="h-4 w-4 text-keplo-accent" />
                  Preview Changes
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-4">
                  <div className="bg-surface-base p-3 rounded-lg">
                    <p className="text-on-surface-variant text-xs">Total in CSV</p>
                    <p className="text-2xl font-bold text-white">{preview.totalInCsv}</p>
                  </div>
                  <div className="bg-surface-base p-3 rounded-lg">
                    <p className="text-green-400 text-xs flex items-center gap-1">
                      <UserPlus className="h-3 w-3" /> To Add
                    </p>
                    <p className="text-2xl font-bold text-green-400">{preview.toAdd}</p>
                  </div>
                  <div className="bg-surface-base p-3 rounded-lg">
                    <p className="text-blue-400 text-xs flex items-center gap-1">
                      <RefreshCw className="h-3 w-3" /> To Update
                    </p>
                    <p className="text-2xl font-bold text-blue-400">{preview.toUpdate}</p>
                  </div>
                  <div className="bg-surface-base p-3 rounded-lg">
                    <p className="text-red-400 text-xs flex items-center gap-1">
                      <UserMinus className="h-3 w-3" /> To Remove
                    </p>
                    <p className="text-2xl font-bold text-red-400">{preview.toRemove}</p>
                  </div>
                  <div className="bg-surface-base p-3 rounded-lg">
                    <p className="text-keplo-accent text-xs flex items-center gap-1">
                      <Shield className="h-3 w-3" /> Protected
                    </p>
                    <p className="text-2xl font-bold text-keplo-accent">{preview.protectedCount || 0}</p>
                  </div>
                </div>

                {(preview.addEmails.length > 0 || preview.removeEmails.length > 0 || (preview.protectedEmails && preview.protectedEmails.length > 0)) && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                    {preview.addEmails.length > 0 && (
                      <div className="bg-surface-base p-3 rounded-lg">
                        <p className="text-green-400 text-xs mb-2">Sample emails to add:</p>
                        <div className="space-y-1 max-h-24 overflow-y-auto">
                          {preview.addEmails.map((email: string) => (
                            <div key={email} className="text-xs text-on-surface truncate">{email}</div>
                          ))}
                          {preview.toAdd > preview.addEmails.length && (
                            <div className="text-xs text-muted-foreground">... and {preview.toAdd - preview.addEmails.length} more</div>
                          )}
                        </div>
                      </div>
                    )}
                    {preview.removeEmails.length > 0 && (
                      <div className="bg-surface-base p-3 rounded-lg">
                        <p className="text-red-400 text-xs mb-2">Sample emails to remove:</p>
                        <div className="space-y-1 max-h-24 overflow-y-auto">
                          {preview.removeEmails.map((email: string) => (
                            <div key={email} className="text-xs text-on-surface truncate">{email}</div>
                          ))}
                          {preview.toRemove > preview.removeEmails.length && (
                            <div className="text-xs text-muted-foreground">... and {preview.toRemove - preview.removeEmails.length} more</div>
                          )}
                        </div>
                      </div>
                    )}
                    {preview.protectedEmails && preview.protectedEmails.length > 0 && (
                      <div className="bg-surface-base p-3 rounded-lg border border-keplo-accent/30">
                        <p className="text-keplo-accent text-xs mb-2 flex items-center gap-1">
                          <Shield className="h-3 w-3" /> Protected members (won't be removed):
                        </p>
                        <div className="space-y-1 max-h-24 overflow-y-auto">
                          {preview.protectedEmails.map((email: string) => (
                            <div key={email} className="text-xs text-on-surface truncate">{email}</div>
                          ))}
                          {(preview.protectedCount || 0) > preview.protectedEmails.length && (
                            <div className="text-xs text-muted-foreground">... and {(preview.protectedCount || 0) - preview.protectedEmails.length} more</div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <Separator className="my-4 bg-surface-bright" />

                <div className="flex items-center justify-between">
                  <p className="text-on-surface-variant text-sm">
                    Review the changes above before syncing
                  </p>
                  <Button
                    onClick={handleSync}
                    disabled={syncMutation.isPending}
                    variant="accent"
                    className="font-medium"
                    data-testid="sync-now-button"
                  >
                    {syncMutation.isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        Syncing...
                      </>
                    ) : (
                      <>
                        <RefreshCw className="h-4 w-4 mr-2" />
                        Sync Now
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {syncResults && (
            <Alert className={syncResults.errors.length > 0 ? "border-keplo-accent bg-keplo-accent/10" : "border-green-400 bg-green-400/10"}>
              <CheckCircle className={`h-4 w-4 ${syncResults.errors.length > 0 ? "text-keplo-accent" : "text-green-400"}`} />
              <AlertDescription>
                <div className="space-y-2">
                  <p className="text-white font-medium">Sync completed successfully!</p>
                  <div className="flex flex-wrap gap-2">
                    <Badge className="bg-green-500/20 text-green-400 hover:bg-green-500/30">
                      <UserPlus className="h-3 w-3 mr-1" />
                      {syncResults.added} Added
                    </Badge>
                    <Badge className="bg-blue-500/20 text-blue-400 hover:bg-blue-500/30">
                      <RefreshCw className="h-3 w-3 mr-1" />
                      {syncResults.updated} Updated
                    </Badge>
                    <Badge className="bg-red-500/20 text-red-400 hover:bg-red-500/30">
                      <UserMinus className="h-3 w-3 mr-1" />
                      {syncResults.removed} Removed
                    </Badge>
                  </div>
                  {syncResults.errors.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-surface-bright">
                      <p className="text-keplo-accent text-sm mb-1">
                        <AlertCircle className="h-3 w-3 inline mr-1" />
                        {syncResults.errors.length} error(s) occurred:
                      </p>
                      <div className="max-h-20 overflow-y-auto">
                        {syncResults.errors.slice(0, 5).map((error, index) => (
                          <p key={index} className="text-on-surface-variant text-xs">• {error}</p>
                        ))}
                        {syncResults.errors.length > 5 && (
                          <p className="text-muted-foreground text-xs">... and {syncResults.errors.length - 5} more</p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default ConversionClubSync;
