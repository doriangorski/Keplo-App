import React, { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { MessageSquare, Upload, Loader2, Wand2, RefreshCw } from 'lucide-react';

interface ContentPlanAssistantProps {
  briefId: number;
  brief: {
    asin: string;
    marketplace: string;
    productImageUrl?: string;
  };
  onPlanUpdated?: () => void;
}

export default function ContentPlanAssistant({ briefId, brief, onPlanUpdated }: ContentPlanAssistantProps) {
  const [userInput, setUserInput] = useState('');
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [response, setResponse] = useState<string>('');
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    const imageFiles = files.filter(file => file.type.startsWith('image/'));
    
    if (imageFiles.length !== files.length) {
      toast({
        title: "File Type Warning",
        description: "Only image files are supported for content plan review",
        variant: "destructive"
      });
    }
    
    setUploadedFiles(prev => [...prev, ...imageFiles]);
  };

  const removeFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const getAmazonUrl = (asin: string, marketplace: string) => {
    const domains = {
      us: 'amazon.com',
      uk: 'amazon.co.uk',
      de: 'amazon.de',
      fr: 'amazon.fr',
      es: 'amazon.es',
      it: 'amazon.it',
      ca: 'amazon.ca',
      jp: 'amazon.co.jp',
      mx: 'amazon.com.mx',
      in: 'amazon.in'
    };
    
    const domain = domains[marketplace.toLowerCase() as keyof typeof domains] || 'amazon.com';
    return `https://www.${domain}/dp/${asin}`;
  };

  const submitToAssistant = async () => {
    if (!userInput.trim()) {
      toast({
        title: "Input Required",
        description: "Please provide feedback or instructions for the content plan review",
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);
    setResponse('');

    try {
      // Prepare form data for N8N webhook
      const formData = new FormData();
      
      // Add required fields
      formData.append('briefId', briefId.toString());
      formData.append('userInput', userInput);
      formData.append('productUrl', getAmazonUrl(brief.asin, brief.marketplace));
      
      // Add main product image if available
      if (brief.productImageUrl) {
        formData.append('mainImageUrl', brief.productImageUrl);
      }
      
      // Add uploaded files
      uploadedFiles.forEach((file, index) => {
        formData.append(`uploadedFile_${index}`, file);
      });
      
      // Add file count for N8N processing
      formData.append('fileCount', uploadedFiles.length.toString());

      console.log('🚀 Sending content plan review request to N8N:', {
        briefId,
        userInput,
        fileCount: uploadedFiles.length,
        productUrl: getAmazonUrl(brief.asin, brief.marketplace)
      });

      // Send to backend API
      const response = await apiRequest('POST', `/api/briefs/${briefId}/content-plan-assistant`, {
        method: 'POST',
        body: formData
      });

      const responseData = await response.json();
      
      if (!responseData.success) {
        throw new Error(responseData.message || 'Failed to submit content plan request');
      }

      console.log('✅ Content plan assistant request submitted:', responseData);

      // Set initial response
      setResponse('Your content plan review is being processed by our AI assistant. This may take a few minutes...');

      // Poll for completion using the request ID
      const requestId = responseData.requestId;
      let attempts = 0;
      const maxAttempts = 30; // 5 minutes
      
      const pollForResults = async () => {
        try {
          const resultsResponse = await apiRequest('GET', `/api/content-plan-requests/${requestId}`);
          const requestData = await resultsResponse.json();
          
          if (requestData.status === 'completed') {
            setResponse(requestData.updatedPlan || 'Content plan review completed successfully!');
            
            toast({
              title: "Content Plan Review Complete",
              description: "Your content plan has been reviewed and feedback provided",
            });
            
            // Refresh the brief data
            if (onPlanUpdated) {
              onPlanUpdated();
            }
            
            return;
          }
          
          if (requestData.status === 'failed') {
            setResponse(`Content plan review failed: ${requestData.errorMessage || 'Unknown error'}`);
            return;
          }
          
          attempts++;
          if (attempts < maxAttempts) {
            setTimeout(pollForResults, 10000); // Check every 10 seconds
          } else {
            setResponse('The content plan review is taking longer than expected. Please check back in a few minutes or try again.');
          }
        } catch (error) {
          console.error('Error polling for results:', error);
          if (attempts < maxAttempts) {
            setTimeout(pollForResults, 10000);
            attempts++;
          }
        }
      };

      // Start polling after 30 seconds (give N8N time to process)
      setTimeout(pollForResults, 30000);

    } catch (error) {
      console.error('Error submitting to content plan assistant:', error);
      
      toast({
        title: "Submission Failed",
        description: error instanceof Error ? error.message : "Failed to submit content plan review",
        variant: "destructive"
      });
      
      setResponse('');
    } finally {
      setIsProcessing(false);
    }
  };

  const clearAll = () => {
    setUserInput('');
    setUploadedFiles([]);
    setResponse('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <Card className="w-full bg-gradient-to-br from-surface-lowest to-blue-50 dark:from-surface-base dark:to-blue-900 border-blue-200 dark:border-blue-800">
      <CardHeader className="space-y-2">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900">
            <Wand2 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <CardTitle className="text-lg text-blue-900 dark:text-blue-100">
              Content Plan Assistant
            </CardTitle>
            <p className="text-sm text-blue-700 dark:text-blue-300">
              Review and update your entire content plan with AI assistance
            </p>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* User Input */}
        <div className="space-y-3">
          <label className="text-sm font-medium text-surface-base dark:text-on-surface">
            Describe your changes or feedback
          </label>
          <Textarea
            value={userInput}
            onChange={(e) => setUserInput(e.target.value)}
            placeholder="Examples:
• Add 'FDA approved' feature to all images
• Update image 3 to match the uploaded reference
• Remove 'compact design' and update A+ segments accordingly
• Make all images more premium-looking"
            className="min-h-32 bg-surface-low dark:bg-surface-low border-blue-200 dark:border-blue-700 focus:border-blue-400 dark:focus:border-blue-500"
            disabled={isProcessing}
          />
        </div>

        {/* File Upload */}
        <div className="space-y-3">
          <label className="text-sm font-medium text-surface-base dark:text-on-surface">
            Upload reference images (optional)
          </label>
          
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              disabled={isProcessing}
              className="border-blue-200 dark:border-blue-700 hover:bg-blue-50 dark:hover:bg-blue-900"
            >
              <Upload className="w-4 h-4 mr-2" />
              Upload Images
            </Button>
            
            {uploadedFiles.length > 0 && (
              <span className="text-sm text-muted-foreground dark:text-on-surface-variant self-center">
                {uploadedFiles.length} file{uploadedFiles.length !== 1 ? 's' : ''} selected
              </span>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*"
            onChange={handleFileUpload}
            className="hidden"
          />

          {/* Display uploaded files */}
          {uploadedFiles.length > 0 && (
            <div className="space-y-2">
              {uploadedFiles.map((file, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 bg-surface-low dark:bg-surface-low rounded-lg border border-blue-200 dark:border-blue-700"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center">
                      <Upload className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-surface-base dark:text-on-surface">
                        {file.name}
                      </p>
                      <p className="text-xs text-muted-foreground dark:text-on-surface-variant">
                        {(file.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeFile(index)}
                    disabled={isProcessing}
                    className="text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900"
                  >
                    Remove
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3">
          <Button
            onClick={submitToAssistant}
            disabled={isProcessing || !userInput.trim()}
            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <MessageSquare className="w-4 h-4 mr-2" />
                Review Content Plan
              </>
            )}
          </Button>

          <Button
            variant="outline"
            onClick={clearAll}
            disabled={isProcessing}
            className="border-surface-bright dark:border-surface-bright"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Clear
          </Button>
        </div>

        {/* Response Display */}
        {response && (
          <div className="space-y-3">
            <label className="text-sm font-medium text-surface-base dark:text-on-surface">
              Assistant Response
            </label>
            <div className="p-4 bg-surface-low dark:bg-surface-low rounded-lg border border-blue-200 dark:border-blue-700 whitespace-pre-wrap text-sm">
              {response}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}