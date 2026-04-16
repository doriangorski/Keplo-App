import fetch, { Response } from 'node-fetch';

// Amazon image URL suffixes to try for different image sizes
const AMAZON_SUFFIXES = [
  '', // Original URL without modification
  '._AC_UL320_',
  '._AC_UL160_',
  '._AC_UL400_',
  '._AC_UL640_',
  '._AC_SX300_',
  '._AC_SY200_',
  '._AC_US200_'
];

// Desktop User-Agent headers for fetching images
const IMAGE_FETCH_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept': 'image/webp,image/apng,image/*,*/*;q=0.8',
  'Accept-Encoding': 'gzip, deflate, br',
  'Accept-Language': 'en-US,en;q=0.9',
  'Cache-Control': 'no-cache',
  'Pragma': 'no-cache'
};

/**
 * Fetches an image URL with Amazon fallback logic.
 * For Amazon images, tries multiple URL suffixes if the original fails.
 * For S3/CloudFront URLs (our own assets), fetches without Amazon headers.
 * For other images, just tries the original URL with standard headers.
 * 
 * @param imageUrl - The image URL to fetch
 * @returns A Response object if successful, null if all attempts fail
 */
export async function fetchImageWithAmazonFallback(imageUrl: string): Promise<Response | null> {
  // Check if this is our own S3/CloudFront URL
  const isOurS3Asset = imageUrl.includes('keplo-images') || 
                       imageUrl.includes('.s3.amazonaws.com') ||
                       imageUrl.includes('.s3-') ||
                       imageUrl.includes('cloudfront.net');
  
  if (isOurS3Asset) {
    // For our S3 assets, fetch without any special headers to respect bucket policy
    try {
      console.log(`🔄 Fetching our S3 asset: ${imageUrl}`);
      const response = await fetch(imageUrl, {
        headers: {
          'Accept': 'image/*,*/*;q=0.8',
          // Don't include User-Agent or Referer that might violate bucket policy
        }
      });
      
      if (response.ok) {
        console.log(`✅ Successfully fetched S3 asset`);
        return response;
      } else {
        console.log(`❌ Failed to fetch S3 asset: ${response.status} ${response.statusText}`);
        // Log more details for S3 failures to aid debugging
        console.error(`S3 fetch failed - URL: ${imageUrl}, Status: ${response.status}, Headers: ${JSON.stringify(response.headers.raw())}`);
        return null;
      }
    } catch (error) {
      console.error(`❌ Error fetching S3 asset:`, error);
      return null;
    }
  }
  
  // Check if this is an Amazon image URL
  const isAmazonImage = imageUrl.includes('m.media-amazon.com') || 
                        imageUrl.includes('images-na.ssl-images-amazon.com');
  
  if (!isAmazonImage) {
    // For non-Amazon, non-S3 images, just try the original URL
    try {
      console.log(`🔄 Fetching external image: ${imageUrl}`);
      const response = await fetch(imageUrl, { headers: IMAGE_FETCH_HEADERS });
      
      if (response.ok) {
        console.log(`✅ Successfully fetched external image`);
        return response;
      } else {
        console.log(`❌ Failed to fetch external image: ${response.status} ${response.statusText}`);
        return null;
      }
    } catch (error) {
      console.error(`❌ Error fetching external image:`, error);
      return null;
    }
  }
  
  // For Amazon images, try multiple suffixes
  console.log(`🔄 Processing Amazon image: ${imageUrl}`);
  
  // Extract the base URL and file extension
  const baseUrl = imageUrl.replace(/\._[A-Z0-9_]+_\./, '.'); // Remove existing suffix
  const fileExtMatch = baseUrl.match(/\.(jpg|jpeg|png|gif|webp)$/i);
  const fileExt = fileExtMatch ? fileExtMatch[0] : '.jpg';
  const baseWithoutExt = baseUrl.replace(/\.(jpg|jpeg|png|gif|webp)$/i, '');
  
  // Try each suffix
  for (const suffix of AMAZON_SUFFIXES) {
    const testUrl = suffix ? `${baseWithoutExt}${suffix}${fileExt}` : imageUrl;
    console.log(`🔄 Trying Amazon image URL with suffix "${suffix || 'original'}": ${testUrl}`);
    
    try {
      const response = await fetch(testUrl, { headers: IMAGE_FETCH_HEADERS });
      
      if (response.ok) {
        console.log(`✅ Successfully fetched Amazon image with suffix: ${suffix || 'original'}`);
        return response;
      } else {
        console.log(`❌ Failed with suffix ${suffix || 'original'}: ${response.status} ${response.statusText}`);
      }
    } catch (error) {
      console.log(`❌ Error with suffix ${suffix || 'original'}:`, error);
    }
  }
  
  console.error(`❌ Failed to fetch Amazon image after trying all ${AMAZON_SUFFIXES.length} suffixes`);
  return null;
}

/**
 * Gets the image fetch headers for direct use
 */
export function getImageFetchHeaders() {
  return { ...IMAGE_FETCH_HEADERS };
}