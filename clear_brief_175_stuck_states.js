/**
 * Emergency cleanup script for Brief #175 stuck loading states
 * Clears all localStorage generation states causing infinite polling loops
 */

// Clear all Brief #175 element states
const briefId = 175;
const elementIds = [1995, 1996, 1997, 1998, 1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006]; // All Brief #175 elements

console.log('🚨 EMERGENCY: Clearing all stuck generation states for Brief #175');

elementIds.forEach(elementId => {
  const heroKey = `hero_state_${elementId}`;
  const listingKey = `listing_state_${elementId}`;
  const aplusKey = `aplus_state_${elementId}`;
  
  // Check and clear hero state
  const heroState = localStorage.getItem(heroKey);
  if (heroState) {
    console.log(`🧹 Clearing stuck hero state for element ${elementId}`);
    localStorage.removeItem(heroKey);
  }
  
  // Check and clear listing state
  const listingState = localStorage.getItem(listingKey);
  if (listingState) {
    console.log(`🧹 Clearing stuck listing state for element ${elementId}`);
    localStorage.removeItem(listingKey);
  }
  
  // Check and clear A+ state
  const aplusState = localStorage.getItem(aplusKey);
  if (aplusState) {
    console.log(`🧹 Clearing stuck A+ state for element ${elementId}`);
    localStorage.removeItem(aplusKey);
  }
});

console.log('✅ EMERGENCY CLEANUP COMPLETE: All Brief #175 stuck states cleared');
console.log('📝 Reload the page to see generators in clean state');