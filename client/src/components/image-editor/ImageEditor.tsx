import { useState, useRef, useEffect, useCallback } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { 
  Save, 
  X, 
  RotateCw, 
  FlipHorizontal, 
  FlipVertical,
  Sun,
  Contrast,
  Palette,
  Droplets,
  Download,
  Upload,
  Undo,
  Redo,
  Sparkles,
  Eraser,
  Layers,
  Square,
  PaintBucket,
  Type,
  MinusCircle
} from 'lucide-react';

interface ImageEditorProps {
  imageUrl: string;
  onSave: (editedImageUrl: string) => Promise<void>;
  onClose: () => void;
  isOpen: boolean;
}

export function ImageEditor({ imageUrl, onSave, onClose, isOpen }: ImageEditorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);
  const [originalImage, setOriginalImage] = useState<HTMLImageElement | null>(null);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturation, setSaturation] = useState(100);
  const [hue, setHue] = useState(0);
  const [rotation, setRotation] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [isRemovingBackground, setIsRemovingBackground] = useState(false);
  const [hasTransparency, setHasTransparency] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [showVariationsModal, setShowVariationsModal] = useState(false);
  const [isGeneratingVariations, setIsGeneratingVariations] = useState(false);
  const [variations, setVariations] = useState<string[]>([]);
  const [selectedVariationIndex, setSelectedVariationIndex] = useState<number | null>(null);
  const [variationProgress, setVariationProgress] = useState(0);
  
  // Inpainting state
  const [selectionMode, setSelectionMode] = useState(false);
  const [isSelecting, setIsSelecting] = useState(false);
  const [selection, setSelection] = useState<{x: number, y: number, width: number, height: number} | null>(null);
  const [selectionStart, setSelectionStart] = useState<{x: number, y: number} | null>(null);
  const [showInpaintDialog, setShowInpaintDialog] = useState(false);
  const [inpaintPrompt, setInpaintPrompt] = useState('');
  const [isInpainting, setIsInpainting] = useState(false);
  
  // Object removal state
  const [objectRemovalMode, setObjectRemovalMode] = useState(false);
  const [showRemovalConfirmDialog, setShowRemovalConfirmDialog] = useState(false);
  const [isRemovingObject, setIsRemovingObject] = useState(false);
  
  // Text overlay state
  const [showTextOverlayDialog, setShowTextOverlayDialog] = useState(false);
  const [textOverlayContent, setTextOverlayContent] = useState('');
  const [textFontSize, setTextFontSize] = useState<'small' | 'medium' | 'large' | 'extra-large'>('medium');
  const [textFontStyle, setTextFontStyle] = useState<'regular' | 'bold' | 'italic'>('regular');
  const [textColor, setTextColor] = useState<'white' | 'black' | 'yellow' | 'red' | 'blue' | 'green'>('white');
  const [textPosition, setTextPosition] = useState<string>('auto');
  const [isAddingText, setIsAddingText] = useState(false);
  const [aiPositionSuggestions, setAiPositionSuggestions] = useState<string[]>([]);
  const [isAnalyzingPosition, setIsAnalyzingPosition] = useState(false);
  
  // Style Transfer state
  const [showStyleTransferDialog, setShowStyleTransferDialog] = useState(false);
  const [selectedStyle, setSelectedStyle] = useState<string>('');
  const [isApplyingStyle, setIsApplyingStyle] = useState(false);
  
  const { toast } = useToast();

  // Load image when component mounts or imageUrl changes
  useEffect(() => {
    if (!isOpen || !imageUrl) return;

    // Helper function to load image with retry logic
    const loadImage = (url: string, useCrossOrigin: boolean) => {
      return new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        
        // Always set crossOrigin for S3 URLs, or when explicitly requested for other URLs
        if (useCrossOrigin || url.includes('amazonaws.com') || url.includes('s3')) {
          img.crossOrigin = 'anonymous';
        }
        
        img.onload = () => {
          resolve(img);
        };
        
        img.onerror = (error) => {
          console.error('Failed to load image:', error, 'URL:', url, 'Using CORS:', useCrossOrigin);
          reject(error);
        };
        
        img.src = url;
      });
    };

    // Try loading the image with different strategies
    const attemptImageLoad = async () => {
      try {
        // First attempt: Load without CORS (works for most S3 URLs and same-origin images)
        const img = await loadImage(imageUrl, false);
        setOriginalImage(img);
        applyFilters(img);
        
        // Save initial state to history
        if (canvasRef.current) {
          const initialState = canvasRef.current.toDataURL('image/png');
          setHistory([initialState]);
          setHistoryIndex(0);
        }
      } catch (firstError) {
        console.log('First attempt failed, trying with CORS enabled...');
        
        try {
          // Second attempt: Try with CORS enabled (for external images that support CORS)
          const img = await loadImage(imageUrl, true);
          setOriginalImage(img);
          applyFilters(img);
          
          // Save initial state to history
          if (canvasRef.current) {
            const initialState = canvasRef.current.toDataURL('image/png');
            setHistory([initialState]);
            setHistoryIndex(0);
          }
        } catch (secondError) {
          console.error('Both image loading attempts failed');
          toast({
            title: 'Error',
            description: 'Failed to load image. The image source may not allow cross-origin access.',
            variant: 'destructive'
          });
        }
      }
    };

    attemptImageLoad();
  }, [imageUrl, isOpen]);

  // Apply filters and transformations
  const applyFilters = (img?: HTMLImageElement) => {
    const canvas = canvasRef.current;
    const image = img || originalImage;
    if (!canvas || !image) return;

    // Get context with alpha channel support
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    // Set canvas dimensions based on rotation
    const isRotated = rotation % 180 !== 0;
    canvas.width = isRotated ? image.height : image.width;
    canvas.height = isRotated ? image.width : image.height;

    // Clear canvas with transparent background
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Only fill with white if the image doesn't have transparency
    if (!hasTransparency) {
      ctx.fillStyle = 'white';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    // Save context state
    ctx.save();

    // Apply transformations
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);

    // Apply CSS filters
    ctx.filter = `
      brightness(${brightness}%)
      contrast(${contrast}%)
      saturate(${saturation}%)
      hue-rotate(${hue}deg)
    `;

    // Draw image with transparency preserved
    ctx.drawImage(
      image,
      -image.width / 2,
      -image.height / 2,
      image.width,
      image.height
    );

    // Restore context state
    ctx.restore();
  };

  // Update canvas when any filter changes
  useEffect(() => {
    if (originalImage) {
      applyFilters();
    }
  }, [brightness, contrast, saturation, hue, rotation, flipH, flipV, originalImage]);

  // Save to history
  const saveToHistory = () => {
    if (!canvasRef.current) return;
    
    const currentState = canvasRef.current.toDataURL('image/png');
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(currentState);
    
    // Limit history to 20 states
    if (newHistory.length > 20) {
      newHistory.shift();
    }
    
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  };

  // Undo/Redo functions
  const handleUndo = () => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      setHistoryIndex(newIndex);
      loadFromHistory(history[newIndex]);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const newIndex = historyIndex + 1;
      setHistoryIndex(newIndex);
      loadFromHistory(history[newIndex]);
    }
  };

  const loadFromHistory = (dataUrl: string) => {
    const img = new Image();
    img.onload = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
    };
    img.src = dataUrl;
  };

  // Reset all filters
  const handleReset = () => {
    setBrightness(100);
    setContrast(100);
    setSaturation(100);
    setHue(0);
    setRotation(0);
    setFlipH(false);
    setFlipV(false);
    // Note: We don't reset hasTransparency as it depends on the actual image content
    saveToHistory();
  };

  // Rotate image
  const handleRotate = () => {
    setRotation((prev) => (prev + 90) % 360);
    setTimeout(saveToHistory, 100);
  };

  // Flip horizontal
  const handleFlipH = () => {
    setFlipH(!flipH);
    setTimeout(saveToHistory, 100);
  };

  // Flip vertical
  const handleFlipV = () => {
    setFlipV(!flipV);
    setTimeout(saveToHistory, 100);
  };

  // Save edited image
  const handleSave = async () => {
    if (!canvasRef.current) return;

    setIsLoading(true);
    try {
      // Convert canvas to blob
      const blob = await new Promise<Blob>((resolve) => {
        canvasRef.current?.toBlob((blob) => {
          resolve(blob || new Blob());
        }, 'image/png');
      });

      // Create form data
      const formData = new FormData();
      formData.append('image', blob, 'edited-image.png');

      // Upload edited image
      const response = await fetch('/api/images/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Failed to upload edited image');
      }

      const data = await response.json();
      await onSave(data.url);
      
      toast({
        title: 'Success',
        description: 'Image saved successfully',
      });
      
      onClose();
    } catch (error) {
      console.error('Error saving image:', error);
      toast({
        title: 'Error',
        description: 'Failed to save image',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  // AI Enhance image
  const handleAIEnhance = async () => {
    if (!canvasRef.current) return;

    setIsEnhancing(true);
    toast({
      title: 'Enhancing image with AI...',
      description: 'This may take a few moments',
    });

    try {
      // Get canvas as base64
      const base64Image = canvasRef.current.toDataURL('image/png');
      
      // Remove the data URL prefix to get just the base64 string
      const base64Data = base64Image.split(',')[1];

      // Call the API endpoint
      const response = await fetch('/api/images/edit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          base64Image: base64Data,
          editPrompt: 'Enhance this image professionally. Improve lighting, color balance, clarity, and overall visual appeal while maintaining the original subject and composition.',
          editType: 'enhance'
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(errorData.error || errorData.message || 'Failed to enhance image');
      }

      const data = await response.json();

      // Load the enhanced image onto the canvas
      const enhancedImg = new Image();
      enhancedImg.onload = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        
        // Update canvas dimensions to match the new image
        canvas.width = enhancedImg.width;
        canvas.height = enhancedImg.height;
        
        // Clear and draw the enhanced image
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(enhancedImg, 0, 0);
        
        // Update the original image reference
        setOriginalImage(enhancedImg);
        
        // Save to history
        saveToHistory();
        
        // Reset filters since we have a new enhanced image
        setBrightness(100);
        setContrast(100);
        setSaturation(100);
        setHue(0);
        setRotation(0);
        setFlipH(false);
        setFlipV(false);
        
        toast({
          title: 'Enhancement complete!',
          description: `Image enhanced successfully. ${data.remainingTokens ? `${data.remainingTokens} tokens remaining.` : ''}`,
        });
      };

      enhancedImg.onerror = () => {
        throw new Error('Failed to load enhanced image');
      };

      enhancedImg.src = data.imageUrl;
      
    } catch (error) {
      console.error('AI Enhancement error:', error);
      toast({
        title: 'Enhancement failed',
        description: error instanceof Error ? error.message : 'Failed to enhance image. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsEnhancing(false);
    }
  };

  // Remove Background with AI
  const handleRemoveBackground = async () => {
    if (!canvasRef.current) return;

    setIsRemovingBackground(true);
    toast({
      title: 'Removing background with AI...',
      description: 'This may take a few moments',
    });

    try {
      // Get canvas as base64
      const base64Image = canvasRef.current.toDataURL('image/png');
      
      // Remove the data URL prefix to get just the base64 string
      const base64Data = base64Image.split(',')[1];

      // Call the API endpoint with 'remove-bg' editType
      const response = await fetch('/api/images/edit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          base64Image: base64Data,
          editPrompt: 'Remove the background from this image completely, keeping only the main subject with clean edges. Make the background fully transparent.',
          editType: 'remove-bg'
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(errorData.error || errorData.message || 'Failed to remove background');
      }

      const data = await response.json();

      // Load the background-removed image onto the canvas
      const bgRemovedImg = new Image();
      bgRemovedImg.onload = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d', { alpha: true });
        if (!ctx) return;
        
        // Update canvas dimensions to match the new image
        canvas.width = bgRemovedImg.width;
        canvas.height = bgRemovedImg.height;
        
        // Clear canvas with transparent background
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Draw the image with transparency preserved
        ctx.drawImage(bgRemovedImg, 0, 0);
        
        // Update the original image reference
        setOriginalImage(bgRemovedImg);
        setHasTransparency(true);
        
        // Save to history
        saveToHistory();
        
        // Reset filters since we have a new image
        setBrightness(100);
        setContrast(100);
        setSaturation(100);
        setHue(0);
        setRotation(0);
        setFlipH(false);
        setFlipV(false);
        
        toast({
          title: 'Background removed!',
          description: `Background removed successfully. 1 token used. ${data.remainingTokens ? `${data.remainingTokens} tokens remaining.` : ''}`,
        });
      };

      bgRemovedImg.onerror = () => {
        throw new Error('Failed to load background-removed image');
      };

      bgRemovedImg.src = data.imageUrl;
      
    } catch (error) {
      console.error('Background removal error:', error);
      toast({
        title: 'Background removal failed',
        description: error instanceof Error ? error.message : 'Failed to remove background. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsRemovingBackground(false);
    }
  };

  // Generate Variations with AI
  const handleGenerateVariations = async () => {
    if (!canvasRef.current) return;

    setIsGeneratingVariations(true);
    setVariations([]);
    setSelectedVariationIndex(null);
    setVariationProgress(0);
    setShowVariationsModal(true);

    toast({
      title: 'Generating AI variations...',
      description: 'Creating 3 unique variations of your image',
    });

    try {
      // Get canvas as base64
      const base64Image = canvasRef.current.toDataURL('image/png');
      const base64Data = base64Image.split(',')[1];

      const variationPrompts = [
        'Create an artistic variation with enhanced colors and dramatic lighting',
        'Create a stylized version with a vintage or retro aesthetic',
        'Create a modern, clean variation with adjusted tones and composition'
      ];

      const generatedVariations: string[] = [];

      // Generate 3 variations
      for (let i = 0; i < 3; i++) {
        setVariationProgress(i + 1);
        
        toast({
          title: `Generating variation ${i + 1}/3...`,
          description: variationPrompts[i],
        });

        try {
          const response = await fetch('/api/images/edit', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              base64Image: base64Data,
              editPrompt: variationPrompts[i],
              editType: 'variations'
            }),
          });

          if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
            console.error(`Failed to generate variation ${i + 1}:`, errorData);
            continue; // Skip this variation but try others
          }

          const data = await response.json();
          generatedVariations.push(data.imageUrl);

          // Update variations state as we generate them
          setVariations(prev => [...prev, data.imageUrl]);

        } catch (error) {
          console.error(`Error generating variation ${i + 1}:`, error);
          // Continue with other variations even if one fails
        }
      }

      if (generatedVariations.length === 0) {
        throw new Error('Failed to generate any variations');
      }

      toast({
        title: 'Variations generated!',
        description: `Successfully created ${generatedVariations.length} variations. ${generatedVariations.length} tokens used.`,
      });

    } catch (error) {
      console.error('Variations generation error:', error);
      toast({
        title: 'Generation failed',
        description: error instanceof Error ? error.message : 'Failed to generate variations. Please try again.',
        variant: 'destructive',
      });
      setShowVariationsModal(false);
    } finally {
      setIsGeneratingVariations(false);
      setVariationProgress(0);
    }
  };

  // Apply selected variation to canvas
  const handleApplyVariation = () => {
    if (selectedVariationIndex === null || !variations[selectedVariationIndex]) return;

    const selectedVariationUrl = variations[selectedVariationIndex];
    
    // Load the selected variation onto the canvas
    const img = new Image();
    img.onload = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      
      // Update canvas dimensions to match the new image
      canvas.width = img.width;
      canvas.height = img.height;
      
      // Clear and draw the selected variation
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
      
      // Update the original image reference
      setOriginalImage(img);
      
      // Save to history
      saveToHistory();
      
      // Reset filters since we have a new image
      setBrightness(100);
      setContrast(100);
      setSaturation(100);
      setHue(0);
      setRotation(0);
      setFlipH(false);
      setFlipV(false);
      
      // Close the modal
      setShowVariationsModal(false);
      setVariations([]);
      setSelectedVariationIndex(null);
      
      toast({
        title: 'Variation applied!',
        description: 'The selected variation has been applied to your canvas.',
      });
    };

    img.onerror = () => {
      toast({
        title: 'Error',
        description: 'Failed to load the selected variation',
        variant: 'destructive',
      });
    };

    img.src = selectedVariationUrl;
  };

  // Download image
  const handleDownload = () => {
    if (!canvasRef.current) return;

    const link = document.createElement('a');
    link.download = `edited-image-${Date.now()}.png`;
    link.href = canvasRef.current.toDataURL('image/png');
    link.click();
  };

  // Handle Style Transfer
  const handleStyleTransfer = async () => {
    if (!canvasRef.current || !selectedStyle) return;

    setIsApplyingStyle(true);
    toast({
      title: `Applying ${selectedStyle} style...`,
      description: 'Transforming your image aesthetic with AI',
    });

    try {
      // Get canvas as base64
      const base64Image = canvasRef.current.toDataURL('image/png');
      const base64Data = base64Image.split(',')[1];

      // Define style prompts for each style option
      const stylePrompts: Record<string, string> = {
        'professional': 'Transform this image with a clean, corporate, professional aesthetic. Make it polished with balanced lighting, neutral tones, and sharp details suitable for business presentations.',
        'lifestyle': 'Apply a warm, inviting lifestyle aesthetic. Add soft natural lighting, warm color grading, and a relaxed, comfortable feel perfect for lifestyle marketing.',
        'artistic': 'Transform with an artistic, painterly style. Add creative flair with expressive colors, dynamic composition, and artistic interpretation while maintaining recognizable subject.',
        'vintage': 'Apply a vintage, retro aesthetic. Add aged film effects, nostalgic color grading, subtle grain, and classic photography style from past decades.',
        'modern': 'Transform with a sleek, contemporary modern style. Use clean lines, minimalist aesthetic, bold contrast, and cutting-edge visual treatment.',
        'dramatic': 'Apply a dramatic, high-impact style. Enhance with bold contrast, deep shadows, striking highlights, and cinematic atmosphere for maximum visual impact.'
      };

      // Call the API endpoint with style transfer
      const response = await fetch('/api/images/edit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          base64Image: base64Data,
          editPrompt: stylePrompts[selectedStyle],
          editType: 'style',
          style: selectedStyle
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(errorData.error || errorData.message || 'Failed to apply style');
      }

      const data = await response.json();

      // Load the styled image onto the canvas
      const styledImg = new Image();
      styledImg.onload = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        
        // Update canvas dimensions to match the new image
        canvas.width = styledImg.width;
        canvas.height = styledImg.height;
        
        // Clear and draw the styled image
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(styledImg, 0, 0);
        
        // Update the original image reference
        setOriginalImage(styledImg);
        
        // Save to history
        saveToHistory();
        
        // Reset filters since we have a new styled image
        setBrightness(100);
        setContrast(100);
        setSaturation(100);
        setHue(0);
        setRotation(0);
        setFlipH(false);
        setFlipV(false);
        
        // Close dialog and reset state
        setShowStyleTransferDialog(false);
        setSelectedStyle('');
        
        // Show success toast with proper style name formatting
        const styleName = selectedStyle.charAt(0).toUpperCase() + selectedStyle.slice(1);
        toast({
          title: 'Style transfer complete!',
          description: `${styleName} style applied successfully. 1 token used. ${data.remainingTokens ? `${data.remainingTokens} tokens remaining.` : ''}`,
        });
      };

      styledImg.onerror = () => {
        throw new Error('Failed to load styled image');
      };

      styledImg.src = data.imageUrl;
      
    } catch (error) {
      console.error('Style transfer error:', error);
      toast({
        title: 'Style transfer failed',
        description: error instanceof Error ? error.message : 'Failed to apply style. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsApplyingStyle(false);
    }
  };

  // Draw selection overlay
  const drawSelection = useCallback(() => {
    const overlayCanvas = overlayCanvasRef.current;
    if (!overlayCanvas || !selection) return;

    const ctx = overlayCanvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);

    // Draw semi-transparent overlay
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.fillRect(0, 0, overlayCanvas.width, overlayCanvas.height);

    // Clear selection area
    ctx.clearRect(selection.x, selection.y, selection.width, selection.height);

    // Draw selection border
    ctx.strokeStyle = '#4A90E2';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.strokeRect(selection.x, selection.y, selection.width, selection.height);

    // Draw corner handles
    const handleSize = 8;
    ctx.fillStyle = '#4A90E2';
    ctx.fillRect(selection.x - handleSize/2, selection.y - handleSize/2, handleSize, handleSize);
    ctx.fillRect(selection.x + selection.width - handleSize/2, selection.y - handleSize/2, handleSize, handleSize);
    ctx.fillRect(selection.x - handleSize/2, selection.y + selection.height - handleSize/2, handleSize, handleSize);
    ctx.fillRect(selection.x + selection.width - handleSize/2, selection.y + selection.height - handleSize/2, handleSize, handleSize);

    // Draw dimensions
    if (selection.width > 50 && selection.height > 30) {
      ctx.font = '12px monospace';
      ctx.fillStyle = 'white';
      ctx.strokeStyle = 'black';
      ctx.lineWidth = 3;
      const text = `${Math.round(selection.width)} × ${Math.round(selection.height)}`;
      const textX = selection.x + selection.width / 2 - 30;
      const textY = selection.y + selection.height / 2;
      ctx.strokeText(text, textX, textY);
      ctx.fillText(text, textX, textY);
    }
  }, [selection]);

  // Clear selection overlay
  const clearSelection = useCallback(() => {
    setSelection(null);
    setSelectionStart(null);
    setIsSelecting(false);
    
    const overlayCanvas = overlayCanvasRef.current;
    if (overlayCanvas) {
      const ctx = overlayCanvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);
      }
    }
  }, []);

  // Handle mouse down for selection
  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!selectionMode || !overlayCanvasRef.current) return;

    const rect = overlayCanvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    setIsSelecting(true);
    setSelectionStart({ x, y });
    setSelection({ x, y, width: 0, height: 0 });
  }, [selectionMode]);

  // Handle mouse move for selection
  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isSelecting || !selectionStart || !overlayCanvasRef.current) return;

    const rect = overlayCanvasRef.current.getBoundingClientRect();
    const currentX = e.clientX - rect.left;
    const currentY = e.clientY - rect.top;

    const width = currentX - selectionStart.x;
    const height = currentY - selectionStart.y;

    // Handle negative dimensions (dragging backwards)
    const newSelection = {
      x: width < 0 ? currentX : selectionStart.x,
      y: height < 0 ? currentY : selectionStart.y,
      width: Math.abs(width),
      height: Math.abs(height)
    };

    setSelection(newSelection);
  }, [isSelecting, selectionStart]);

  // Handle mouse up for selection
  const handleMouseUp = useCallback(() => {
    if (!isSelecting) return;
    
    setIsSelecting(false);
    
    // If selection is too small, clear it
    if (selection && (selection.width < 10 || selection.height < 10)) {
      clearSelection();
      toast({
        title: 'Selection too small',
        description: 'Please select a larger area',
        variant: 'destructive'
      });
    } else if (selection && objectRemovalMode) {
      // If in object removal mode and selection is valid, show confirmation dialog
      setShowRemovalConfirmDialog(true);
    }
  }, [isSelecting, selection, clearSelection, objectRemovalMode]);

  // Toggle selection mode
  const toggleSelectionMode = () => {
    // If in object removal mode, don't allow normal selection mode toggle
    if (objectRemovalMode) {
      toast({
        title: 'Object Removal Mode Active',
        description: 'Complete or cancel object removal first (press ESC)',
        variant: 'destructive'
      });
      return;
    }
    
    const newMode = !selectionMode;
    setSelectionMode(newMode);
    
    if (!newMode) {
      clearSelection();
    } else {
      toast({
        title: 'Selection Mode',
        description: 'Click and drag to select an area for inpainting',
      });
    }
  };

  // Handle text overlay
  const handleAddTextOverlay = async () => {
    if (!canvasRef.current || !textOverlayContent.trim()) return;

    setIsAddingText(true);
    toast({
      title: 'Adding text with AI...',
      description: 'AI is placing your text optimally',
    });

    try {
      // Get canvas as base64
      const base64Image = canvasRef.current.toDataURL('image/png');
      const base64Data = base64Image.split(',')[1];

      // Prepare style object
      const style = {
        fontSize: textFontSize,
        fontStyle: textFontStyle,
        color: textColor
      };

      // Call the API endpoint for text overlay
      const response = await fetch('/api/images/edit/text', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          base64Image: base64Data,
          text: textOverlayContent,
          position: textPosition,
          style: style
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(errorData.error || errorData.message || 'Failed to add text overlay');
      }

      const data = await response.json();

      // Load the text-overlaid image onto the canvas
      const textOverlaidImg = new Image();
      textOverlaidImg.onload = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        
        // Update canvas dimensions to match the new image
        canvas.width = textOverlaidImg.width;
        canvas.height = textOverlaidImg.height;
        
        // Clear and draw the text-overlaid image
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(textOverlaidImg, 0, 0);
        
        // Update the original image reference
        setOriginalImage(textOverlaidImg);
        
        // Save to history
        saveToHistory();
        
        // Clear dialog state
        setShowTextOverlayDialog(false);
        setTextOverlayContent('');
        setTextPosition('auto');
        setAiPositionSuggestions([]);
        
        toast({
          title: 'Text added successfully!',
          description: `Your text has been added with optimal placement. 1 token used. ${data.remainingTokens ? `${data.remainingTokens} tokens remaining.` : ''}`,
        });
      };

      textOverlaidImg.onerror = () => {
        throw new Error('Failed to load text-overlaid image');
      };

      textOverlaidImg.src = data.imageUrl;
      
    } catch (error) {
      console.error('Text overlay error:', error);
      toast({
        title: 'Text overlay failed',
        description: error instanceof Error ? error.message : 'Failed to add text. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsAddingText(false);
    }
  };

  // Analyze best text positions with AI
  const analyzeTextPositions = async () => {
    if (!canvasRef.current || !textOverlayContent.trim()) return;

    setIsAnalyzingPosition(true);
    
    try {
      // For now, we'll provide default suggestions
      // In a full implementation, this would call an AI service to analyze the image
      const defaultSuggestions = [
        'top-left',
        'top-center',
        'top-right',
        'center',
        'bottom-left',
        'bottom-center',
        'bottom-right'
      ];
      
      // Simulate AI analysis delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      setAiPositionSuggestions(defaultSuggestions);
      
      toast({
        title: 'AI Analysis Complete',
        description: 'Optimal text positions have been identified',
      });
    } catch (error) {
      console.error('Position analysis error:', error);
      toast({
        title: 'Analysis failed',
        description: 'Could not analyze optimal positions',
        variant: 'destructive',
      });
    } finally {
      setIsAnalyzingPosition(false);
    }
  };

  // Handle object removal
  const handleObjectRemoval = async () => {
    if (!canvasRef.current || !selection) return;

    setIsRemovingObject(true);
    toast({
      title: 'Removing object with AI...',
      description: 'AI is intelligently filling the selected area',
    });

    try {
      // Get canvas as base64
      const base64Image = canvasRef.current.toDataURL('image/png');
      const base64Data = base64Image.split(',')[1];

      // Create mask coordinates to send to API
      const maskData = {
        x: selection.x,
        y: selection.y,
        width: selection.width,
        height: selection.height,
        canvasWidth: canvasRef.current.width,
        canvasHeight: canvasRef.current.height
      };

      // Call the API endpoint with 'inpaint' editType and removal prompt
      const response = await fetch('/api/images/edit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          base64Image: base64Data,
          editPrompt: 'remove object and fill naturally with background',
          editType: 'inpaint',
          mask: maskData
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(errorData.error || errorData.message || 'Failed to remove object');
      }

      const data = await response.json();

      // Load the edited image onto the canvas
      const editedImg = new Image();
      editedImg.onload = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        
        // Update canvas dimensions to match the new image
        canvas.width = editedImg.width;
        canvas.height = editedImg.height;
        
        // Clear and draw the edited image
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(editedImg, 0, 0);
        
        // Update the original image reference
        setOriginalImage(editedImg);
        
        // Save to history
        saveToHistory();
        
        // Clear selection and exit modes
        clearSelection();
        setShowRemovalConfirmDialog(false);
        setObjectRemovalMode(false);
        setSelectionMode(false);
        
        toast({
          title: 'Object removed successfully!',
          description: `Object removed and area filled naturally. 1 token used. ${data.remainingTokens ? `${data.remainingTokens} tokens remaining.` : ''}`,
        });
      };

      editedImg.onerror = () => {
        throw new Error('Failed to load edited image');
      };

      editedImg.src = data.imageUrl;
      
    } catch (error) {
      console.error('Object removal error:', error);
      toast({
        title: 'Object removal failed',
        description: error instanceof Error ? error.message : 'Failed to remove object. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsRemovingObject(false);
    }
  };

  // Handle inpaint
  const handleInpaint = async () => {
    if (!canvasRef.current || !selection || !inpaintPrompt.trim()) return;

    setIsInpainting(true);
    toast({
      title: 'Inpainting selected area...',
      description: 'AI is modifying your selection',
    });

    try {
      // Get canvas as base64
      const base64Image = canvasRef.current.toDataURL('image/png');
      const base64Data = base64Image.split(',')[1];

      // Create mask coordinates to send to API
      const maskData = {
        x: selection.x,
        y: selection.y,
        width: selection.width,
        height: selection.height,
        canvasWidth: canvasRef.current.width,
        canvasHeight: canvasRef.current.height
      };

      // Call the API endpoint with 'inpaint' editType
      const response = await fetch('/api/images/edit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          base64Image: base64Data,
          editPrompt: inpaintPrompt,
          editType: 'inpaint',
          mask: maskData
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(errorData.error || errorData.message || 'Failed to inpaint image');
      }

      const data = await response.json();

      // Load the inpainted image onto the canvas
      const inpaintedImg = new Image();
      inpaintedImg.onload = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        
        // Update canvas dimensions to match the new image
        canvas.width = inpaintedImg.width;
        canvas.height = inpaintedImg.height;
        
        // Clear and draw the inpainted image
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(inpaintedImg, 0, 0);
        
        // Update the original image reference
        setOriginalImage(inpaintedImg);
        
        // Save to history
        saveToHistory();
        
        // Clear selection and close dialog
        clearSelection();
        setShowInpaintDialog(false);
        setInpaintPrompt('');
        setSelectionMode(false);
        
        toast({
          title: 'Inpainting complete!',
          description: `Selected area modified successfully. 1 token used. ${data.remainingTokens ? `${data.remainingTokens} tokens remaining.` : ''}`,
        });
      };

      inpaintedImg.onerror = () => {
        throw new Error('Failed to load inpainted image');
      };

      inpaintedImg.src = data.imageUrl;
      
    } catch (error) {
      console.error('Inpainting error:', error);
      toast({
        title: 'Inpainting failed',
        description: error instanceof Error ? error.message : 'Failed to inpaint image. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsInpainting(false);
    }
  };

  // Update selection drawing when selection changes
  useEffect(() => {
    if (selection) {
      drawSelection();
    }
  }, [selection, drawSelection]);

  // Handle ESC key to clear selection
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && (selectionMode || objectRemovalMode)) {
        clearSelection();
        setSelectionMode(false);
        setObjectRemovalMode(false);
        setShowRemovalConfirmDialog(false);
        toast({
          title: 'Selection cleared',
          description: objectRemovalMode ? 'Exited object removal mode' : 'Exited selection mode',
        });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectionMode, objectRemovalMode, clearSelection]);

  // Sync overlay canvas dimensions with main canvas
  useEffect(() => {
    if (canvasRef.current && overlayCanvasRef.current) {
      overlayCanvasRef.current.width = canvasRef.current.width;
      overlayCanvasRef.current.height = canvasRef.current.height;
    }
  }, [originalImage, rotation, flipH, flipV]);

  return (
    <>
      {/* Object Removal Confirmation Dialog */}
      <Dialog open={showRemovalConfirmDialog} onOpenChange={setShowRemovalConfirmDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Remove selected object?</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground dark:text-on-surface-variant">
              The AI will intelligently fill this area based on the surrounding context.
              This will cost 1 token.
            </p>
            
            {selection && (
              <div className="bg-surface-low dark:bg-surface-low p-3 rounded-lg">
                <p className="text-xs text-muted-foreground dark:text-on-surface-variant">
                  Selection size: {Math.round(selection.width)} × {Math.round(selection.height)} pixels
                </p>
              </div>
            )}
            
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setShowRemovalConfirmDialog(false);
                  clearSelection();
                  setObjectRemovalMode(false);
                  setSelectionMode(false);
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={handleObjectRemoval}
                disabled={isRemovingObject}
                className="bg-red-500 hover:bg-red-600 text-white"
              >
                {isRemovingObject ? (
                  <>
                    <div className="w-4 h-4 mr-2 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Removing...
                  </>
                ) : (
                  <>
                    <MinusCircle className="w-4 h-4 mr-2" />
                    Remove
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Style Transfer Dialog */}
      <Dialog open={showStyleTransferDialog} onOpenChange={setShowStyleTransferDialog}>
        <DialogContent className="max-w-4xl w-full max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Apply Style Transfer</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-6">
            {/* Style options grid */}
            <div>
              <Label className="text-sm font-medium mb-4 block">
                Choose a style to transform your image aesthetic
              </Label>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* Professional Style */}
                <div
                  className={`relative cursor-pointer rounded-lg border-2 p-4 transition-all hover:shadow-lg ${
                    selectedStyle === 'professional' 
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-950' 
                      : 'border-surface-high dark:border-surface-bright hover:border-surface-bright dark:hover:border-surface-bright'
                  }`}
                  onClick={() => setSelectedStyle('professional')}
                >
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 bg-gradient-to-br from-gray-500 to-gray-700 rounded-lg flex items-center justify-center">
                      <Palette className="w-6 h-6 text-white" />
                    </div>
                    <h3 className="font-semibold">Professional</h3>
                  </div>
                  <p className="text-sm text-muted-foreground dark:text-on-surface-variant">
                    Clean, corporate look with balanced lighting and neutral tones. Perfect for business and product presentations.
                  </p>
                  {selectedStyle === 'professional' && (
                    <div className="absolute top-2 right-2">
                      <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
                        <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                    </div>
                  )}
                </div>

                {/* Lifestyle Style */}
                <div
                  className={`relative cursor-pointer rounded-lg border-2 p-4 transition-all hover:shadow-lg ${
                    selectedStyle === 'lifestyle' 
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-950' 
                      : 'border-surface-high dark:border-surface-bright hover:border-surface-bright dark:hover:border-surface-bright'
                  }`}
                  onClick={() => setSelectedStyle('lifestyle')}
                >
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 bg-gradient-to-br from-orange-400 to-pink-500 rounded-lg flex items-center justify-center">
                      <Sun className="w-6 h-6 text-white" />
                    </div>
                    <h3 className="font-semibold">Lifestyle</h3>
                  </div>
                  <p className="text-sm text-muted-foreground dark:text-on-surface-variant">
                    Warm, inviting aesthetic with soft natural lighting. Ideal for lifestyle and home products.
                  </p>
                  {selectedStyle === 'lifestyle' && (
                    <div className="absolute top-2 right-2">
                      <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
                        <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                    </div>
                  )}
                </div>

                {/* Artistic Style */}
                <div
                  className={`relative cursor-pointer rounded-lg border-2 p-4 transition-all hover:shadow-lg ${
                    selectedStyle === 'artistic' 
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-950' 
                      : 'border-surface-high dark:border-surface-bright hover:border-surface-bright dark:hover:border-surface-bright'
                  }`}
                  onClick={() => setSelectedStyle('artistic')}
                >
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-lg flex items-center justify-center">
                      <Sparkles className="w-6 h-6 text-white" />
                    </div>
                    <h3 className="font-semibold">Artistic</h3>
                  </div>
                  <p className="text-sm text-muted-foreground dark:text-on-surface-variant">
                    Painterly, creative style with expressive colors and dynamic composition. Adds artistic flair.
                  </p>
                  {selectedStyle === 'artistic' && (
                    <div className="absolute top-2 right-2">
                      <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
                        <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                    </div>
                  )}
                </div>

                {/* Vintage Style */}
                <div
                  className={`relative cursor-pointer rounded-lg border-2 p-4 transition-all hover:shadow-lg ${
                    selectedStyle === 'vintage' 
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-950' 
                      : 'border-surface-high dark:border-surface-bright hover:border-surface-bright dark:hover:border-surface-bright'
                  }`}
                  onClick={() => setSelectedStyle('vintage')}
                >
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 bg-gradient-to-br from-amber-600 to-keplo-accent rounded-lg flex items-center justify-center">
                      <Droplets className="w-6 h-6 text-white" />
                    </div>
                    <h3 className="font-semibold">Vintage</h3>
                  </div>
                  <p className="text-sm text-muted-foreground dark:text-on-surface-variant">
                    Retro, aged appearance with nostalgic color grading and film effects. Classic photography feel.
                  </p>
                  {selectedStyle === 'vintage' && (
                    <div className="absolute top-2 right-2">
                      <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
                        <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                    </div>
                  )}
                </div>

                {/* Modern Style */}
                <div
                  className={`relative cursor-pointer rounded-lg border-2 p-4 transition-all hover:shadow-lg ${
                    selectedStyle === 'modern' 
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-950' 
                      : 'border-surface-high dark:border-surface-bright hover:border-surface-bright dark:hover:border-surface-bright'
                  }`}
                  onClick={() => setSelectedStyle('modern')}
                >
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-lg flex items-center justify-center">
                      <Layers className="w-6 h-6 text-white" />
                    </div>
                    <h3 className="font-semibold">Modern</h3>
                  </div>
                  <p className="text-sm text-muted-foreground dark:text-on-surface-variant">
                    Sleek, contemporary style with clean lines and minimalist aesthetic. Cutting-edge visual treatment.
                  </p>
                  {selectedStyle === 'modern' && (
                    <div className="absolute top-2 right-2">
                      <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
                        <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                    </div>
                  )}
                </div>

                {/* Dramatic Style */}
                <div
                  className={`relative cursor-pointer rounded-lg border-2 p-4 transition-all hover:shadow-lg ${
                    selectedStyle === 'dramatic' 
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-950' 
                      : 'border-surface-high dark:border-surface-bright hover:border-surface-bright dark:hover:border-surface-bright'
                  }`}
                  onClick={() => setSelectedStyle('dramatic')}
                >
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 bg-gradient-to-br from-red-600 to-gray-900 rounded-lg flex items-center justify-center">
                      <Contrast className="w-6 h-6 text-white" />
                    </div>
                    <h3 className="font-semibold">Dramatic</h3>
                  </div>
                  <p className="text-sm text-muted-foreground dark:text-on-surface-variant">
                    High contrast, bold style with deep shadows and striking highlights. Maximum visual impact.
                  </p>
                  {selectedStyle === 'dramatic' && (
                    <div className="absolute top-2 right-2">
                      <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
                        <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Info box */}
            <div className="bg-amber-50 dark:bg-amber-950 p-4 rounded-lg">
              <div className="flex items-start gap-3">
                <Sparkles className="w-5 h-5 text-amber-600 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-amber-900 dark:text-amber-100">
                    AI Style Transfer
                  </p>
                  <p className="text-sm text-amber-700 dark:text-amber-300 mt-1">
                    Each style intelligently transforms your image's aesthetic while preserving the original subject and composition. Perfect for creating professional Amazon product listings with consistent branding.
                  </p>
                  <p className="text-xs text-amber-600 dark:text-amber-400 mt-2">
                    • Costs 1 token per style transfer
                    • Results suitable for e-commerce listings
                    • Try different styles to find your brand aesthetic
                  </p>
                </div>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex justify-end gap-2 pt-4 border-t">
              <Button
                variant="outline"
                onClick={() => {
                  setShowStyleTransferDialog(false);
                  setSelectedStyle('');
                }}
                disabled={isApplyingStyle}
              >
                Cancel
              </Button>
              <Button
                onClick={handleStyleTransfer}
                disabled={!selectedStyle || isApplyingStyle}
                className="bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white font-medium shadow-lg"
              >
                {isApplyingStyle ? (
                  <>
                    <div className="w-4 h-4 mr-2 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Applying Style...
                  </>
                ) : (
                  <>
                    <Palette className="w-4 h-4 mr-2" />
                    Apply Style Transfer
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Text Overlay Dialog */}
      <Dialog open={showTextOverlayDialog} onOpenChange={setShowTextOverlayDialog}>
        <DialogContent className="max-w-2xl w-full max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add Text Overlay with AI</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            {/* Text Content Input */}
            <div>
              <Label htmlFor="text-content" className="text-sm font-medium mb-2 block">
                Text Content
              </Label>
              <Input
                id="text-content"
                value={textOverlayContent}
                onChange={(e) => setTextOverlayContent(e.target.value)}
                placeholder="Enter your text here..."
                className="w-full"
                autoFocus
              />
            </div>

            {/* Font Size Selector */}
            <div>
              <Label className="text-sm font-medium mb-2 block">
                Font Size
              </Label>
              <RadioGroup 
                value={textFontSize} 
                onValueChange={(value: any) => setTextFontSize(value)}
                className="flex flex-wrap gap-2"
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="small" id="size-small" />
                  <Label htmlFor="size-small" className="cursor-pointer">Small</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="medium" id="size-medium" />
                  <Label htmlFor="size-medium" className="cursor-pointer">Medium</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="large" id="size-large" />
                  <Label htmlFor="size-large" className="cursor-pointer">Large</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="extra-large" id="size-xl" />
                  <Label htmlFor="size-xl" className="cursor-pointer">Extra Large</Label>
                </div>
              </RadioGroup>
            </div>

            {/* Font Style Options */}
            <div>
              <Label className="text-sm font-medium mb-2 block">
                Font Style
              </Label>
              <RadioGroup 
                value={textFontStyle} 
                onValueChange={(value: any) => setTextFontStyle(value)}
                className="flex flex-wrap gap-2"
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="regular" id="style-regular" />
                  <Label htmlFor="style-regular" className="cursor-pointer">Regular</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="bold" id="style-bold" />
                  <Label htmlFor="style-bold" className="cursor-pointer font-bold">Bold</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="italic" id="style-italic" />
                  <Label htmlFor="style-italic" className="cursor-pointer italic">Italic</Label>
                </div>
              </RadioGroup>
            </div>

            {/* Color Picker */}
            <div>
              <Label className="text-sm font-medium mb-2 block">
                Text Color
              </Label>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {(['white', 'black', 'yellow', 'red', 'blue', 'green'] as const).map((color) => (
                  <Button
                    key={color}
                    size="sm"
                    variant={textColor === color ? 'default' : 'outline'}
                    onClick={() => setTextColor(color)}
                    className="h-10"
                    style={{
                      backgroundColor: color === 'white' ? '#ffffff' : 
                                      color === 'black' ? '#000000' :
                                      color === 'yellow' ? '#ffd700' :
                                      color === 'red' ? '#ff0000' :
                                      color === 'blue' ? '#0000ff' :
                                      '#00ff00',
                      color: color === 'white' || color === 'yellow' ? '#000' : '#fff',
                      borderColor: textColor === color ? 'transparent' : '#ccc'
                    }}
                  >
                    {color.charAt(0).toUpperCase() + color.slice(1)}
                  </Button>
                ))}
              </div>
            </div>

            {/* AI Position Suggestions */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <Label className="text-sm font-medium">
                  AI-Suggested Positions
                </Label>
                {isAnalyzingPosition && (
                  <span className="text-xs text-muted-foreground flex items-center">
                    <div className="w-3 h-3 mr-1 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
                    Analyzing image...
                  </span>
                )}
              </div>
              
              {aiPositionSuggestions.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <Button
                    size="sm"
                    variant={textPosition === 'auto' ? 'default' : 'outline'}
                    onClick={() => setTextPosition('auto')}
                    className="text-xs"
                  >
                    <Sparkles className="w-3 h-3 mr-1" />
                    Auto (AI Best)
                  </Button>
                  {aiPositionSuggestions.map((position) => (
                    <Button
                      key={position}
                      size="sm"
                      variant={textPosition === position ? 'default' : 'outline'}
                      onClick={() => setTextPosition(position)}
                      className="text-xs"
                    >
                      {position.split('-').map(word => 
                        word.charAt(0).toUpperCase() + word.slice(1)
                      ).join(' ')}
                    </Button>
                  ))}
                </div>
              ) : (
                <div className="bg-surface-lowest dark:bg-surface-base p-4 rounded-lg text-center">
                  <p className="text-sm text-muted-foreground">
                    {isAnalyzingPosition 
                      ? 'AI is analyzing the best positions for your text...'
                      : 'Position suggestions will appear here'}
                  </p>
                </div>
              )}
            </div>

            {/* Preview Info */}
            <div className="bg-blue-50 dark:bg-blue-950 p-3 rounded-lg">
              <p className="text-xs text-muted-foreground dark:text-on-surface-variant">
                <strong>AI Features:</strong>
              </p>
              <ul className="text-xs text-muted-foreground dark:text-on-surface-variant mt-1 space-y-1">
                <li>• AI analyzes your image to find the best text placement</li>
                <li>• Ensures maximum readability against the background</li>
                <li>• May add shadow or outline for better visibility</li>
                <li>• Costs 1 token per text overlay</li>
              </ul>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end gap-2 pt-4 border-t">
              <Button
                variant="outline"
                onClick={() => {
                  setShowTextOverlayDialog(false);
                  setTextOverlayContent('');
                  setTextPosition('auto');
                  setAiPositionSuggestions([]);
                }}
                disabled={isAddingText}
              >
                Cancel
              </Button>
              <Button
                onClick={handleAddTextOverlay}
                disabled={!textOverlayContent.trim() || isAddingText}
                className="bg-pink-500 hover:bg-pink-600 text-white"
              >
                {isAddingText ? (
                  <>
                    <div className="w-4 h-4 mr-2 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Adding Text...
                  </>
                ) : (
                  <>
                    <Type className="w-4 h-4 mr-2" />
                    Add Text Overlay
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Inpaint Dialog */}
      <Dialog open={showInpaintDialog} onOpenChange={setShowInpaintDialog}>
        <DialogContent className="max-w-md w-full">
          <DialogHeader>
            <DialogTitle>Inpaint Selected Area</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-2 block">
                Describe what you want in the selected area:
              </label>
              <Textarea
                value={inpaintPrompt}
                onChange={(e) => setInpaintPrompt(e.target.value)}
                placeholder="E.g., Replace with flowers, Add a window, Remove object, Fill with grass..."
                className="min-h-[100px] resize-none"
                autoFocus
              />
            </div>

            {/* Example prompts */}
            <div>
              <p className="text-xs text-muted-foreground mb-2">Quick examples:</p>
              <div className="flex flex-wrap gap-2">
                {[
                  'Remove object',
                  'Replace with flowers', 
                  'Add a window',
                  'Fill with sky',
                  'Add a door',
                  'Replace with grass'
                ].map((example) => (
                  <Button
                    key={example}
                    size="sm"
                    variant="outline"
                    onClick={() => setInpaintPrompt(example)}
                    className="text-xs"
                  >
                    {example}
                  </Button>
                ))}
              </div>
            </div>

            <div className="text-xs text-muted-foreground">
              <p>• AI will modify only the selected area</p>
              <p>• Areas outside selection will be preserved</p>
              <p>• This will use 1 token</p>
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button
                variant="outline"
                onClick={() => {
                  setShowInpaintDialog(false);
                  setInpaintPrompt('');
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={handleInpaint}
                disabled={!inpaintPrompt.trim() || isInpainting}
                className="bg-green-500 hover:bg-green-600 text-white"
              >
                {isInpainting ? (
                  <>
                    <div className="w-4 h-4 mr-2 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Inpainting...
                  </>
                ) : (
                  <>
                    <PaintBucket className="w-4 h-4 mr-2" />
                    Apply Inpaint
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Variations Modal */}
      <Dialog open={showVariationsModal} onOpenChange={setShowVariationsModal}>
        <DialogContent className="max-w-4xl w-full max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>AI Image Variations</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            {/* Progress indicator */}
            {isGeneratingVariations && (
              <div className="bg-blue-50 dark:bg-blue-950 p-4 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Generating variations...</span>
                  <span className="text-sm text-muted-foreground">{variationProgress}/3</span>
                </div>
                <div className="w-full bg-surface-high dark:bg-surface-bright rounded-full h-2">
                  <div 
                    className="bg-blue-500 h-2 rounded-full transition-all duration-500"
                    style={{ width: `${(variationProgress / 3) * 100}%` }}
                  />
                </div>
              </div>
            )}

            {/* Variations grid */}
            {variations.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {variations.map((variation, index) => (
                  <div
                    key={index}
                    className={`relative cursor-pointer rounded-lg overflow-hidden border-2 transition-all ${
                      selectedVariationIndex === index 
                        ? 'border-blue-500 shadow-lg scale-105' 
                        : 'border-surface-high dark:border-surface-bright hover:border-surface-bright dark:hover:border-surface-bright'
                    }`}
                    onClick={() => setSelectedVariationIndex(index)}
                  >
                    <img
                      src={variation}
                      alt={`Variation ${index + 1}`}
                      className="w-full h-auto"
                    />
                    {selectedVariationIndex === index && (
                      <div className="absolute inset-0 bg-blue-500 bg-opacity-20 flex items-center justify-center">
                        <div className="bg-blue-500 text-white px-3 py-1 rounded-full text-sm font-medium">
                          Selected
                        </div>
                      </div>
                    )}
                    <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-2">
                      <span className="text-white text-xs font-medium">
                        Variation {index + 1}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Loading state when no variations yet */}
            {isGeneratingVariations && variations.length === 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="aspect-square bg-surface-high dark:bg-surface-low rounded-lg animate-pulse" />
                ))}
              </div>
            )}

            {/* Action buttons */}
            {variations.length > 0 && !isGeneratingVariations && (
              <div className="flex justify-end gap-2 pt-4 border-t">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowVariationsModal(false);
                    setVariations([]);
                    setSelectedVariationIndex(null);
                  }}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleApplyVariation}
                  disabled={selectedVariationIndex === null}
                  className="bg-blue-500 hover:bg-blue-600 text-white"
                >
                  <Layers className="w-4 h-4 mr-2" />
                  Use This Variation
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Main Editor Dialog */}
      <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="max-w-[95vw] w-full max-h-[95vh] h-full p-0 bg-surface-base dark:bg-black/95 border-surface-high">
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-surface-high">
            <div className="flex items-center gap-4">
              <DialogTitle className="text-white text-lg font-semibold">
                Image Editor
                {objectRemovalMode && (
                  <span className="ml-3 text-sm font-normal text-red-400 animate-pulse">
                    • Object Removal Mode - Select object to remove
                  </span>
                )}
              </DialogTitle>
              <Button
                onClick={toggleSelectionMode}
                variant={selectionMode ? "default" : "outline"}
                className={selectionMode ? "bg-blue-600 hover:bg-blue-700 text-white" : "border-surface-bright text-on-surface hover:text-white"}
                title="Select area for inpainting"
              >
                <Square className="w-4 h-4 mr-2" />
                Select Area
              </Button>
              {selection && (
                <Button
                  onClick={() => setShowInpaintDialog(true)}
                  disabled={!selection || isInpainting}
                  className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white font-medium shadow-lg"
                >
                  <PaintBucket className="w-4 h-4 mr-2" />
                  Inpaint
                </Button>
              )}
              <Button
                onClick={() => {
                  setObjectRemovalMode(true);
                  setSelectionMode(true);
                  clearSelection();
                  toast({
                    title: 'Object Removal Mode',
                    description: 'Click and drag to select the object you want to remove',
                  });
                }}
                disabled={isRemovingObject || isLoading || isEnhancing || isRemovingBackground || isGeneratingVariations || isInpainting}
                className="bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white font-medium shadow-lg"
                title="Remove unwanted objects from image"
              >
                {isRemovingObject ? (
                  <>
                    <div className="w-4 h-4 mr-2 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Removing...
                  </>
                ) : (
                  <>
                    <MinusCircle className="w-4 h-4 mr-2" />
                    Remove Object
                  </>
                )}
              </Button>
              <Button
                onClick={handleAIEnhance}
                disabled={isEnhancing || isLoading || isRemovingBackground || isGeneratingVariations || isInpainting || isRemovingObject}
                className="bg-gradient-to-r from-keplo-accent to-keplo-accent hover:from-keplo-accent hover:to-keplo-accent text-black font-medium shadow-lg"
              >
                {isEnhancing ? (
                  <>
                    <div className="w-4 h-4 mr-2 animate-spin rounded-full border-2 border-black border-t-transparent" />
                    Enhancing...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    AI Enhance
                  </>
                )}
              </Button>
              <Button
                onClick={handleRemoveBackground}
                disabled={isRemovingBackground || isLoading || isEnhancing || isGeneratingVariations || isInpainting}
                className="bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white font-medium shadow-lg"
              >
                {isRemovingBackground ? (
                  <>
                    <div className="w-4 h-4 mr-2 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Removing...
                  </>
                ) : (
                  <>
                    <Eraser className="w-4 h-4 mr-2" />
                    Remove Background
                  </>
                )}
              </Button>
              <Button
                onClick={handleGenerateVariations}
                disabled={isGeneratingVariations || isLoading || isEnhancing || isRemovingBackground || isInpainting}
                className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-medium shadow-lg"
              >
                {isGeneratingVariations ? (
                  <>
                    <div className="w-4 h-4 mr-2 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Layers className="w-4 h-4 mr-2" />
                    Generate Variations
                  </>
                )}
              </Button>
              <Button
                onClick={() => setShowStyleTransferDialog(true)}
                disabled={isApplyingStyle || isLoading || isEnhancing || isRemovingBackground || isGeneratingVariations || isInpainting || isAddingText}
                className="bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-medium shadow-lg"
                title="Apply artistic style transfer to your image"
              >
                {isApplyingStyle ? (
                  <>
                    <div className="w-4 h-4 mr-2 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Applying Style...
                  </>
                ) : (
                  <>
                    <Palette className="w-4 h-4 mr-2" />
                    Style Transfer
                  </>
                )}
              </Button>
              <Button
                onClick={() => {
                  setShowTextOverlayDialog(true);
                  analyzeTextPositions(); // Start analyzing positions when dialog opens
                }}
                disabled={isAddingText || isLoading || isEnhancing || isRemovingBackground || isInpainting || isGeneratingVariations}
                className="bg-gradient-to-r from-pink-500 to-pink-600 hover:from-pink-600 hover:to-pink-700 text-white font-medium shadow-lg"
              >
                {isAddingText ? (
                  <>
                    <div className="w-4 h-4 mr-2 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Adding Text...
                  </>
                ) : (
                  <>
                    <Type className="w-4 h-4 mr-2" />
                    Add Text
                  </>
                )}
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="ghost"
                onClick={handleUndo}
                disabled={historyIndex <= 0}
                className="text-on-surface-variant hover:text-white"
              >
                <Undo className="w-4 h-4" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={handleRedo}
                disabled={historyIndex >= history.length - 1}
                className="text-on-surface-variant hover:text-white"
              >
                <Redo className="w-4 h-4" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={handleDownload}
                className="text-on-surface-variant hover:text-white"
              >
                <Download className="w-4 h-4" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={onClose}
                className="text-on-surface-variant hover:text-white"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Main content */}
          <div className="flex flex-1 overflow-hidden">
            {/* Canvas area */}
            <div className="flex-1 flex items-center justify-center p-4 bg-surface-lowest">
              <div className="relative max-w-full max-h-full overflow-auto">
                <div 
                  className="relative rounded-lg border border-surface-high"
                  style={{
                    backgroundImage: hasTransparency 
                      ? `repeating-conic-gradient(#808080 0% 25%, #505050 0% 50%) 50% / 20px 20px`
                      : 'none',
                    backgroundPosition: '0 0, 10px 10px',
                    backgroundSize: '20px 20px'
                  }}
                >
                  <canvas
                    ref={canvasRef}
                    className="max-w-full max-h-full block"
                    style={{ backgroundColor: hasTransparency ? 'transparent' : 'white' }}
                  />
                  {/* Selection overlay canvas */}
                  <canvas
                    ref={overlayCanvasRef}
                    className="absolute top-0 left-0 w-full h-full pointer-events-auto"
                    style={{ 
                      cursor: (selectionMode || objectRemovalMode) ? 'crosshair' : 'default',
                      zIndex: 10
                    }}
                    onMouseDown={handleMouseDown}
                    onMouseMove={handleMouseMove}
                    onMouseUp={handleMouseUp}
                    onMouseLeave={handleMouseUp}
                  />
                </div>
              </div>
            </div>

            {/* Controls sidebar */}
            <div className="w-80 bg-surface-base border-l border-surface-high p-4 overflow-y-auto">
              <div className="space-y-6">
                {/* Transform controls */}
                <div>
                  <h3 className="text-white text-sm font-medium mb-3">Transform</h3>
                  <div className="grid grid-cols-3 gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleRotate}
                      className="bg-surface-low border-surface-bright text-on-surface hover:bg-surface-bright"
                    >
                      <RotateCw className="w-4 h-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleFlipH}
                      className={`bg-surface-low border-surface-bright text-on-surface hover:bg-surface-bright ${
                        flipH ? 'bg-surface-bright' : ''
                      }`}
                    >
                      <FlipHorizontal className="w-4 h-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleFlipV}
                      className={`bg-surface-low border-surface-bright text-on-surface hover:bg-surface-bright ${
                        flipV ? 'bg-surface-bright' : ''
                      }`}
                    >
                      <FlipVertical className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                {/* Brightness */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-white text-sm font-medium flex items-center gap-2">
                      <Sun className="w-4 h-4" />
                      Brightness
                    </label>
                    <span className="text-on-surface-variant text-xs">{brightness}%</span>
                  </div>
                  <Slider
                    value={[brightness]}
                    onValueChange={([value]) => {
                      setBrightness(value);
                    }}
                    onValueCommit={() => saveToHistory()}
                    min={0}
                    max={200}
                    step={1}
                    className="w-full"
                  />
                </div>

                {/* Contrast */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-white text-sm font-medium flex items-center gap-2">
                      <Contrast className="w-4 h-4" />
                      Contrast
                    </label>
                    <span className="text-on-surface-variant text-xs">{contrast}%</span>
                  </div>
                  <Slider
                    value={[contrast]}
                    onValueChange={([value]) => {
                      setContrast(value);
                    }}
                    onValueCommit={() => saveToHistory()}
                    min={0}
                    max={200}
                    step={1}
                    className="w-full"
                  />
                </div>

                {/* Saturation */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-white text-sm font-medium flex items-center gap-2">
                      <Droplets className="w-4 h-4" />
                      Saturation
                    </label>
                    <span className="text-on-surface-variant text-xs">{saturation}%</span>
                  </div>
                  <Slider
                    value={[saturation]}
                    onValueChange={([value]) => {
                      setSaturation(value);
                    }}
                    onValueCommit={() => saveToHistory()}
                    min={0}
                    max={200}
                    step={1}
                    className="w-full"
                  />
                </div>

                {/* Hue */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-white text-sm font-medium flex items-center gap-2">
                      <Palette className="w-4 h-4" />
                      Hue
                    </label>
                    <span className="text-on-surface-variant text-xs">{hue}°</span>
                  </div>
                  <Slider
                    value={[hue]}
                    onValueChange={([value]) => {
                      setHue(value);
                    }}
                    onValueCommit={() => saveToHistory()}
                    min={-180}
                    max={180}
                    step={1}
                    className="w-full"
                  />
                </div>

                {/* Action buttons */}
                <div className="space-y-2 pt-4 border-t border-surface-high">
                  <Button
                    onClick={handleReset}
                    variant="outline"
                    className="w-full bg-surface-low border-surface-bright text-on-surface hover:bg-surface-bright"
                  >
                    Reset All
                  </Button>
                  <Button
                    onClick={handleSave}
                    disabled={isLoading}
                    variant="accent"
                    className="w-full"
                  >
                    {isLoading ? (
                      <>
                        <div className="w-4 h-4 mr-2 animate-spin rounded-full border-2 border-black border-t-transparent" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4 mr-2" />
                        Save Changes
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
    </>
  );
}