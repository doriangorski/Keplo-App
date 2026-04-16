/**
 * Emergency cleanup script for Brief #174 stuck loading states
 * Clears all localStorage generation states causing infinite polling loops
 */

// Clear all Brief #174 element states
const briefId = 174;
const elementIds = [1985, 1982, 1983, 1984, 1986, 1987, 1988, 1989, 1990, 1991, 1992]; // All Brief #174 elements

console.log('🚨 EMERGENCY: Clearing all stuck generation states for Brief #174');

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

console.log('✅ EMERGENCY CLEANUP COMPLETE: All Brief #174 stuck states cleared');
console.log('📝 Reload the page to see generators in clean state');