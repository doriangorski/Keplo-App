import { useState } from 'react';
import { Upload, Link, X, Loader2, Image as ImageIcon, Trash2, ExternalLink } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from '@/hooks/use-toast';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { queryClient } from '@/lib/queryClient';

interface ProductImageReplacerProps {
  briefId: number;
  originalImageUrl: string;
  customImageUrl?: string;
  onUpdate: (url: string | null) => void;
}

export function ProductImageReplacer({
  briefId,
  originalImageUrl,
  customImageUrl,
  onUpdate,
}: ProductImageReplacerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'upload' | 'url'>('upload');
  const [urlInput, setUrlInput] = useState('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(customImageUrl || null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);

  const currentImage = customImageUrl || originalImageUrl;

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: 'Invalid file type',
        description: 'Please select an image file',
        variant: 'destructive',
      });
      return;
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: 'File too large',
        description: 'Image must be less than 10MB',
        variant: 'destructive',
      });
      return;
    }

    setUploadedFile(file);
    
    // Create preview URL
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
    setUploadedImageUrl(null); // Clear any previously uploaded URL
  };

  const handleUploadToS3 = async (): Promise<string | null> => {
    if (!uploadedFile) return null;

    setIsUploading(true);
    
    try {
      const formData = new FormData();
      formData.append('image', uploadedFile);

      // Get auth token for Zapier users
      const userData = queryClient.getQueryData(["/api/auth/user"]) as any;
      const authHeaders = userData?.authToken 
        ? { 'Authorization': `Bearer ${userData.authToken}` }
        : {};

      const response = await fetch(`/api/briefs/${briefId}/custom-images`, {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders,
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        if (response.status === 401) {
          toast({
            title: 'Please log in',
            description: 'You need to be logged in to upload images.',
            variant: 'destructive',
            onClick: () => {
              window.location.href = '/api/login';
            },
          });
          return null;
        }
        throw new Error(error.message || 'Failed to upload image');
      }

      const data = await response.json();
      
      // The API returns customImages array, get the last one (newly uploaded)
      const uploadedUrls = data.customImages || [];
      const newImageUrl = uploadedUrls[uploadedUrls.length - 1];
      
      if (newImageUrl) {
        setUploadedImageUrl(newImageUrl);
        return newImageUrl;
      }
      
      throw new Error('No image URL returned from upload');
    } catch (error: any) {
      console.error('Upload error:', error);
      toast({
        title: 'Upload failed',
        description: error.message || 'Failed to upload image to server',
        variant: 'destructive',
      });
      return null;
    } finally {
      setIsUploading(false);
    }
  };

  const handleUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const url = e.target.value;
    setUrlInput(url);
    
    // Basic URL validation
    if (url && url.match(/^https?:\/\/.+/i)) {
      setPreviewUrl(url);
    } else if (url === '') {
      setPreviewUrl(null);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    
    try {
      let finalImageUrl: string | null = null;

      if (activeTab === 'upload') {
        // If we have a file but haven't uploaded it yet, upload it first
        if (uploadedFile && !uploadedImageUrl) {
          const uploadedUrl = await handleUploadToS3();
          if (!uploadedUrl) {
            setIsSaving(false);
            return;
          }
          finalImageUrl = uploadedUrl;
        } else if (uploadedImageUrl) {
          finalImageUrl = uploadedImageUrl;
        }
      } else if (activeTab === 'url' && urlInput) {
        // Validate URL
        if (!urlInput.match(/^https?:\/\/.+/i)) {
          toast({
            title: 'Invalid URL',
            description: 'Please enter a valid URL starting with http:// or https://',
            variant: 'destructive',
          });
          setIsSaving(false);
          return;
        }
        finalImageUrl = urlInput;
      }

      // Get auth token for Zapier users
      const userData = queryClient.getQueryData(["/api/auth/user"]) as any;
      const authHeaders = {
        'Content-Type': 'application/json',
        ...(userData?.authToken ? { 'Authorization': `Bearer ${userData.authToken}` } : {})
      };

      // Update the product image via API
      const response = await fetch(`/api/briefs/${briefId}/product-image`, {
        method: 'PATCH',
        credentials: 'include',
        headers: authHeaders,
        body: JSON.stringify({ customProductImageUrl: finalImageUrl }),
      });

      if (!response.ok) {
        const error = await response.json();
        if (response.status === 401) {
          toast({
            title: 'Please log in',
            description: 'You need to be logged in to update the product image.',
            variant: 'destructive',
            onClick: () => {
              window.location.href = '/api/login';
            },
          });
          return;
        }
        throw new Error(error.message || 'Failed to update product image');
      }

      const data = await response.json();
      
      toast({
        title: 'Product image updated',
        description: finalImageUrl ? 'Your custom product image has been set' : 'Reverted to original product image',
      });

      onUpdate(finalImageUrl);
      handleClose();
    } catch (error: any) {
      console.error('Save error:', error);
      toast({
        title: 'Update failed',
        description: error.message || 'Failed to update product image',
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemoveCustomImage = async () => {
    setIsSaving(true);
    
    try {
      // Get auth token for Zapier users
      const userData = queryClient.getQueryData(["/api/auth/user"]) as any;
      const authHeaders = {
        'Content-Type': 'application/json',
        ...(userData?.authToken ? { 'Authorization': `Bearer ${userData.authToken}` } : {})
      };

      const response = await fetch(`/api/briefs/${briefId}/product-image`, {
        method: 'PATCH',
        credentials: 'include',
        headers: authHeaders,
        body: JSON.stringify({ customProductImageUrl: null }),
      });

      if (!response.ok) {
        const error = await response.json();
        if (response.status === 401) {
          toast({
            title: 'Please log in',
            description: 'You need to be logged in to update the product image.',
            variant: 'destructive',
            onClick: () => {
              window.location.href = '/api/login';
            },
          });
          return;
        }
        throw new Error(error.message || 'Failed to remove custom image');
      }

      toast({
        title: 'Custom image removed',
        description: 'Reverted to original product image',
      });

      onUpdate(null);
      handleClose();
    } catch (error: any) {
      console.error('Remove error:', error);
      toast({
        title: 'Remove failed',
        description: error.message || 'Failed to remove custom image',
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleClose = () => {
    setIsOpen(false);
    setUrlInput('');
    setPreviewUrl(customImageUrl || null);
    setUploadedFile(null);
    setUploadedImageUrl(null);
    setActiveTab('upload');
    
    // Clean up object URLs
    if (uploadedFile && previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
  };

  return (
    <>
      <Button
        variant="blue"
        size="sm"
        onClick={() => setIsOpen(true)}
        data-testid="button-replace-product-image"
      >
        <ImageIcon className="w-4 h-4 mr-2" />
        Replace Image
      </Button>

      <Dialog open={isOpen} onOpenChange={handleClose}>
        <DialogContent className="w-[95vw] max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Replace Product Image</DialogTitle>
          </DialogHeader>

          <div className="grid grid-cols-2 gap-6 py-4">
            {/* Current Image */}
            <div>
              <Label className="text-sm font-medium mb-2 block">Current Image</Label>
              <Card className="p-2">
                <div className="aspect-square rounded-lg overflow-hidden bg-surface-base">
                  <img
                    src={currentImage}
                    alt="Current product"
                    className="w-full h-full object-contain"
                    data-testid="img-current-product"
                  />
                </div>
                {customImageUrl && (
                  <div className="mt-2 px-2">
                    <span className="inline-flex items-center text-xs text-keplo-accent">
                      <ImageIcon className="w-3 h-3 mr-1" />
                      Custom Image
                    </span>
                  </div>
                )}
              </Card>
            </div>

            {/* New Image */}
            <div>
              <Label className="text-sm font-medium mb-2 block">New Image</Label>
              <Card className="p-2">
                <div className="aspect-square rounded-lg overflow-hidden bg-surface-base">
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt="New product preview"
                      className="w-full h-full object-contain"
                      data-testid="img-new-product-preview"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                      <div className="text-center">
                        <ImageIcon className="w-12 h-12 mx-auto mb-2 opacity-50" />
                        <p className="text-sm">No image selected</p>
                      </div>
                    </div>
                  )}
                </div>
              </Card>
            </div>
          </div>

          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'upload' | 'url')} className="mt-4">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="upload" data-testid="tab-upload">
                <Upload className="w-4 h-4 mr-2" />
                Upload Image
              </TabsTrigger>
              <TabsTrigger value="url" data-testid="tab-url">
                <Link className="w-4 h-4 mr-2" />
                Image URL
              </TabsTrigger>
            </TabsList>

            <TabsContent value="upload" className="mt-4">
              <div className="space-y-4">
                <div className="flex items-center justify-center w-full">
                  <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-keplo-accent/30 rounded-lg cursor-pointer bg-black/20 hover:border-keplo-accent/50 transition-colors">
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                      <Upload className="w-8 h-8 mb-3 text-keplo-accent/50" />
                      <p className="mb-2 text-sm text-on-surface-variant">
                        <span className="font-semibold">Click to upload</span> or drag and drop
                      </p>
                      <p className="text-xs text-muted-foreground">PNG, JPG, GIF up to 10MB</p>
                    </div>
                    <input
                      type="file"
                      className="hidden"
                      accept="image/*"
                      onChange={handleFileChange}
                      disabled={isUploading}
                      data-testid="input-file-upload"
                    />
                  </label>
                </div>
                {uploadedFile && (
                  <div className="text-sm text-on-surface-variant">
                    Selected: {uploadedFile.name}
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="url" className="mt-4">
              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Input
                    type="url"
                    placeholder="https://example.com/image.jpg"
                    value={urlInput}
                    onChange={handleUrlChange}
                    className="flex-1"
                    data-testid="input-image-url"
                  />
                  {urlInput && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => window.open(urlInput, '_blank')}
                      data-testid="button-preview-url"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </Button>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  Enter a direct URL to an image. Make sure the image is publicly accessible.
                </p>
              </div>
            </TabsContent>
          </Tabs>

          <DialogFooter className="flex items-center justify-between">
            <div className="flex-1">
              {customImageUrl && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleRemoveCustomImage}
                  disabled={isSaving}
                  className="text-red-500 hover:text-red-400 hover:bg-red-500/10"
                  data-testid="button-remove-custom"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Remove Custom Image
                </Button>
              )}
            </div>
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                onClick={handleClose}
                disabled={isSaving || isUploading}
                data-testid="button-cancel"
              >
                Cancel
              </Button>
              <Button
                onClick={handleSave}
                disabled={
                  isSaving || 
                  isUploading || 
                  (!previewUrl && !uploadedFile && !urlInput) ||
                  (activeTab === 'url' && !urlInput)
                }
                variant="accent"
                data-testid="button-save"
              >
                {isSaving || isUploading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    {isUploading ? 'Uploading...' : 'Saving...'}
                  </>
                ) : (
                  'Save Changes'
                )}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}