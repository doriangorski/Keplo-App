import { useState } from 'react';
import { Upload, X, Image as ImageIcon, Loader2 } from 'lucide-react';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { toast } from '../../hooks/use-toast';
import { ConfirmDialog } from '../ui/confirm-dialog';

interface CustomImageUploadProps {
  briefId: number;
  customImages: string[];
  onImagesUpdate: (images: string[]) => void;
  isSharedView?: boolean;
}

export function CustomImageUpload({ 
  briefId, 
  customImages: rawCustomImages = [], 
  onImagesUpdate,
  isSharedView = false
}: CustomImageUploadProps) {
  const customImages = Array.isArray(rawCustomImages) ? rawCustomImages : [];
  const [isUploading, setIsUploading] = useState(false);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(false);
  const [imageToDelete, setImageToDelete] = useState<string | null>(null);

  // Check if user is authenticated before allowing interaction
  const checkAuthAndProceed = async (action: () => Promise<void>) => {
    setIsCheckingAuth(true);
    try {
      // Quick auth check using session cookie
      const response = await fetch('/api/auth/user', {
        credentials: 'include'
      });
      
      if (!response.ok) {
        toast({
          title: "Please log in",
          description: "You need to be logged in to manage images. Click here to log in.",
          variant: "destructive",
          onClick: () => {
            window.location.href = '/api/login';
          }
        });
        return;
      }
      
      // User is authenticated, proceed with action
      await action();
    } catch (error) {
      console.error('Auth check error:', error);
      toast({
        title: "Authentication error",
        description: "Please try logging in again.",
        variant: "destructive"
      });
    } finally {
      setIsCheckingAuth(false);
    }
  };

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    // Check if adding these files would exceed the limit
    const remainingSlots = 4 - customImages.length;
    if (files.length > remainingSlots) {
      toast({
        title: "Too many files",
        description: `You can only upload ${remainingSlots} more image${remainingSlots === 1 ? '' : 's'}. Maximum 4 images allowed.`,
        variant: "destructive"
      });
      return;
    }

    // Validate all files first
    const validFiles: File[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      
      // Validate file type
      if (!file.type.startsWith('image/')) {
        toast({
          title: "Invalid file type",
          description: `"${file.name}" is not an image file`,
          variant: "destructive"
        });
        continue;
      }

      // Validate file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: `"${file.name}" exceeds 10MB limit`,
          variant: "destructive"
        });
        continue;
      }

      validFiles.push(file);
    }

    if (validFiles.length === 0) return;

    setIsUploading(true);

    try {
      // Upload files one by one to maintain order and handle errors individually
      let successCount = 0;
      let updatedImages = [...customImages];

      for (const file of validFiles) {
        const formData = new FormData();
        formData.append('image', file);

        try {
          const endpoint = `/api/briefs/${briefId}/custom-images`;
          
          const response = await fetch(endpoint, {
            method: 'POST',
            credentials: 'include',
            body: formData
          });

          if (!response.ok) {
            const error = await response.json();
            // Handle authentication errors specifically
            if (response.status === 401) {
              toast({
                title: "Please log in",
                description: "You need to be logged in to upload images. Click here to log in.",
                variant: "destructive",
                onClick: () => {
                  window.location.href = '/api/login';
                }
              });
              setIsUploading(false);
              return;
            }
            throw new Error(error.message || 'Failed to upload image');
          }

          const data = await response.json();
          updatedImages = data.customImages;
          successCount++;
        } catch (error: any) {
          console.error(`Upload error for ${file.name}:`, error);
          toast({
            title: "Upload failed",
            description: `Failed to upload "${file.name}": ${error.message}`,
            variant: "destructive"
          });
        }
      }

      // Update the images after all uploads
      onImagesUpdate(updatedImages);
      
      if (successCount > 0) {
        toast({
          title: "Images uploaded",
          description: `Successfully uploaded ${successCount} image${successCount === 1 ? '' : 's'}`,
        });
      }
    } catch (error: any) {
      console.error('Upload error:', error);
      toast({
        title: "Upload failed",
        description: error.message || "Failed to upload images",
        variant: "destructive"
      });
    } finally {
      setIsUploading(false);
      // Reset the input
      if (event.target) {
        event.target.value = '';
      }
    }
  };

  const handleImageDelete = async (imageUrl: string) => {
    setIsDeleting(imageUrl);
    
    try {
      const endpoint = `/api/briefs/${briefId}/custom-images`;
      
      const response = await fetch(endpoint, {
        method: 'DELETE',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageUrl })
      });

      if (!response.ok) {
        const error = await response.json();
        // Handle authentication errors specifically
        if (response.status === 401) {
          toast({
            title: "Please log in",
            description: "You need to be logged in to manage images. Click here to log in.",
            variant: "destructive",
            onClick: () => {
              window.location.href = '/api/login';
            }
          });
          return;
        }
        throw new Error(error.message || 'Failed to delete image');
      }

      const data = await response.json();
      onImagesUpdate(data.customImages);
      
      toast({
        title: "Image removed",
        description: "Custom image has been removed"
      });
    } catch (error: any) {
      console.error('Delete error:', error);
      toast({
        title: "Delete failed",
        description: error.message || "Failed to delete image",
        variant: "destructive"
      });
    } finally {
      setIsDeleting(null);
    }
  };

  if (isSharedView) {
    // Show custom images in read-only mode for shared views
    if (customImages.length === 0) return null;
    
    return (
      <div className="mb-8">
        <Card className="keplo-card p-6">
          <h3 className="text-lg font-semibold text-white mb-4">Custom Reference Images</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {customImages.map((imageUrl, index) => (
              <div key={imageUrl} className="relative group">
                <div className="aspect-square rounded-lg overflow-hidden border border-keplo-accent/30">
                  <img
                    src={imageUrl}
                    alt={`Custom reference ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="mb-8">
      <Card className="keplo-card p-6">
        <div className="mb-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-lg font-semibold text-white">Custom Reference Images</h3>
              <p className="text-sm text-on-surface-variant mt-1">
                Upload up to 4 custom images for reference ({customImages.length}/4)
              </p>
              <p className="text-xs text-muted-foreground mt-2">
                These images will be automatically sent as references for AI generation
              </p>
            </div>
            {customImages.length < 4 && (
              <div className="relative flex-shrink-0 ml-4">
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImageUpload}
                  disabled={isUploading}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  id="custom-image-upload"
                />
                <Button
                  variant="outline"
                  size="sm"
                  disabled={isUploading}
                  className="flex items-center gap-2"
                  onClick={() => document.getElementById('custom-image-upload')?.click()}
                >
                  {isUploading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4" />
                      Upload Images
                    </>
                  )}
                </Button>
              </div>
            )}
          </div>
          
          <div className="p-3 bg-keplo-accent/10 border border-keplo-accent/30 rounded-lg">
            <div className="flex items-start gap-2">
              <div className="flex-shrink-0 w-5 h-5 bg-keplo-accent rounded-full flex items-center justify-center mt-0.5">
                <span className="text-black text-xs font-bold">💡</span>
              </div>
              <div>
                <p className="text-sm text-keplo-accent font-medium">Pro Tip</p>
                <p className="text-xs text-keplo-accent mt-1">
                  Upload more reference images of your product for better, more consistent AI-generated results. 
                  Multiple angles and variations help the AI understand your product better.
                </p>
              </div>
            </div>
          </div>
        </div>

        {customImages.length === 0 ? (
          <div className="border-2 border-dashed border-keplo-accent/20 rounded-lg p-8 text-center">
            <ImageIcon className="w-12 h-12 text-keplo-accent/50 mx-auto mb-3" />
            <p className="text-on-surface-variant text-sm">
              No custom images uploaded yet
            </p>
            <p className="text-muted-foreground text-xs mt-2">
              Upload reference images to guide the AI generation
            </p>
            <p className="text-muted-foreground text-xs mt-1">
              You can select multiple images at once • Max 10MB per image
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {customImages.map((imageUrl, index) => (
              <div key={imageUrl} className="relative group">
                <div className="aspect-square rounded-lg overflow-hidden border-2 border-keplo-accent/30 hover:border-keplo-accent/60 transition-all">
                  <img
                    src={imageUrl}
                    alt={`Custom reference ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                </div>
                {!isSharedView && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setImageToDelete(imageUrl);
                    }}
                    disabled={isDeleting === imageUrl}
                    className="absolute -top-2 -right-2 bg-red-500 hover:bg-red-600 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                    title="Remove image"
                  >
                    {isDeleting === imageUrl ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <X className="w-4 h-4" />
                    )}
                  </button>
                )}
              </div>
            ))}
            
            {/* Add more images placeholder */}
            {customImages.length < 4 && (
              <div className="relative">
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImageUpload}
                  disabled={isUploading}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  id="custom-image-add"
                />
                <div 
                  className="aspect-square rounded-lg border-2 border-dashed border-keplo-accent/30 hover:border-keplo-accent/60 transition-colors flex items-center justify-center cursor-pointer bg-black/20"
                  onClick={() => document.getElementById('custom-image-add')?.click()}
                >
                  {isUploading ? (
                    <Loader2 className="w-6 h-6 text-keplo-accent/50 animate-spin" />
                  ) : (
                    <div className="text-center">
                      <Upload className="w-6 h-6 text-keplo-accent/50 mx-auto mb-1" />
                      <span className="text-xs text-keplo-accent/50">Add</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </Card>

      <ConfirmDialog
        open={!!imageToDelete}
        onOpenChange={(open) => { if (!open) setImageToDelete(null); }}
        title="Are you sure you want to delete this image?"
        description="This cannot be undone."
        confirmLabel="Delete"
        cancelLabel="Cancel"
        variant="destructive"
        loading={!!isDeleting}
        onConfirm={async () => {
          if (imageToDelete) {
            const url = imageToDelete;
            setImageToDelete(null);
            await handleImageDelete(url);
          }
        }}
      />
    </div>
  );
}