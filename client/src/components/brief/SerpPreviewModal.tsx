import { useState, useEffect, useMemo, useCallback, memo, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Star, Check, TrendingUp, X, Plus, Upload, GripVertical, Trash2, Move, Share2, Camera, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { apiRequest, queryClient } from '@/lib/queryClient';
import MasterAssistant from '@/components/chat/MasterAssistant';
import { captureSerpPreview, downloadScreenshot } from '@/utils/screenshot-capture';
import { normalizeImageUrl } from '@/utils/image-url-utils';

interface SerpPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  briefId: number;
  elementId: number;
  productTitle: string;
  productAsin: string;
  generatedImages: string[];
  customImages?: string[];
  originalImage?: string;
  isAdmin?: boolean;
}

interface Competitor {
  asin: string;
  title: string;
  price: string;
  rating: number;
  reviewCount: number;
  imageUrl: string;
  isPrime?: boolean;
  isSponsored?: boolean;
  isBestSeller?: boolean;
  isAmazonChoice?: boolean;
}

export function SerpPreviewModal({
  isOpen,
  onClose,
  briefId,
  elementId,
  productTitle,
  productAsin,
  generatedImages,
  customImages = [],
  originalImage,
  isAdmin = false
}: SerpPreviewModalProps) {
  const [selectedImage, setSelectedImage] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [manuallyAddedImages, setManuallyAddedImages] = useState<string[]>([]);
  const [showAddImageInput, setShowAddImageInput] = useState(false);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [orderedProducts, setOrderedProducts] = useState<Competitor[]>([]);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  
  // New states for toggle modes
  const [isRemoveMode, setIsRemoveMode] = useState(false);
  const [isRearrangeMode, setIsRearrangeMode] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [capturedScreenshot, setCapturedScreenshot] = useState<string | null>(null);
  const serpPreviewRef = useRef<HTMLDivElement>(null);
  
  const { toast } = useToast();
  
  // Combine all available images
  const allImages = [
    ...(originalImage ? [{ url: originalImage, label: 'Original' }] : []),
    ...(Array.isArray(generatedImages) ? generatedImages : []).map((img, idx) => ({ url: img, label: `Hero ${idx + 1}` })),
    ...(Array.isArray(customImages) ? customImages : []).map((img, idx) => ({ url: img, label: `Custom ${idx + 1}` })),
    ...manuallyAddedImages.map((img, idx) => ({ url: img, label: `Added ${idx + 1}` }))
  ];

  const handleAddImage = () => {
    if (newImageUrl.trim()) {
      setManuallyAddedImages(prev => [...prev, newImageUrl.trim()]);
      setNewImageUrl('');
      setShowAddImageInput(false);
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file');
      return;
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      alert('Image must be less than 10MB');
      return;
    }

    setIsUploading(true);

    try {
      // Convert file to data URL
      const reader = new FileReader();
      reader.onloadend = () => {
        if (reader.result) {
          setManuallyAddedImages(prev => [...prev, reader.result as string]);
          setShowAddImageInput(false);
        }
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error('Error uploading image:', error);
      alert('Failed to upload image');
    } finally {
      setIsUploading(false);
      // Reset input
      event.target.value = '';
    }
  };

  useEffect(() => {
    if (allImages.length > 0 && !selectedImage) {
      // Default to first generated image or original
      const firstGenerated = generatedImages[0] || originalImage || customImages[0];
      if (firstGenerated) {
        setSelectedImage(firstGenerated);
      }
    }
  }, [generatedImages, originalImage, customImages, selectedImage]);
  
  // Auto-select the latest generated image when new images arrive
  useEffect(() => {
    if (generatedImages.length > 0) {
      // Get the last (newest) generated image
      const latestImage = generatedImages[generatedImages.length - 1];
      if (latestImage && latestImage !== selectedImage) {
        console.log('🖼️ Hero Optimiser: Auto-selecting latest generated image');
        setSelectedImage(latestImage);
      }
    }
  }, [generatedImages.length]); // Only trigger when number of images changes

  // Fetch competitor data
  const { data: competitorsData, isLoading } = useQuery({
    queryKey: [`/api/briefs/${briefId}/competitors`],
    enabled: isOpen && briefId > 0,
  });
  
  // Add fallback mock competitors if API fails or returns empty
  const mockCompetitors: Competitor[] = [
    {
      asin: "B07N7KFHVH",
      title: "Zulay Kitchen Premium Garlic Press Set - Rust Proof & Easy Clean",
      price: "$14.99",
      rating: 4.3,
      reviewCount: 8432,
      imageUrl: "https://m.media-amazon.com/images/I/71YdE5-xwML._AC_UL320_.jpg",
      isPrime: true,
      isSponsored: false,
      isBestSeller: true,
      isAmazonChoice: false
    },
    {
      asin: "B00HHLNRVE",
      title: "ORBLUE Garlic Press, Stainless Steel - Premium Professional Grade",
      price: "$11.97",
      rating: 4.2,
      reviewCount: 5621,
      imageUrl: "https://m.media-amazon.com/images/I/71tLR4Xm8LL._AC_UL320_.jpg",
      isPrime: true,
      isSponsored: true,
      isBestSeller: false,
      isAmazonChoice: true
    },
    {
      asin: "B08WHLDMNX",
      title: "No Peeling Required Garlic Press, Stainless Steel with Silicone Tube",
      price: "$19.99",
      rating: 4.5,
      reviewCount: 3214,
      imageUrl: "https://m.media-amazon.com/images/I/71X5HCVS3RL._AC_UL320_.jpg",
      isPrime: true,
      isSponsored: false,
      isBestSeller: false,
      isAmazonChoice: false
    }
  ];

  // Helper function to proxy external images to avoid CORS issues
  const getProxiedImageUrl = (imageUrl: string): string => {
    if (!imageUrl) {
      // Use a data URL for gray placeholder instead of non-existent endpoint
      return 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KICA8cmVjdCB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgZmlsbD0iI2U1ZTVlNSIvPgogIDx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LWZhbWlseT0iQXJpYWwsIHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQiIGZpbGw9IiM5OTkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIj5ObyBJbWFnZTwvdGV4dD4KPC9zdmc+';
    }
    
    // Use the shared normalizeImageUrl utility for consistent URL handling
    return normalizeImageUrl(imageUrl);
  };

  // Extract search query from product title (first 3 words)
  useEffect(() => {
    if (productTitle) {
      // Get first three words from the product title
      const words = productTitle.trim().split(/\s+/);
      const firstThreeWords = words.slice(0, 3).join(' ');
      setSearchQuery(firstThreeWords);
    }
  }, [productTitle]);

  const competitors: Competitor[] = (competitorsData as any)?.competitors || mockCompetitors;

  // Create user's product as a competitor object - reactive to selectedImage changes
  const userProduct: Competitor = useMemo(() => ({
    asin: productAsin,
    title: productTitle,
    price: '$29.99',
    rating: 4.5,
    reviewCount: 1234,
    imageUrl: selectedImage || originalImage || '',
    isPrime: true,
    isSponsored: false,
    isBestSeller: false,
    isAmazonChoice: false
  }), [productAsin, productTitle, selectedImage, originalImage]);

  // Create products from manually added images
  const manualProducts: Competitor[] = manuallyAddedImages.map((img, idx) => ({
    asin: `manual-${idx}`,
    title: 'Premium Minimalist Aluminum Card Holder with RFID Protection',
    price: `$${(15 + idx * 5).toFixed(2)}`,
    rating: 4.2 + (idx * 0.1),
    reviewCount: 850 + (idx * 100),
    imageUrl: img,
    isPrime: true,
    isSponsored: false,
    isBestSeller: false,
    isAmazonChoice: false
  }));

  // Mix user product with competitors at position 3 (0-indexed), and add manual products - reactive to changes
  const initialProducts = useMemo(() => {
    // Filter out the user's product from competitors to avoid duplicates
    const filteredCompetitors = competitors.filter(competitor => competitor.asin !== productAsin);
    const products = [...filteredCompetitors];
    
    if (selectedImage && products.length >= 3) {
      products.splice(3, 0, userProduct);
    } else if (selectedImage) {
      products.push(userProduct);
    }
    // Add manually added image products at various positions
    manualProducts.forEach((product, idx) => {
      const position = Math.min(products.length, (idx + 1) * 4);
      products.splice(position, 0, product);
    });
    return products;
  }, [competitors, selectedImage, userProduct, manualProducts, productAsin]);

  // Initialize ordered products only once when component mounts or when list size changes
  useEffect(() => {
    // Only reset if we don't have ordered products yet
    if (orderedProducts.length === 0 && initialProducts.length > 0) {
      setOrderedProducts(initialProducts);
    }
    // If the list size changed (e.g., added manual image), reset the order
    else if (orderedProducts.length > 0 && orderedProducts.length !== initialProducts.length) {
      // When resetting due to size change, preserve the current selected image on user product
      setOrderedProducts(prevProducts => {
        const newProducts = [...initialProducts];
        // Find and update user product with current selectedImage if it exists
        if (selectedImage) {
          return newProducts.map(product => {
            if (product.asin === productAsin) {
              return { ...product, imageUrl: selectedImage };
            }
            return product;
          });
        }
        return newProducts;
      });
    }
  }, [initialProducts.length, competitors.length, manuallyAddedImages.length, selectedImage, productAsin]);

  // Update the user product image in-place when selectedImage changes
  useEffect(() => {
    if (selectedImage) {
      // Use functional update to avoid stale closure issues
      setOrderedProducts(prevProducts => {
        // If no products yet, don't update
        if (!prevProducts || prevProducts.length === 0) {
          return prevProducts;
        }
        
        // Find and update the user product with the new selected image
        return prevProducts.map(product => {
          if (product.asin === productAsin) {
            return { ...product, imageUrl: selectedImage };
          }
          return product;
        });
      });
    }
  }, [selectedImage, productAsin]);

  // Use orderedProducts if available, otherwise use initial products
  const displayProducts = orderedProducts.length > 0 ? orderedProducts : initialProducts;

  // Optimized drag and drop handlers with minimal state updates
  const handleDragStart = useCallback((e: React.DragEvent<HTMLDivElement>, index: number) => {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', index.toString());
    
    // Use requestAnimationFrame to defer state update
    requestAnimationFrame(() => {
      setDraggedIndex(index);
    });
  }, []);

  const handleDragEnd = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    // Clean up drag state
    requestAnimationFrame(() => {
      setDraggedIndex(null);
      setDragOverIndex(null);
    });
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  }, []);

  const handleDragEnter = useCallback((e: React.DragEvent<HTMLDivElement>, index: number) => {
    e.preventDefault();
    
    // Only update if entering a different element
    if (draggedIndex !== null && dragOverIndex !== index) {
      requestAnimationFrame(() => {
        setDragOverIndex(index);
      });
    }
  }, [draggedIndex, dragOverIndex]);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    // Use a more reliable method to check if we're leaving
    const relatedTarget = e.relatedTarget as HTMLElement;
    if (!e.currentTarget.contains(relatedTarget)) {
      requestAnimationFrame(() => {
        setDragOverIndex(null);
      });
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>, dropIndex: number) => {
    e.preventDefault();
    
    const dragIndex = parseInt(e.dataTransfer.getData('text/plain'));
    
    if (isNaN(dragIndex) || dragIndex === dropIndex) {
      return;
    }

    // Perform the reorder in a single state update
    setOrderedProducts(prevProducts => {
      const products = prevProducts.length > 0 ? [...prevProducts] : [...displayProducts];
      const [draggedProduct] = products.splice(dragIndex, 1);
      products.splice(dropIndex, 0, draggedProduct);
      return products;
    });
    
    // Clean up drag state
    requestAnimationFrame(() => {
      setDraggedIndex(null);
      setDragOverIndex(null);
    });
  }, [displayProducts]);

  const handleRemoveProduct = (index: number, asin: string) => {
    // Prevent removing the user's product
    if (asin === productAsin) {
      return;
    }
    
    const newProducts = displayProducts.filter((_, i) => i !== index);
    setOrderedProducts(newProducts);
  };
  
  // Share as Test mutation
  const shareAsTestMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest('POST', '/api/polls/serp', data);
    },
    onSuccess: (response) => {
      toast({
        title: "Test Created!",
        description: "Your SERP test has been shared with the community.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/polls/active'] });
      onClose();
    },
    onError: (error: any) => {
      toast({
        title: "Failed to share test",
        description: error.message || "Something went wrong",
        variant: "destructive",
      });
    }
  });
  
  const handleShareAsTest = async () => {
    if (!selectedImage || displayProducts.length < 4) {
      toast({
        title: "Cannot share test",
        description: "Please select an image and ensure at least 4 products are visible",
        variant: "destructive",
      });
      return;
    }
    
    setIsSharing(true);
    
    // Prepare the SERP test data
    const serpData = {
      title: `SERP Test: ${searchQuery || productTitle.substring(0, 50)}`,
      description: `Test which product image performs best in this search result`,
      serpSearchQuery: searchQuery || productTitle,
      userProductAsin: productAsin,
      userProductImage: selectedImage,
      products: displayProducts.map((product, index) => ({
        position: index + 1,
        asin: product.asin,
        title: product.title,
        price: product.price,
        rating: product.rating,
        reviewCount: product.reviewCount,
        imageUrl: product.asin === productAsin ? selectedImage : product.imageUrl,
        isPrime: product.isPrime || false,
        isSponsored: product.isSponsored || false,
        isBestSeller: product.isBestSeller || false,
        isAmazonChoice: product.isAmazonChoice || false,
        isUserProduct: product.asin === productAsin
      }))
    };
    
    shareAsTestMutation.mutate(serpData);
    setIsSharing(false);
  };

  // Memoized product component to prevent unnecessary re-renders
  const ProductCard = useMemo(() => memo(({ 
    product, 
    index, 
    isUserProduct,
    selectedImage,
    isDragging,
    isDragOver,
    isRearrangeMode,
    isRemoveMode,
    onDragStart,
    onDragEnd,
    onDragOver,
    onDragEnter,
    onDragLeave,
    onDrop,
    onRemove
  }: {
    product: Competitor;
    index: number;
    isUserProduct: boolean;
    selectedImage?: string;
    isDragging: boolean;
    isDragOver: boolean;
    isRearrangeMode: boolean;
    isRemoveMode: boolean;
    onDragStart: (e: React.DragEvent<HTMLDivElement>, index: number) => void;
    onDragEnd: (e: React.DragEvent<HTMLDivElement>) => void;
    onDragOver: (e: React.DragEvent<HTMLDivElement>) => void;
    onDragEnter: (e: React.DragEvent<HTMLDivElement>, index: number) => void;
    onDragLeave: (e: React.DragEvent<HTMLDivElement>) => void;
    onDrop: (e: React.DragEvent<HTMLDivElement>, index: number) => void;
    onRemove: (index: number, asin: string) => void;
  }) => (
    <div
      draggable={false}
      onDragOver={isRearrangeMode ? onDragOver : undefined}
      onDragEnter={isRearrangeMode ? (e) => onDragEnter(e, index) : undefined}
      onDragLeave={isRearrangeMode ? onDragLeave : undefined}
      onDrop={isRearrangeMode ? (e) => onDrop(e, index) : undefined}
      onClick={isRemoveMode && !isUserProduct ? () => onRemove(index, product.asin) : undefined}
      className={cn(
        "rounded-lg overflow-hidden relative bg-surface-low",
        // Use transform for shadows to avoid layout shifts
        "transform-gpu transition-shadow duration-200",
        !isDragging && "hover:shadow-lg",
        isUserProduct && "ring-2 ring-keplo-purple ring-offset-2",
        isDragOver && !isDragging && "ring-2 ring-green-400",
        isDragging && "opacity-50",
        isRemoveMode && !isUserProduct && "cursor-pointer hover:ring-2 hover:ring-red-400"
      )}
      style={{ 
        backgroundColor: 'white',
        // Ensure stable layout
        backfaceVisibility: 'hidden',
        WebkitBackfaceVisibility: 'hidden',
        // Prevent flickering
        willChange: 'auto'
      }}
    >
      {/* Drag Handle - only show in rearrange mode */}
      {isRearrangeMode && !isDragging && (
        <div 
          className="absolute top-2 left-2 z-10"
          draggable={true}
          onDragStart={(e) => onDragStart(e, index)}
          onDragEnd={onDragEnd}
        >
          <div className="bg-blue-600 rounded px-2 py-1.5 flex items-center gap-1 cursor-move shadow-md">
            <GripVertical className="w-4 h-4 text-white" />
            <span className="text-xs font-medium text-white">Drag</span>
          </div>
        </div>
      )}

      {/* Remove indicator - show in remove mode for non-user products */}
      {isRemoveMode && !isUserProduct && (
        <div className="absolute top-1 right-1 z-10">
          <div className="bg-red-600 rounded-full p-1 shadow-sm">
            <X className="w-4 h-4 text-white" />
          </div>
        </div>
      )}

      {/* Product Image */}
      <div className="aspect-square p-4 flex items-center justify-center" style={{ backgroundColor: 'white' }}>
        <img
          src={isUserProduct && selectedImage ? getProxiedImageUrl(selectedImage) : getProxiedImageUrl(product.imageUrl)}
          alt={product.title}
          className={cn(
            "w-full h-full object-contain",
            isUserProduct && "user-product-image"
          )}
          data-is-user-product={isUserProduct ? 'true' : 'false'}
          data-selected-product={isUserProduct ? 'true' : undefined}
          data-user-image-url={isUserProduct && selectedImage ? selectedImage : undefined}
          onError={(e) => {
            console.error(`Image failed to load for ${isUserProduct ? 'user product' : 'competitor'}:`, e.currentTarget.src);
            e.currentTarget.src = '/api/placeholder/200/200';
          }}
          crossOrigin="anonymous"
        />
      </div>

      {/* Product Details */}
      <div className="p-4 space-y-2" style={{ backgroundColor: 'white' }}>
        {/* Title */}
        <h3 
          className="text-sm font-normal line-clamp-2 hover:text-orange-600 transition-colors blur-sm" 
          style={{ color: 'black' }}
        >
          {product.title}
        </h3>

        {/* Rating */}
        <div className="flex items-center gap-1 blur-sm">
          <div className="flex">
            {[...Array(5)].map((_, i) => (
              <Star
                key={i}
                className={cn(
                  "w-3.5 h-3.5",
                  i < Math.floor(product.rating)
                    ? "fill-orange-400 text-orange-400"
                    : "fill-gray-200 text-on-surface"
                )}
              />
            ))}
          </div>
          <span className="text-xs text-blue-600 hover:text-orange-600 cursor-pointer">
            {product.reviewCount.toLocaleString()}
          </span>
        </div>

        {/* Badges */}
        <div className="flex flex-wrap gap-1">
          {product.isBestSeller && (
            <Badge className="bg-orange-500 text-white text-xs px-2 py-0.5">
              Best Seller
            </Badge>
          )}
          {product.isAmazonChoice && (
            <Badge className="bg-surface-low text-white text-xs px-2 py-0.5">
              Amazon's Choice
            </Badge>
          )}
        </div>

        {/* Price and Prime */}
        <div className="space-y-1 blur-sm">
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-medium" style={{ color: 'black' }}>{product.price}</span>
          </div>
          {product.isPrime && (
            <div className="flex items-center gap-1">
              <span className="text-xs font-bold text-blue-600">prime</span>
              <span className="text-xs text-muted-foreground">FREE delivery</span>
            </div>
          )}
        </div>
      </div>
    </div>
  )), [selectedImage]); // Remove dependencies to prevent unnecessary re-creation

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-[95vw] max-h-[95vh] p-0 overflow-hidden bg-card">
        {/* Hidden header for accessibility */}
        <DialogHeader className="sr-only">
          <DialogTitle>SERP Preview</DialogTitle>
          <DialogDescription>
            Preview how your product appears in Amazon search results. Drag and drop to rearrange product positions.
          </DialogDescription>
        </DialogHeader>
        
        {/* Screenshot Capture Animation Overlay - Full-screen for better visibility */}
        {isCapturing && (
          <div className="absolute inset-0 z-50 pointer-events-none flex items-center justify-center bg-black/60 animate-in fade-in duration-200">
            <div className="bg-card border-2 border-[var(--keplo-accent)] rounded-xl px-10 py-6 shadow-2xl transform scale-110 animate-pulse">
              <div className="flex flex-col items-center gap-4">
                <div className="relative">
                  <Camera className="w-12 h-12 text-[var(--keplo-accent)] animate-bounce" />
                  <div className="absolute -inset-2 bg-[var(--keplo-accent)]/20 rounded-full animate-ping"></div>
                </div>
                <div className="flex items-center gap-3">
                  <Loader2 className="w-6 h-6 animate-spin text-[var(--keplo-accent)]" />
                  <span className="text-white font-semibold text-lg">Capturing Screenshot...</span>
                </div>
                <p className="text-on-surface-variant text-sm">Please wait while we capture your SERP preview</p>
              </div>
            </div>
          </div>
        )}
        
        <div className="flex h-[95vh] relative">
          {/* Left Sidebar - Image Selector */}
          <div className="w-40 bg-card p-2 flex flex-col">
            <div className="mb-3">
              <h3 className="text-white font-semibold text-sm mb-1">Select Image</h3>
              <p className="text-on-surface-variant text-xs">
                Choose hero image
              </p>
            </div>
            
            <ScrollArea className="flex-1">
              <div className="space-y-2">
                {allImages.map((img, idx) => (
                  <div
                    key={idx}
                    onClick={() => setSelectedImage(img.url)}
                    className={cn(
                      "relative cursor-pointer rounded-md overflow-hidden transition-all duration-200 bg-surface-low p-1",
                      selectedImage === img.url
                        ? "ring-2 ring-[var(--keplo-accent)]"
                        : "hover:ring-1 hover:ring-surface-bright"
                    )}
                  >
                    <div className="h-20 flex items-center justify-center bg-surface-base">
                      <img
                        src={img.url}
                        alt={img.label}
                        className="max-w-full max-h-full object-contain"
                        onError={(e) => {
                          e.currentTarget.src = '/api/placeholder/200/200';
                        }}
                      />
                    </div>
                    <div className="py-1">
                      <span className="text-white text-xs block text-center truncate">{img.label}</span>
                    </div>
                    {selectedImage === img.url && (
                      <div className="absolute top-1 right-1 bg-[var(--keplo-accent)] rounded-full p-0.5">
                        <Check className="w-2.5 h-2.5 text-black" />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </ScrollArea>

            {/* Add Custom Image Section */}
            <div className="mt-3 pt-3 border-t border-surface-bright">
              {!showAddImageInput ? (
                <Button
                  onClick={() => setShowAddImageInput(true)}
                  className="w-full bg-[var(--keplo-accent)] hover:bg-[#F0B429] text-black text-xs py-2"
                >
                  <Plus className="w-3 h-3 mr-1" />
                  Add Custom Image
                </Button>
              ) : (
                <div className="space-y-2">
                  <label className="block">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      disabled={isUploading}
                      className="hidden"
                      id="serp-image-upload"
                    />
                    <label
                      htmlFor="serp-image-upload"
                      className="flex items-center justify-center gap-2 h-8 bg-surface-low hover:bg-surface-bright text-white text-xs rounded-md cursor-pointer transition-colors border border-surface-bright"
                    >
                      <Upload className="w-3 h-3" />
                      {isUploading ? 'Uploading...' : 'Choose Image File'}
                    </label>
                  </label>
                  <Button
                    onClick={() => {
                      setShowAddImageInput(false);
                      setNewImageUrl('');
                    }}
                    className="w-full h-7 bg-surface-high hover:bg-surface-bright text-white text-xs"
                  >
                    Cancel
                  </Button>
                </div>
              )}
            </div>

            <div className="mt-3 pt-3 border-t border-surface-bright">
              <Button
                onClick={onClose}
                className="w-full bg-surface-high hover:bg-surface-high text-white text-sm"
              >
                Close
              </Button>
            </div>
          </div>

          {/* Main Content - Amazon SERP */}
          <div className="flex-1 overflow-auto bg-surface-low" data-serp-preview ref={serpPreviewRef}>
            {/* Amazon-style Header */}
            <div className="bg-[#131921] p-4">
              <div className="max-w-7xl mx-auto">
                <div className="flex items-center gap-4">
                  <div className="text-white font-bold text-2xl">amazon</div>
                  <div className="flex-1 bg-surface-low rounded-md px-3 py-2">
                    <input
                      type="text"
                      value={searchQuery}
                      readOnly
                      className="w-full outline-none text-sm"
                      placeholder="Search Amazon"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Results Header */}
            <div className="border-b bg-surface-lowest px-6 py-3">
              <div className="max-w-7xl mx-auto">
                <div className="flex items-center justify-end">
                  {/* Mode Toggle Buttons */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setIsRemoveMode(!isRemoveMode);
                        setIsRearrangeMode(false); // Disable rearrange when enabling remove
                      }}
                      className={cn(
                        "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all",
                        isRemoveMode 
                          ? "bg-red-600 text-white hover:bg-red-700" 
                          : "bg-surface-low border border-surface-bright text-on-surface-variant hover:bg-surface-lowest"
                      )}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                    <button
                      onClick={() => {
                        setIsRearrangeMode(!isRearrangeMode);
                        setIsRemoveMode(false); // Disable remove when enabling rearrange
                      }}
                      className={cn(
                        "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all",
                        isRearrangeMode 
                          ? "bg-blue-600 text-white hover:bg-blue-700" 
                          : "bg-surface-low border border-surface-bright text-on-surface-variant hover:bg-surface-lowest"
                      )}
                    >
                      <Move className="w-3.5 h-3.5" />
                      Rearrange
                    </button>
                    <button
                      onClick={async () => {
                        setIsCapturing(true);
                        try {
                          const screenshot = await captureSerpPreview();
                          setCapturedScreenshot(screenshot);
                          downloadScreenshot(screenshot, `serp-preview-${Date.now()}.png`);
                          toast({
                            title: 'Screenshot captured',
                            description: 'Screenshot has been downloaded to your device',
                          });
                        } catch (error) {
                          toast({
                            title: 'Failed to capture screenshot',
                            description: 'Please try again',
                            variant: 'destructive',
                          });
                        } finally {
                          setIsCapturing(false);
                        }
                      }}
                      disabled={isCapturing}
                      className={cn(
                        "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all",
                        "bg-green-600 text-white hover:bg-green-700 disabled:bg-surface-bright disabled:cursor-not-allowed"
                      )}
                    >
                      <Camera className="w-3.5 h-3.5" />
                      {isCapturing ? 'Capturing...' : 'Screenshot'}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Product Grid */}
            <div className="p-6">
              <div className="max-w-7xl mx-auto">
                {isLoading ? (
                  <div className="flex items-center justify-center h-64">
                    <div className="text-center">
                      <div className="text-lg font-medium mb-2">Loading competitors...</div>
                      <div className="text-sm text-muted-foreground">Fetching product data from Amazon</div>
                    </div>
                  </div>
                ) : (
                  <div 
                    className="grid grid-cols-4 gap-4" 
                    style={{ 
                      // Ensure stable grid layout
                      contain: 'layout style',
                      isolation: 'isolate'
                    }}
                  >
                    {displayProducts.map((product, idx) => (
                      <ProductCard
                        key={`${product.asin}-${idx}`}
                        product={product}
                        index={idx}
                        isUserProduct={product.asin === productAsin}
                        selectedImage={selectedImage}
                        isDragging={draggedIndex === idx}
                        isDragOver={dragOverIndex === idx}
                        isRearrangeMode={isRearrangeMode}
                        isRemoveMode={isRemoveMode}
                        onDragStart={handleDragStart}
                        onDragEnd={handleDragEnd}
                        onDragOver={handleDragOver}
                        onDragEnter={handleDragEnter}
                        onDragLeave={handleDragLeave}
                        onDrop={handleDrop}
                        onRemove={handleRemoveProduct}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>

          </div>
          
          {/* AI Assistant Panel with SERP context */}
          <MasterAssistant 
            briefId={briefId}
            context="serp_preview"
            serpData={{
              searchQuery,
              selectedImage,
              productTitle,
              productAsin,
              elementId, // Pass element ID for N8N webhook
              displayProducts: displayProducts.slice(0, 8), // Send first 8 products for context
              capturedScreenshot
            }}
            onCaptureScreenshot={async () => {
              setIsCapturing(true);
              try {
                const screenshot = await captureSerpPreview();
                setCapturedScreenshot(screenshot);
                return screenshot;
              } catch (error) {
                console.error('Failed to capture screenshot:', error);
                return null;
              } finally {
                setIsCapturing(false);
              }
            }}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}