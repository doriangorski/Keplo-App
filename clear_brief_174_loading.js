/**
 * Emergency Brief #174 Loading State Cleaner
 * Clears all stuck localStorage states causing infinite polling
 */

// Clear all localStorage states for Brief #174 elements
const briefId = 174;
const elementIds = [1985, 1994, 1993, 1983, 1992, 1982, 1989, 1987, 1991, 1986, 1984, 1990, 1988];

elementIds.forEach(elementId => {
  // Clear all possible state keys for this element
  localStorage.removeItem(`hero_state_${elementId}`);
  localStorage.removeItem(`listing_state_${elementId}`);
  localStorage.removeItem(`aplus_state_${elementId}`);
  
  console.log(`Cleared loading states for element ${elementId}`);
});

console.log('✅ All Brief #174 loading states cleared. Refresh the page to see results.');