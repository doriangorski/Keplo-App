/**
 * Shared utilities for handling image URLs consistently across the application
 */

/**
 * Normalizes an image URL for consistent handling across render and screenshot capture.
 * This ensures the same URL format is used for both display and base64 conversion.
 * 
 * @param imageUrl The raw image URL to normalize
 * @returns The normalized/proxied URL
 */
export function normalizeImageUrl(imageUrl: string): string {
  if (!imageUrl) return imageUrl;
  
  // If already proxied, return as-is to avoid double-proxying
  if (imageUrl.includes('/api/image-proxy')) {
    return imageUrl;
  }
  
  // Fix Amazon image URLs before proxying
  if (imageUrl.includes('m.media-amazon.com')) {
    imageUrl = imageUrl.replace(/_AC_SL\d+_/g, '_AC_UL320_');
    imageUrl = imageUrl.replace(/_AC_S[XY]\d+_/g, '_AC_UL320_');
  }
  
  // NOTE: For screenshot capture, we don't want to proxy internal API URLs
  // because they will be converted to base64 directly by the backend
  // Only proxy external URLs for CORS bypass
  
  // Check if it's an external URL that needs proxying
  if (imageUrl.startsWith('http') && !imageUrl.includes(window.location.hostname)) {
    // Don't proxy our own backend URLs
    if (imageUrl.includes('/api/brief-elements/')) {
      return imageUrl;
    }
    return `/api/image-proxy?url=${encodeURIComponent(imageUrl)}`;
  }
  
  return imageUrl;
}

/**
 * Gets all possible URL variations for lookup purposes
 * @param url The URL to get variations for
 * @returns An array of URL variations to try for lookups
 */
export function getUrlVariations(url: string): string[] {
  const variations: string[] = [url];
  
  // Add normalized version if different
  const normalized = normalizeImageUrl(url);
  if (normalized !== url) {
    variations.push(normalized);
  }
  
  // Add absolute version for relative URLs
  if (url.startsWith('/api/')) {
    variations.push(`${window.location.origin}${url}`);
    // Also add localhost and replit.dev variations for development
    variations.push(`http://localhost:5000${url}`);
    variations.push(`https://localhost:5000${url}`);
  }
  
  // Add absolute version of normalized URL if it's relative
  if (normalized.startsWith('/api/')) {
    variations.push(`${window.location.origin}${normalized}`);
  }
  
  // For proxied URLs, also add the original URL without proxy
  if (url.includes('/api/image-proxy?url=')) {
    try {
      const urlParams = new URLSearchParams(url.split('?')[1]);
      const originalUrl = urlParams.get('url');
      if (originalUrl) {
        variations.push(decodeURIComponent(originalUrl));
        variations.push(originalUrl);
      }
    } catch (e) {
      // Ignore parsing errors
    }
  }
  
  // For S3 URLs, add variations with and without protocol
  if (url.includes('keplo-images') || url.includes('.s3.amazonaws.com') || url.includes('.s3-')) {
    const withoutProtocol = url.replace(/^https?:\/\//, '');
    variations.push(withoutProtocol);
    variations.push(`https://${withoutProtocol}`);
    variations.push(`http://${withoutProtocol}`);
    
    // Also add CloudFront variations if it's an S3 URL
    if (url.includes('.s3.amazonaws.com')) {
      const cloudFrontUrl = url.replace('.s3.amazonaws.com', '.cloudfront.net');
      variations.push(cloudFrontUrl);
    }
  }
  
  // For brief-elements URLs, add path-only version
  if (url.includes('/api/brief-elements/')) {
    const pathMatch = url.match(/(\/api\/brief-elements\/\d+\/\w+)/);
    if (pathMatch) {
      variations.push(pathMatch[1]);
      variations.push(`${window.location.origin}${pathMatch[1]}`);
    }
  }
  
  return [...new Set(variations)]; // Remove duplicates
}