import { useState, useCallback } from 'react';
import { Upload, Loader2, Image as ImageIcon, AlertTriangle } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { toast } from '@/hooks/use-toast';
import { queryClient } from '@/lib/queryClient';

interface ProductImageUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  briefId: number;
  productTitle: string;
  onImageUploaded: (imageUrl: string) => void;
}

export function ProductImageUploadModal({
  isOpen,
  onClose,
  briefId,
  productTitle,
  onImageUploaded,
}: ProductImageUploadModalProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const handleFileChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];

    if (!file.type.startsWith('image/')) {
      toast({
        title: 'Invalid file type',
        description: 'Please select an image file (JPG, PNG, etc.)',
        variant: 'destructive',
      });
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: 'File too large',
        description: 'Image must be less than 10MB',
        variant: 'destructive',
      });
      return;
    }

    setSelectedFile(file);
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
  }, []);

  const handleUploadAndContinue = async () => {
    if (!selectedFile) {
      toast({
        title: 'No image selected',
        description: 'Please select an image to upload',
        variant: 'destructive',
      });
      return;
    }

    setIsUploading(true);

    try {
      const userData = queryClient.getQueryData(["/api/auth/user"]) as any;
      const authHeaders: Record<string, string> = userData?.authToken 
        ? { 'Authorization': `Bearer ${userData.authToken}` }
        : {};

      const formData = new FormData();
      formData.append('image', selectedFile);

      const uploadResponse = await fetch(`/api/briefs/${briefId}/custom-images`, {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders,
        body: formData,
      });

      if (!uploadResponse.ok) {
        const error = await uploadResponse.json();
        throw new Error(error.message || 'Failed to upload image');
      }

      const uploadData = await uploadResponse.json();
      const uploadedUrls = uploadData.customImages || [];
      const newImageUrl = uploadedUrls[uploadedUrls.length - 1];

      if (!newImageUrl) {
        throw new Error('No image URL returned from upload');
      }

      const updateResponse = await fetch(`/api/briefs/${briefId}/product-image`, {
        method: 'PATCH',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(userData?.authToken ? { 'Authorization': `Bearer ${userData.authToken}` } : {})
        },
        body: JSON.stringify({ customProductImageUrl: newImageUrl }),
      });

      if (!updateResponse.ok) {
        const error = await updateResponse.json();
        throw new Error(error.message || 'Failed to save product image');
      }

      queryClient.invalidateQueries({ queryKey: ['/api/design-briefs', briefId] });

      toast({
        title: 'Product image uploaded',
        description: 'Your image has been saved. Continuing with generation...',
      });

      onImageUploaded(newImageUrl);
      handleClose();
    } catch (error: any) {
      console.error('Upload error:', error);
      toast({
        title: 'Upload failed',
        description: error.message || 'Failed to upload image',
        variant: 'destructive',
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleClose = () => {
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(null);
    setSelectedFile(null);
    onClose();
  };

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      const file = files[0];
      if (!file.type.startsWith('image/')) {
        toast({
          title: 'Invalid file type',
          description: 'Please drop an image file',
          variant: 'destructive',
        });
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        toast({
          title: 'File too large',
          description: 'Image must be less than 10MB',
          variant: 'destructive',
        });
        return;
      }
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  }, []);

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-keplo-accent" />
            Product Image Required
          </DialogTitle>
          <DialogDescription className="text-on-surface-variant">
            We couldn't find a product image for "{productTitle.slice(0, 50)}...". 
            Please upload the main product image to continue with AI generation.
          </DialogDescription>
        </DialogHeader>

        <div className="py-4">
          {previewUrl ? (
            <div className="space-y-4">
              <div className="aspect-square max-w-[200px] mx-auto rounded-lg overflow-hidden border-2 border-keplo-accent/50 bg-surface-base">
                <img
                  src={previewUrl}
                  alt="Product preview"
                  className="w-full h-full object-contain"
                  data-testid="img-product-preview"
                />
              </div>
              <p className="text-center text-sm text-on-surface-variant">
                {selectedFile?.name}
              </p>
              <Button
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => {
                  if (previewUrl.startsWith('blob:')) {
                    URL.revokeObjectURL(previewUrl);
                  }
                  setPreviewUrl(null);
                  setSelectedFile(null);
                }}
                data-testid="button-change-image"
              >
                Choose Different Image
              </Button>
            </div>
          ) : (
            <div
              className="border-2 border-dashed border-keplo-accent/30 rounded-lg p-8 text-center cursor-pointer hover:border-keplo-accent/50 transition-colors bg-black/20"
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onClick={() => document.getElementById('product-image-upload-input')?.click()}
              data-testid="dropzone-product-image"
            >
              <input
                type="file"
                id="product-image-upload-input"
                className="hidden"
                accept="image/*"
                onChange={handleFileChange}
                disabled={isUploading}
                data-testid="input-product-image"
              />
              <ImageIcon className="w-12 h-12 text-keplo-accent/50 mx-auto mb-3" />
              <p className="text-on-surface font-medium mb-1">
                Drop your product image here
              </p>
              <p className="text-sm text-muted-foreground">
                or click to browse
              </p>
              <p className="text-xs text-muted-foreground mt-2">
                JPG, PNG up to 10MB
              </p>
            </div>
          )}
        </div>

        <DialogFooter className="flex gap-2">
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={isUploading}
            data-testid="button-cancel-upload"
          >
            Cancel
          </Button>
          <Button
            onClick={handleUploadAndContinue}
            disabled={!selectedFile || isUploading}
            variant="accent"
            data-testid="button-upload-continue"
          >
            {isUploading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Uploading...
              </>
            ) : (
              <>
                <Upload className="w-4 h-4 mr-2" />
                Upload & Continue
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
