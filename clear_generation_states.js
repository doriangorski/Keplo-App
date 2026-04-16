/**
 * Clear Generation States Script
 * Clears any stuck generation states that might be blocking buttons
 */

console.log('🔄 Clearing stuck generation states for Brief #201...');

// Clear any localStorage items related to generation states
if (typeof localStorage !== 'undefined') {
  const keysToRemove = [];
  
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && (
      key.includes('_state_') || 
      key.includes('generation') || 
      key.includes('loading') ||
      key.includes('hero_') ||
      key.includes('listing_') ||
      key.includes('aplus_') ||
      key.includes('aws_loading')
    )) {
      keysToRemove.push(key);
    }
  }
  
  keysToRemove.forEach(key => {
    localStorage.removeItem(key);
    console.log('✅ Cleared localStorage:', key);
  });
  
  console.log(`✅ Removed ${keysToRemove.length} localStorage items`);
}

// Clear any sessionStorage items related to generation states
if (typeof sessionStorage !== 'undefined') {
  const sessionKeysToRemove = [];
  
  for (let i = 0; i < sessionStorage.length; i++) {
    const key = sessionStorage.key(i);
    if (key && (
      key.includes('_state_') || 
      key.includes('generation') || 
      key.includes('loading') ||
      key.includes('hero_') ||
      key.includes('listing_') ||
      key.includes('aplus_') ||
      key.includes('aws_loading')
    )) {
      sessionKeysToRemove.push(key);
    }
  }
  
  sessionKeysToRemove.forEach(key => {
    sessionStorage.removeItem(key);
    console.log('✅ Cleared sessionStorage:', key);
  });
  
  console.log(`✅ Removed ${sessionKeysToRemove.length} sessionStorage items`);
}

console.log('🎉 Generation state clearing complete!');
console.log('🔄 Refresh the page to see if buttons are now unlocked.');