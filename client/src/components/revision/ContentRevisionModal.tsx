import React, { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { useAuth } from '@/hooks/useAuth';
import { AiClubRestrictionModal } from '@/components/ui/ai-club-restriction-modal';
import { Send, Upload, X, CheckCircle } from 'lucide-react';


interface ContentRevisionModalProps {
  briefId: number;
  trigger?: React.ReactNode;
  onLoadingStageChange?: (isVisible: boolean) => void;
}

export function ContentRevisionModal({ briefId, trigger, onLoadingStageChange }: ContentRevisionModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [avoidElements, setAvoidElements] = useState('');
  const [featuresBenefitsFocus, setFeaturesBenefitsFocus] = useState('');
  const [primaryColor, setPrimaryColor] = useState('');
  const [secondaryColor, setSecondaryColor] = useState('');
  const [accentColor, setAccentColor] = useState('');
  const [primaryFont, setPrimaryFont] = useState('');
  const [secondaryFont, setSecondaryFont] = useState('');
  const [styleNotes, setStyleNotes] = useState('');
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploadedFiles, setUploadedFiles] = useState<any[]>([]);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [submissionSuccess, setSubmissionSuccess] = useState(false);
  const [showLoadingStage, setShowLoadingStage] = useState(false);
  const [showAiClubRestriction, setShowAiClubRestriction] = useState(false);

  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  // Storage key for this specific brief
  const storageKey = `revision_draft_${briefId}`;

  // Load saved data on component mount
  useEffect(() => {
    const loadData = async () => {
      // Load text data from localStorage
      const savedData = localStorage.getItem(storageKey);
      if (savedData) {
        try {
          const parsed = JSON.parse(savedData);
          console.log('🔄 Loading revision data from localStorage:', parsed);
          setFeedback(parsed.feedback || '');
          setAvoidElements(parsed.avoidElements || '');
          setFeaturesBenefitsFocus(parsed.featuresBenefitsFocus || '');
          setPrimaryColor(parsed.primaryColor || '');
          setSecondaryColor(parsed.secondaryColor || '');
          setAccentColor(parsed.accentColor || '');
          setPrimaryFont(parsed.primaryFont || '');
          setSecondaryFont(parsed.secondaryFont || '');
          setStyleNotes(parsed.styleNotes || '');
          setLastSaved(new Date(parsed.timestamp || Date.now()));
        } catch (error) {
          console.error('Error loading saved revision data:', error);
        }
      }

      // Load uploaded files from database
      try {
        const response = await fetch(`/api/briefs/${briefId}/revision/draft`, {
          credentials: 'include'
        });
        if (response.ok) {
          const draftData = await response.json();
          if (draftData.uploadedFiles && draftData.uploadedFiles.length > 0) {
            console.log('📁 Loading uploaded files from database:', draftData.uploadedFiles);
            setUploadedFiles(draftData.uploadedFiles);
          }
        }
      } catch (error) {
        console.error('Error loading uploaded files:', error);
      }
    };

    loadData();
  }, [briefId, storageKey]);

  // Save data to localStorage whenever form data changes
  useEffect(() => {
    const formData = {
      feedback,
      avoidElements,
      featuresBenefitsFocus,
      primaryColor,
      secondaryColor,
      accentColor,
      primaryFont,
      secondaryFont,
      styleNotes,
      timestamp: new Date().toISOString()
    };

    // Only save if there's actual content
    const hasContent = Object.values(formData).some(value => 
      typeof value === 'string' && value.trim() !== ''
    );

    if (hasContent) {
      console.log('💾 Auto-saving revision data:', formData);
      localStorage.setItem(storageKey, JSON.stringify(formData));
      setLastSaved(new Date());
    }
  }, [feedback, avoidElements, featuresBenefitsFocus, primaryColor, secondaryColor, accentColor, primaryFont, secondaryFont, styleNotes, storageKey]);

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    const validFiles = files.filter(file => {
      const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'application/pdf'];
      if (!validTypes.includes(file.type)) {
        toast({
          title: "Invalid file type",
          description: `${file.name} is not a supported file type. Please use JPG, PNG, GIF, or PDF files.`,
          variant: "destructive"
        });
        return false;
      }
      if (file.size > 10 * 1024 * 1024) { // 10MB limit
        toast({
          title: "File too large",
          description: `${file.name} is too large. Please use files under 10MB.`,
          variant: "destructive"
        });
        return false;
      }
      return true;
    });
    
    // Upload files to AWS S3 immediately as draft
    for (const file of validFiles) {
      try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('isDraft', 'true');
        
        // Show uploading toast
        toast({
          title: "Uploading...",
          description: `Uploading ${file.name} to secure storage`,
        });
        
        // Create abort controller for timeout handling
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout
        
        const response = await fetch(`/api/briefs/${briefId}/revision/upload-draft`, {
          method: 'POST',
          body: formData,
          credentials: 'include',
          signal: controller.signal
        });
        
        clearTimeout(timeoutId);
        
        if (response.ok) {
          const uploadResult = await response.json();
          console.log('📤 File uploaded to S3 as draft:', uploadResult);
          
          setUploadedFiles(prev => [...prev, uploadResult]);
          toast({
            title: "File uploaded",
            description: `${file.name} has been saved as draft`,
          });
        } else {
          const errorText = await response.text();
          throw new Error(`Upload failed: ${response.status} ${errorText}`);
        }
      } catch (error) {
        console.error('Error uploading file:', error);
        
        if (error.name === 'AbortError') {
          toast({
            title: "Upload timeout",
            description: `Upload of ${file.name} timed out. Please try again with a smaller file.`,
            variant: "destructive"
          });
        } else {
          toast({
            title: "Upload failed",
            description: `Failed to upload ${file.name}. ${error.message || 'Please try again.'}`,
            variant: "destructive"
          });
        }
      }
    }
  };

  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const removeUploadedFile = async (fileIndex: number) => {
    const fileToRemove = uploadedFiles[fileIndex];
    if (!fileToRemove) return;

    try {
      const response = await fetch(`/api/briefs/${briefId}/revision/remove-draft-file`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ fileId: fileToRemove.id }),
        credentials: 'include'
      });

      if (response.ok) {
        setUploadedFiles(prev => prev.filter((_, i) => i !== fileIndex));
        toast({
          title: "File removed",
          description: `${fileToRemove.originalName} has been removed from draft`,
        });
      } else {
        throw new Error('Remove failed');
      }
    } catch (error) {
      console.error('Error removing file:', error);
      toast({
        title: "Remove failed",
        description: `Failed to remove ${fileToRemove.originalName}. Please try again.`,
        variant: "destructive"
      });
    }
  };

  const resetForm = () => {
    console.log('🗑️ Resetting form and clearing localStorage');
    setFeedback('');
    setAvoidElements('');
    setFeaturesBenefitsFocus('');
    setPrimaryColor('');
    setSecondaryColor('');
    setAccentColor('');
    setPrimaryFont('');
    setSecondaryFont('');
    setStyleNotes('');
    setSelectedFiles([]);
    
    // Clear localStorage
    localStorage.removeItem(storageKey);
    setLastSaved(null);
  };

  const manualSave = async () => {
    const formData = {
      feedback,
      avoidElements,
      featuresBenefitsFocus,
      primaryColor,
      secondaryColor,
      accentColor,
      primaryFont,
      secondaryFont,
      styleNotes,
      timestamp: new Date().toISOString()
    };
    
    console.log('💾 Manual save triggered:', formData);
    localStorage.setItem(storageKey, JSON.stringify(formData));
    
    // Also save to backend with uploaded files
    try {
      const revisionData = {
        feedback,
        avoidElements,
        featuresBenefitsFocus,
        brandingDirections: {
          colors: {
            primary: primaryColor,
            secondary: secondaryColor,
            accent: accentColor
          },
          fonts: {
            primary: primaryFont,
            secondary: secondaryFont,
            styleNotes: styleNotes
          }
        },
        uploadedFiles: uploadedFiles  // Include uploaded files metadata
      };

      await apiRequest('POST', `/api/briefs/${briefId}/revision/save`, revisionData);

      setLastSaved(new Date());
      
      toast({
        title: "Draft Saved",
        description: "Your revision draft has been saved with uploaded files.",
      });
    } catch (error) {
      console.error('Error saving draft to backend:', error);
      console.error('Error details:', {
        message: error.message,
        status: error.status,
        response: error.response
      });
      setLastSaved(new Date());
      
      toast({
        title: "Draft Saved Locally",
        description: `Backend error: ${error.message || 'Connection issue'}`,
        variant: "destructive"
      });
    }
  };

  const submitMutation = useMutation({
    mutationFn: async () => {
      // If we have files, use FormData for multipart upload
      if (selectedFiles.length > 0) {
        const formData = new FormData();
        
        // Add text fields
        formData.append('feedback', feedback);
        formData.append('avoidElements', avoidElements);
        formData.append('featuresBenefitsFocus', featuresBenefitsFocus);
        formData.append('brandingDirections', JSON.stringify({
          colors: {
            primary: primaryColor,
            secondary: secondaryColor,
            accent: accentColor
          },
          fonts: {
            primary: primaryFont,
            secondary: secondaryFont,
            styleNotes: styleNotes
          }
        }));
        formData.append('status', 'submitted');
        
        // Add existing uploaded files metadata
        if (uploadedFiles.length > 0) {
          formData.append('uploadedFiles', JSON.stringify(uploadedFiles));
        }
        
        // Add files
        selectedFiles.forEach((file, index) => {
          formData.append(`files`, file);
        });

        // Use fetch directly for FormData (don't use apiRequest for multipart)
        const response = await fetch(`/api/briefs/${briefId}/revision/submit`, {
          method: 'POST',
          body: formData,
          credentials: 'include'
        });

        if (!response.ok) {
          const text = await response.text();
          throw new Error(`${response.status}: ${text}`);
        }

        return response;
      } else {
        // No files, use regular JSON with uploaded files metadata
        const data = {
          feedback,
          avoidElements,
          featuresBenefitsFocus,
          brandingDirections: {
            colors: {
              primary: primaryColor,
              secondary: secondaryColor,
              accent: accentColor
            },
            fonts: {
              primary: primaryFont,
              secondary: secondaryFont,
              styleNotes: styleNotes
            }
          },
          uploadedFiles: uploadedFiles,  // Include uploaded files metadata
          status: 'submitted'
        };

        return apiRequest('POST', `/api/briefs/${briefId}/revision/submit`, data);
      }
    },
    onSuccess: () => {
      setSubmissionSuccess(true);
      
      // Close the dialog first
      setIsOpen(false);
      
      // Then show loading stage after a brief delay to ensure modal closes
      setTimeout(() => {
        setShowLoadingStage(true);
        onLoadingStageChange?.(true);
      }, 100);
      
      toast({
        title: "Revision Submitted Successfully! ✨",
        description: "Your content revision request has been saved and sent for processing.",
      });
      
      queryClient.invalidateQueries({ queryKey: [`/api/briefs/${briefId}/revision`] });
    },
    onError: (error) => {
      toast({
        title: "Submission Failed",
        description: "There was an error submitting your revision. Please try again.",
        variant: "destructive"
      });
    }
  });

  const handleSubmit = () => {
    if (!feedback.trim()) {
      toast({
        title: "Feedback required",
        description: "Please provide feedback before submitting.",
        variant: "destructive"
      });
      return;
    }
    submitMutation.mutate();
  };

  const handleLoadingComplete = () => {
    setShowLoadingStage(false);
    onLoadingStageChange?.(false);
    toast({
      title: "Revision Processing Complete! 🎉",
      description: "Your content revision has been processed and applied to the design brief.",
    });
    
    // Refresh the brief data to show updated content
    queryClient.invalidateQueries({ queryKey: [`/api/design-briefs/${briefId}`] });
  };

  const handleLoadingError = (error: string) => {
    setShowLoadingStage(false);
    onLoadingStageChange?.(false);
    toast({
      title: "Revision Processing Failed",
      description: error || "There was an error processing your revision. Please try again.",
      variant: "destructive"
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {
      console.log('📖 Dialog state changing to:', open);
      setIsOpen(open);
    }}>
      {/* Upload Brand Guidelines button hidden - no longer needed */}
      <DialogTrigger asChild>
        {trigger || (
          <div style={{ display: 'none' }} />
        )}
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between pr-8">
            Content Revision Request
          </DialogTitle>
          <DialogDescription>
            Submit feedback and revision requests for your design brief content directions including colors, fonts, and styling preferences.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Feedback Section */}
          <div>
            <Label htmlFor="feedback" className="text-sm font-medium">
              Feedback & Revision Notes *
            </Label>
            <Textarea
              id="feedback"
              placeholder="Describe what you'd like to change or improve in the creative directions..."
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              className="mt-2 min-h-[100px]"
            />
          </div>

          {/* Avoid Elements Section */}
          <div>
            <Label htmlFor="avoidElements" className="text-sm font-medium">
              Elements to Avoid
            </Label>
            <Textarea
              id="avoidElements"
              placeholder="Specify any elements, styles, or concepts to avoid in the revision..."
              value={avoidElements}
              onChange={(e) => setAvoidElements(e.target.value)}
              className="mt-2"
              rows={3}
            />
          </div>

          {/* Features & Benefits Focus */}
          <div>
            <Label htmlFor="featuresBenefitsFocus" className="text-sm font-medium">
              Features & Benefits Focus
            </Label>
            <Textarea
              id="featuresBenefitsFocus"
              placeholder="Highlight key features and benefits to emphasize in the creative direction..."
              value={featuresBenefitsFocus}
              onChange={(e) => setFeaturesBenefitsFocus(e.target.value)}
              className="mt-2"
              rows={3}
              maxLength={500}
            />
            <div className="text-xs text-muted-foreground mt-1">
              {featuresBenefitsFocus.length}/500 characters
            </div>
          </div>

          {/* File Uploads */}
          <div>
            <Label className="text-sm font-medium">Reference Files</Label>
            <p className="text-xs text-muted-foreground mt-1 mb-3">
              Upload a reference image, brand guideline, or example (JPG, PNG, GIF, PDF - max 10MB)
            </p>
            
            <div className="border-2 border-dashed border-surface-bright rounded-lg p-4 text-center hover:border-surface-bright transition-colors">
              <input
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/gif,application/pdf"
                onChange={handleFileSelect}
                className="hidden"
                id="file-upload"
              />
              <label htmlFor="file-upload" className="cursor-pointer">
                <Upload className="w-8 h-8 mx-auto text-on-surface-variant mb-2" />
                <p className="text-sm text-muted-foreground">
                  Click to select a file or drag and drop
                </p>
                <p className="text-xs text-on-surface-variant mt-1">
                  Supported: JPG, PNG, GIF, PDF (max 10MB)
                </p>
              </label>
            </div>

            {/* Display uploaded files (persisted in AWS S3) */}
            {uploadedFiles.length > 0 && (
              <div className="mt-3 space-y-2">
                <Label className="text-xs font-medium text-green-600">Uploaded Files (Saved):</Label>
                {uploadedFiles.map((file, index) => (
                  <div key={index} className="flex items-center justify-between bg-green-50 p-2 rounded border border-green-200">
                    <div className="flex items-center space-x-2">
                      <div className="text-xs font-medium text-green-700">{file.originalName}</div>
                      <div className="text-xs text-green-600">
                        ({(file.size / 1024 / 1024).toFixed(2)} MB)
                      </div>
                      <div className="text-xs text-green-500">✓ Saved</div>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeUploadedFile(index)}
                      className="h-6 w-6 p-0 hover:bg-red-100"
                    >
                      <X className="w-3 h-3 text-red-600" />
                    </Button>
                  </div>
                ))}
              </div>
            )}

            {/* Display selected files (temporary) */}
            {selectedFiles.length > 0 && (
              <div className="mt-3 space-y-2">
                <Label className="text-xs font-medium text-muted-foreground">Selected Files:</Label>
                {selectedFiles.map((file, index) => (
                  <div key={index} className="flex items-center justify-between bg-surface-lowest p-2 rounded border">
                    <div className="flex items-center space-x-2">
                      <div className="text-xs font-medium text-on-surface-variant">{file.name}</div>
                      <div className="text-xs text-muted-foreground">
                        ({(file.size / 1024 / 1024).toFixed(2)} MB)
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeFile(index)}
                      className="h-6 w-6 p-0 hover:bg-red-100"
                    >
                      <X className="w-3 h-3 text-red-600" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Branding Directions */}
          <div>
            <Label className="text-sm font-medium">Branding Directions</Label>
            <div className="mt-3 space-y-4">
              {/* Colors */}
              <div>
                <Label className="text-xs font-medium text-muted-foreground flex items-center gap-2">
                  🎨 Brand Colors
                </Label>
                <div className="grid grid-cols-3 gap-4 mt-3">
                  <div className="space-y-2">
                    <Label htmlFor="primaryColor" className="text-xs text-muted-foreground">Primary Color</Label>
                    <div className="relative">
                      <input
                        type="color"
                        id="primaryColor"
                        value={primaryColor || '#3B82F6'}
                        onChange={(e) => setPrimaryColor(e.target.value)}
                        className="w-full h-10 rounded-md border border-surface-bright cursor-pointer"
                      />
                      <div className="absolute inset-0 rounded-md ring-2 ring-transparent hover:ring-blue-300 transition-all pointer-events-none" />
                    </div>
                    <Input
                      placeholder="Hex code"
                      value={primaryColor}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                      className="text-xs h-8"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="secondaryColor" className="text-xs text-muted-foreground">Secondary Color</Label>
                    <div className="relative">
                      <input
                        type="color"
                        id="secondaryColor"
                        value={secondaryColor || '#10B981'}
                        onChange={(e) => setSecondaryColor(e.target.value)}
                        className="w-full h-10 rounded-md border border-surface-bright cursor-pointer"
                      />
                      <div className="absolute inset-0 rounded-md ring-2 ring-transparent hover:ring-green-300 transition-all pointer-events-none" />
                    </div>
                    <Input
                      placeholder="Hex code"
                      value={secondaryColor}
                      onChange={(e) => setSecondaryColor(e.target.value)}
                      className="text-xs h-8"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="accentColor" className="text-xs text-muted-foreground">Accent Color</Label>
                    <div className="relative">
                      <input
                        type="color"
                        id="accentColor"
                        value={accentColor || '#F59E0B'}
                        onChange={(e) => setAccentColor(e.target.value)}
                        className="w-full h-10 rounded-md border border-surface-bright cursor-pointer"
                      />
                      <div className="absolute inset-0 rounded-md ring-2 ring-transparent hover:ring-keplo-accent transition-all pointer-events-none" />
                    </div>
                    <Input
                      placeholder="Hex code"
                      value={accentColor}
                      onChange={(e) => setAccentColor(e.target.value)}
                      className="text-xs h-8"
                    />
                  </div>
                </div>
              </div>

              {/* Fonts */}
              <div>
                <Label className="text-xs font-medium text-muted-foreground">Typography</Label>
                <div className="grid grid-cols-2 gap-3 mt-2">
                  <div>
                    <Label htmlFor="primaryFont" className="text-xs">Primary Font</Label>
                    <Input
                      id="primaryFont"
                      placeholder="e.g., Arial, Helvetica"
                      value={primaryFont}
                      onChange={(e) => setPrimaryFont(e.target.value)}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="secondaryFont" className="text-xs">Secondary Font</Label>
                    <Input
                      id="secondaryFont"
                      placeholder="e.g., Georgia, serif"
                      value={secondaryFont}
                      onChange={(e) => setSecondaryFont(e.target.value)}
                      className="mt-1"
                    />
                  </div>
                </div>
                <div className="mt-3">
                  <Label htmlFor="styleNotes" className="text-xs">Style Notes</Label>
                  <Textarea
                    id="styleNotes"
                    placeholder="Additional typography preferences..."
                    value={styleNotes}
                    onChange={(e) => setStyleNotes(e.target.value)}
                    className="mt-1"
                    rows={2}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {submissionSuccess && (
          <div className="mb-4 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
            <div className="flex items-center gap-2 text-green-800 dark:text-green-200">
              <CheckCircle className="h-5 w-5" />
              <span className="font-medium">Revision Successfully Submitted</span>
            </div>
            <p className="text-sm text-green-700 dark:text-green-300 mt-1">
              Your content revision request is now being processed. You can close this dialog or submit additional revisions.
            </p>
          </div>
        )}

        <div className="flex justify-between gap-3 mt-6 pt-6 border-t">
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              onClick={manualSave}
              disabled={submitMutation.isPending}
              className="text-sm"
            >
              💾 Save Draft
            </Button>
            {lastSaved && (
              <span className="text-sm text-green-600 font-normal">
                Draft saved {lastSaved.toLocaleTimeString()}
              </span>
            )}
          </div>
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={() => {
                setIsOpen(false);
                setSubmissionSuccess(false); // Reset success state when closing
              }}
              disabled={submitMutation.isPending}
            >
              {submissionSuccess ? "Close" : "Cancel"}
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={submitMutation.isPending || !feedback.trim()}
              className="bg-golden-yellow hover:bg-golden-yellow/90 text-black"
            >
              {submitMutation.isPending ? (
                <span className="flex items-center gap-2">
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-black border-t-transparent" />
                  Submitting...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Send className="h-4 w-4" />
                  Submit Revision Request
                </span>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
      
      {/* AI Club Restriction Modal */}
      <AiClubRestrictionModal
        isOpen={showAiClubRestriction}
        onOpenChange={setShowAiClubRestriction}
        featureName="Project Knowledge"
      />
    </Dialog>
  );
}