import * as htmlToImage from 'html-to-image';
import { apiRequest } from '@/lib/queryClient';
import { normalizeImageUrl, getUrlVariations } from './image-url-utils';

export interface CaptureOptions {
  selector?: string;
  quality?: number;
  pixelRatio?: number;
  highQuality?: boolean;
}

/**
 * Converts a single image URL to base64 data URL
 * @param imageUrl The image URL to convert
 * @returns Promise<string> Base64 data URL
 */
async function convertImageToBase64(imageUrl: string): Promise<string> {
  try {
    // If already a data URL, return as-is
    if (imageUrl.startsWith('data:')) {
      return imageUrl;
    }
    
    // If it's a relative URL, make it absolute
    if (imageUrl.startsWith('/')) {
      imageUrl = `${window.location.origin}${imageUrl}`;
    }
    
    // Use our backend endpoint to convert to base64
    const response = await apiRequest('POST', '/api/image-to-base64', { imageUrl });
    const data = await response.json();
    if (data.base64) {
      return data.base64;
    }
    
    throw new Error('No base64 data returned');
  } catch (error) {
    console.warn(`Failed to convert image to base64: ${imageUrl}`, error);
    // Return a transparent 1x1 pixel as fallback
    return 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
  }
}

/**
 * Converts all images in an element to base64 data URLs
 * @param element The DOM element containing images
 * @returns Promise<Map<HTMLImageElement, string>> Map of image elements to their original URLs
 */
async function convertAllImagesToBase64(element: HTMLElement): Promise<Map<HTMLImageElement, string>> {
  const images = element.querySelectorAll('img');
  const originalUrls = new Map<HTMLImageElement, string>();
  
  console.log(`🖼️ Converting ${images.length} images to base64...`);
  
  // Collect all unique image URLs with comprehensive debugging
  const imageUrlMap = new Map<string, string>();
  const urlToOriginalMap = new Map<string, string>(); // Maps converted URLs back to original URLs
  const uniqueUrls: string[] = [];
  
  images.forEach((img, index) => {
    const src = img.src || img.getAttribute('src') || '';
    const userImageUrl = img.getAttribute('data-user-image-url');
    const isUserProduct = img.getAttribute('data-is-user-product') === 'true';
    
    // For user product, prefer the data-user-image-url attribute
    let urlToUse = '';
    if (isUserProduct && userImageUrl) {
      urlToUse = userImageUrl;
      console.log(`🎯 [Image ${index}] User product with data-user-image-url:`, {
        url: userImageUrl.substring(0, 100),
        fullUrl: userImageUrl
      });
    } else {
      urlToUse = src;
      if (isUserProduct) {
        console.log(`🎯 [Image ${index}] User product using src:`, {
          url: src.substring(0, 100),
          fullUrl: src
        });
      }
    }
    
    if (urlToUse && !uniqueUrls.includes(urlToUse)) {
      uniqueUrls.push(urlToUse);
      
      // Log each unique URL being collected
      console.log(`📝 [URL ${uniqueUrls.length - 1}] Collected:`, {
        url: urlToUse.substring(0, 100),
        isUserProduct,
        isS3: urlToUse.includes('keplo-images') || urlToUse.includes('.s3.amazonaws.com'),
        isAmazon: urlToUse.includes('m.media-amazon.com'),
        isBriefElement: urlToUse.includes('/api/brief-elements/'),
        isProxied: urlToUse.includes('/api/image-proxy')
      });
    }
  });
  
  console.log(`📊 Total unique URLs to convert: ${uniqueUrls.length}`);
  
  // Batch convert all unique URLs
  if (uniqueUrls.length > 0) {
    try {
      // Prepare URLs for backend - maintain mapping
      const urlsToConvert = uniqueUrls.map((url, index) => {
        let convertedUrl = url;
        
        // Convert relative URLs to absolute for the backend
        if (url.startsWith('/api/')) {
          convertedUrl = `${window.location.origin}${url}`;
        }
        
        // Store mapping from converted URL back to original
        urlToOriginalMap.set(convertedUrl, url);
        
        console.log(`🔄 [URL ${index}] Prepared for backend:`, {
          original: url.substring(0, 50),
          converted: convertedUrl.substring(0, 50),
          needsConversion: url !== convertedUrl
        });
        
        return convertedUrl;
      });
      
      console.log(`📤 Sending ${urlsToConvert.length} URLs to backend for batch conversion`);
      
      const response = await apiRequest('POST', '/api/images-to-base64', { 
        imageUrls: urlsToConvert 
      });
      
      // Parse the JSON from the response
      const data = await response.json();
      
      // Debug the actual response structure
      console.log('🔍 Backend response structure:', {
        hasResults: !!data.results,
        resultsType: typeof data.results,
        resultsLength: data.results?.length,
        responseKeys: Object.keys(data),
        firstResult: data.results?.[0],
      });
      
      if (data.results && Array.isArray(data.results)) {
        console.log(`📥 Received ${data.results.length} results from backend`);
        
        // Process each result and build comprehensive URL map
        data.results.forEach((result: any, index: number) => {
          const originalUrl = uniqueUrls[index];
          const sentUrl = urlsToConvert[index];
          
          console.log(`🔍 [Result ${index}]:`, {
            success: result.success,
            originalUrl: originalUrl.substring(0, 50),
            sentUrl: sentUrl.substring(0, 50),
            resultUrl: result.url?.substring(0, 50),
            hasBase64: !!result.base64,
            base64Length: result.base64?.length,
            error: result.error
          });
          
          if (result.success && result.base64) {
            // Map the original URL and all its variations
            const variations = getUrlVariations(originalUrl);
            console.log(`🗺️ [URL ${index}] Mapping ${variations.length} variations for:`, originalUrl.substring(0, 50));
            
            variations.forEach(variation => {
              imageUrlMap.set(variation, result.base64);
              console.log(`  ✅ Mapped variation:`, variation.substring(0, 50));
            });
            
            // Also map the URL that was sent to backend
            if (!variations.includes(sentUrl)) {
              imageUrlMap.set(sentUrl, result.base64);
              console.log(`  ✅ Mapped sent URL:`, sentUrl.substring(0, 50));
            }
            
            // Also map the URL in the result (might be different from what we expect)
            if (result.url && !variations.includes(result.url) && result.url !== sentUrl) {
              imageUrlMap.set(result.url, result.base64);
              console.log(`  ✅ Mapped result URL:`, result.url.substring(0, 50));
            }
            
            // For S3 URLs, also map common variations
            if (originalUrl.includes('keplo-images') || originalUrl.includes('.s3.amazonaws.com')) {
              // Map without protocol
              const withoutProtocol = originalUrl.replace(/^https?:\/\//, '');
              imageUrlMap.set(withoutProtocol, result.base64);
              imageUrlMap.set(`https://${withoutProtocol}`, result.base64);
              imageUrlMap.set(`http://${withoutProtocol}`, result.base64);
              console.log(`  ✅ Mapped S3 variations`);
            }
            
            // For brief-elements URLs, map with and without origin
            if (originalUrl.includes('/api/brief-elements/')) {
              const pathOnly = originalUrl.replace(/^https?:\/\/[^\/]+/, '');
              imageUrlMap.set(pathOnly, result.base64);
              imageUrlMap.set(`${window.location.origin}${pathOnly}`, result.base64);
              console.log(`  ✅ Mapped brief-elements variations`);
            }
          } else {
            console.error(`❌ [Result ${index}] Failed to convert:`, {
              originalUrl: originalUrl.substring(0, 50),
              error: result.error,
              success: result.success
            });
          }
        });
        
        console.log(`✅ Image map contains ${imageUrlMap.size} entries`);
        console.log('📋 Sample of mapped URLs:', Array.from(imageUrlMap.keys()).slice(0, 5).map(k => k.substring(0, 50)));
      } else {
        // If response structure is unexpected, log it
        console.error('⚠️ Unexpected response structure from /api/images-to-base64:', data);
        console.log('📝 Full response:', JSON.stringify(data).substring(0, 500));
        
        // Try to handle response if it's in a different format
        if (data && typeof data === 'object') {
          // Check if response is the results array directly
          if (Array.isArray(data)) {
            console.log('📥 Response is array directly, processing...');
            data.forEach((result: any, index: number) => {
              if (index < uniqueUrls.length && result.success && result.base64) {
                const originalUrl = uniqueUrls[index];
                const variations = getUrlVariations(originalUrl);
                variations.forEach(variation => {
                  imageUrlMap.set(variation, result.base64);
                });
                console.log(`✅ Mapped URL ${index}:`, originalUrl.substring(0, 50));
              }
            });
          }
        }
      }
    } catch (error) {
      console.error('Batch conversion failed, falling back to individual conversion:', error);
      // Fall back to individual conversion
      for (const url of uniqueUrls) {
        const base64 = await convertImageToBase64(url);
        
        // Get all possible URL variations and map them to the same base64
        const variations = getUrlVariations(url);
        variations.forEach(variation => {
          imageUrlMap.set(variation, base64);
        });
      }
    }
  }
  
  // Apply base64 URLs to all images
  for (let imgIndex = 0; imgIndex < images.length; imgIndex++) {
    const img = images[imgIndex];
    const src = img.src || img.getAttribute('src') || '';
    const userImageUrl = img.getAttribute('data-user-image-url');
    const isUserProduct = img.getAttribute('data-is-user-product') === 'true';
    
    // Determine which URL to look up
    let urlToLookup = '';
    if (isUserProduct && userImageUrl) {
      urlToLookup = userImageUrl;
    } else {
      urlToLookup = src;
    }
    
    console.log(`🔎 [Image ${imgIndex}] Looking up URL:`, {
      urlToLookup: urlToLookup.substring(0, 100),
      isUserProduct,
      hasUserImageUrl: !!userImageUrl,
      src: src.substring(0, 50)
    });
    
    if (urlToLookup) {
      // Store original URL
      originalUrls.set(img, urlToLookup);
      
      // Try to get base64 URL from map - try multiple variations
      let base64Url = imageUrlMap.get(urlToLookup);
      let foundVariation: string | null = null;
      
      // If not found, try all URL variations
      if (!base64Url) {
        const variations = getUrlVariations(urlToLookup);
        console.log(`🔄 [Image ${imgIndex}] Trying ${variations.length} variations for lookup`);
        
        for (const variation of variations) {
          base64Url = imageUrlMap.get(variation);
          if (base64Url) {
            foundVariation = variation;
            console.log(`  ✅ Found with variation:`, variation.substring(0, 50));
            break;
          }
        }
        
        // If still not found, try more aggressive matching for S3 URLs
        if (!base64Url && (urlToLookup.includes('keplo-images') || urlToLookup.includes('.s3.amazonaws.com'))) {
          console.log(`🔍 [Image ${imgIndex}] Trying S3 URL pattern matching`);
          
          // Try to find by S3 key pattern
          const s3Pattern = urlToLookup.match(/keplo-images[^?]*/);
          if (s3Pattern) {
            for (const [key, value] of imageUrlMap.entries()) {
              if (key.includes(s3Pattern[0])) {
                base64Url = value;
                foundVariation = key;
                console.log(`  ✅ Found by S3 pattern match:`, key.substring(0, 50));
                break;
              }
            }
          }
        }
        
        // If still not found, try matching by brief-elements ID
        if (!base64Url && urlToLookup.includes('/api/brief-elements/')) {
          const elementMatch = urlToLookup.match(/brief-elements\/(\d+)/);
          if (elementMatch) {
            const elementId = elementMatch[1];
            console.log(`🔍 [Image ${imgIndex}] Trying brief-elements ID match: ${elementId}`);
            
            for (const [key, value] of imageUrlMap.entries()) {
              if (key.includes(`brief-elements/${elementId}`)) {
                base64Url = value;
                foundVariation = key;
                console.log(`  ✅ Found by element ID match:`, key.substring(0, 50));
                break;
              }
            }
          }
        }
      } else {
        console.log(`  ✅ Found directly in map`);
      }
      
      // Special handling for user product image
      if (isUserProduct) {
        console.log(`🎯 [Image ${imgIndex}] User product image base64:`, {
          found: !!base64Url,
          foundWith: foundVariation || 'direct match',
          urlToLookup: urlToLookup.substring(0, 100)
        });
        
        if (!base64Url) {
          console.error(`❌ Failed to find base64 for user product image:`, urlToLookup);
          console.log('Available keys in map (first 10):', 
            Array.from(imageUrlMap.keys()).slice(0, 10).map(k => k.substring(0, 100))
          );
        }
      }
      
      if (base64Url) {
        img.src = base64Url;
        // Also set as attribute to ensure it's captured
        img.setAttribute('src', base64Url);
        
        // Remove srcset which might interfere
        img.removeAttribute('srcset');
        
        // Set crossOrigin to anonymous to avoid CORS issues
        img.crossOrigin = 'anonymous';
        
        console.log(`✅ [Image ${imgIndex}] Converted ${isUserProduct ? 'USER PRODUCT' : 'image'}: ${urlToLookup.substring(0, 50)}...`);
      } else {
        console.warn(`⚠️ [Image ${imgIndex}] No base64 found for image: ${urlToLookup.substring(0, 50)}...`);
        
        // As a last resort, try to convert individually
        console.log(`🔄 [Image ${imgIndex}] Attempting individual conversion as fallback`);
        try {
          const fallbackBase64 = await convertImageToBase64(urlToLookup);
          if (fallbackBase64 && fallbackBase64 !== 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==') {
            img.src = fallbackBase64;
            img.setAttribute('src', fallbackBase64);
            img.removeAttribute('srcset');
            img.crossOrigin = 'anonymous';
            console.log(`✅ [Image ${imgIndex}] Fallback conversion successful`);
          }
        } catch (fallbackError) {
          console.error(`❌ [Image ${imgIndex}] Fallback conversion failed:`, fallbackError);
        }
      }
    }
  }
  
  console.log(`✅ Converted ${images.length} images to base64`);
  
  // Wait for all images to load with their new base64 sources
  await waitForImagesToLoad(element);
  
  return originalUrls;
}

/**
 * Waits for all images in an element to fully load
 * @param element The DOM element containing images
 * @returns Promise that resolves when all images are loaded
 */
async function waitForImagesToLoad(element: HTMLElement): Promise<void> {
  const images = element.querySelectorAll('img');
  const promises: Promise<void>[] = [];
  
  images.forEach((img) => {
    if (!img.complete || img.naturalHeight === 0) {
      promises.push(
        new Promise<void>((resolve) => {
          const onLoad = () => {
            img.removeEventListener('load', onLoad);
            img.removeEventListener('error', onError);
            resolve();
          };
          
          const onError = () => {
            img.removeEventListener('load', onLoad);
            img.removeEventListener('error', onError);
            console.warn('Image failed to load:', img.src?.substring(0, 50));
            resolve(); // Resolve anyway to not block
          };
          
          img.addEventListener('load', onLoad);
          img.addEventListener('error', onError);
          
          // Timeout after 3 seconds
          setTimeout(() => {
            img.removeEventListener('load', onLoad);
            img.removeEventListener('error', onError);
            resolve();
          }, 3000);
        })
      );
    }
  });
  
  if (promises.length > 0) {
    console.log(`⏳ Waiting for ${promises.length} images to load...`);
    await Promise.all(promises);
    console.log('✅ All images loaded');
  }
}

/**
 * Captures a screenshot of a DOM element with all images converted to base64
 * @param element The DOM element to capture
 * @param options Optional configuration for the capture
 * @returns Promise<string> Base64 encoded image string
 */
export async function captureElementScreenshot(
  element: HTMLElement,
  options: CaptureOptions = {}
): Promise<string> {
  const { 
    quality = 0.95,
    pixelRatio = 2,
    highQuality = true 
  } = options;

  // Clone the element to avoid modifying the original
  const clonedElement = element.cloneNode(true) as HTMLElement;
  
  // Create a temporary container for the clone
  const container = document.createElement('div');
  container.style.position = 'absolute';
  container.style.left = '-9999px';
  container.style.top = '0';
  container.style.width = element.offsetWidth + 'px';
  container.style.visibility = 'hidden';
  container.style.pointerEvents = 'none';
  document.body.appendChild(container);
  container.appendChild(clonedElement);

  try {
    console.log('📸 Starting screenshot capture...');
    
    // Convert all images to base64 in the cloned element
    await convertAllImagesToBase64(clonedElement);
    
    // Force layout recalculation
    clonedElement.offsetHeight;
    
    // Wait a bit for rendering to stabilize
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // Get the actual dimensions of the cloned element
    const rect = clonedElement.getBoundingClientRect();
    const scrollHeight = clonedElement.scrollHeight;
    const scrollWidth = clonedElement.scrollWidth;
    
    console.log('📐 Element dimensions:', {
      width: Math.max(rect.width, scrollWidth),
      height: Math.max(rect.height, scrollHeight),
      pixelRatio
    });
    
    // Configure html-to-image options
    const captureOptions = {
      backgroundColor: '#ffffff',
      pixelRatio: highQuality ? pixelRatio : 1,
      quality,
      width: Math.max(rect.width, scrollWidth),
      height: Math.max(rect.height, scrollHeight),
      cacheBust: false,
      preferredFontFormat: 'woff2' as const,
      includeQueryParams: false,
      imagePlaceholder: undefined,
      filter: (node: Node) => {
        if (node instanceof Element) {
          // Exclude any elements marked to be excluded
          if (node.hasAttribute('data-screenshot-exclude')) {
            return false;
          }
          // Exclude scripts and styles
          if (node.tagName === 'SCRIPT' || node.tagName === 'STYLE') {
            return false;
          }
        }
        return true;
      },
      style: {
        transform: 'none',
        position: 'static'
      }
    };
    
    // Use toPng for best quality
    const dataUrl = await htmlToImage.toPng(clonedElement, captureOptions);
    
    console.log('✅ Screenshot captured successfully');
    
    return dataUrl;
  } catch (error) {
    console.error('Error capturing screenshot:', error);
    throw new Error('Failed to capture screenshot: ' + (error as Error).message);
  } finally {
    // Clean up the temporary container
    document.body.removeChild(container);
  }
}

/**
 * Captures the SERP preview area with all images converted to base64
 * @returns Promise<string> Base64 encoded image string
 */
export async function captureSerpPreview(): Promise<string> {
  const serpElement = document.querySelector('[data-serp-preview]') as HTMLElement;
  
  if (!serpElement) {
    throw new Error('SERP preview element not found');
  }

  // Clone the element for manipulation
  const clonedElement = serpElement.cloneNode(true) as HTMLElement;
  
  // Create a temporary container
  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.left = '0';
  container.style.top = '0';
  container.style.width = '100%';
  container.style.height = '100%';
  container.style.backgroundColor = 'white';
  container.style.zIndex = '999999';
  container.style.overflow = 'auto';
  container.style.display = 'flex';
  container.style.justifyContent = 'center';
  container.style.padding = '20px';
  document.body.appendChild(container);
  container.appendChild(clonedElement);

  // Make sure the cloned element is visible and properly sized
  clonedElement.style.visibility = 'visible';
  clonedElement.style.opacity = '1';
  clonedElement.style.maxWidth = 'none';
  clonedElement.style.width = 'auto';
  clonedElement.style.height = 'auto';

  try {
    console.log('📸 Capturing SERP preview...');
    
    // Hide any UI overlays in the clone
    const overlaysToHide = clonedElement.querySelectorAll('[data-screenshot-exclude]');
    overlaysToHide.forEach(el => {
      (el as HTMLElement).style.display = 'none';
    });

    // Find and ensure user's product image is properly loaded
    const userProductImage = clonedElement.querySelector('img[data-is-user-product="true"]') as HTMLImageElement;
    if (userProductImage) {
      // Get the user's image URL from data attribute if available
      const userImageUrl = userProductImage.getAttribute('data-user-image-url');
      if (userImageUrl) {
        console.log('🎯 Found user product image with URL:', userImageUrl.substring(0, 100));
        // IMPORTANT: Don't overwrite the src - it's already been converted to base64!
        // The image has been successfully converted to base64 earlier in the process
        // Overwriting it here with the original URL would cause CORS issues
        console.log('✅ Keeping base64 version of user product image, not overwriting with original URL');
      }
      
      // Add red border to highlight
      userProductImage.style.border = '4px solid #ff0000';
      userProductImage.style.boxSizing = 'border-box';
      
      // Ensure the image is visible
      userProductImage.style.opacity = '1';
      userProductImage.style.visibility = 'visible';
      userProductImage.style.display = 'block';
    } else {
      console.warn('⚠️ User product image not found in SERP preview');
    }
    
    // Also add red border to any other user product indicators
    const userProductSelectors = [
      '[data-selected-product]',
      '[data-user-product]',
      '.user-product-image',
      'img.ring-keplo-purple'
    ];
    
    userProductSelectors.forEach(selector => {
      const elements = clonedElement.querySelectorAll(selector);
      elements.forEach(el => {
        const imgElement = el.querySelector('img') || (el.tagName === 'IMG' ? el : null);
        if (imgElement instanceof HTMLElement && imgElement !== userProductImage) {
          imgElement.style.border = '4px solid #ff0000';
          imgElement.style.boxSizing = 'border-box';
        }
      });
    });
    
    // Convert all images to base64
    await convertAllImagesToBase64(clonedElement);
    
    // Force layout recalculation
    clonedElement.offsetHeight;
    
    // Wait for rendering
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // Get actual dimensions
    const scrollHeight = clonedElement.scrollHeight;
    const scrollWidth = clonedElement.scrollWidth;
    const rect = clonedElement.getBoundingClientRect();
    
    console.log('📐 SERP dimensions:', {
      width: Math.max(rect.width, scrollWidth),
      height: Math.max(rect.height, scrollHeight)
    });
    
    // Capture with dynamic dimensions
    const captureOptions = {
      backgroundColor: '#ffffff',
      pixelRatio: 2,
      quality: 0.95,
      width: Math.max(rect.width, scrollWidth),
      height: Math.max(rect.height, scrollHeight),
      cacheBust: false,
      filter: (node: Node) => {
        if (node instanceof Element) {
          if (node.hasAttribute('data-screenshot-exclude')) {
            return false;
          }
          if (node.tagName === 'SCRIPT' || node.tagName === 'STYLE') {
            return false;
          }
        }
        return true;
      }
    };
    
    const dataUrl = await htmlToImage.toPng(clonedElement, captureOptions);
    
    console.log('✅ SERP screenshot captured successfully');
    
    return dataUrl;
  } catch (error) {
    console.error('Error capturing SERP preview:', error);
    throw new Error('Failed to capture SERP preview: ' + (error as Error).message);
  } finally {
    // Clean up
    document.body.removeChild(container);
  }
}

/**
 * Converts a base64 image to a File object for upload
 * @param base64 Base64 encoded image string
 * @param filename Optional filename for the file
 * @returns File object
 */
export function base64ToFile(base64: string, filename: string = 'screenshot.png'): File {
  // Remove data URL prefix if present
  const base64Data = base64.replace(/^data:image\/(png|jpeg|jpg);base64,/, '');
  
  // Convert base64 to binary
  const binaryString = atob(base64Data);
  const bytes = new Uint8Array(binaryString.length);
  
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  
  // Create blob and file
  const blob = new Blob([bytes], { type: 'image/png' });
  return new File([blob], filename, { type: 'image/png' });
}

/**
 * Downloads a screenshot to the user's device
 * @param base64 Base64 encoded image
 * @param filename Filename for the download
 */
export function downloadScreenshot(base64: string, filename: string = 'serp-preview.png'): void {
  const link = document.createElement('a');
  link.href = base64;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}