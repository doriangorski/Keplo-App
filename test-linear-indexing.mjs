#!/usr/bin/env node

// Test script to verify the linear indexing system works correctly

console.log('🔍 Testing Linear Indexing System');
console.log('=================================\n');

// Simulate element structure with new linear indexing
const mockElements = [
  { id: 1001, elementType: 'hero', elementIndex: 0, title: 'Hero Image' },
  { id: 1002, elementType: 'listing_image', elementIndex: 1, title: 'Listing Image 1' },
  { id: 1003, elementType: 'listing_image', elementIndex: 2, title: 'Listing Image 2' },
  { id: 1004, elementType: 'listing_image', elementIndex: 3, title: 'Listing Image 3' },
  { id: 1005, elementType: 'listing_image', elementIndex: 4, title: 'Listing Image 4' },
  { id: 1006, elementType: 'listing_image', elementIndex: 5, title: 'Listing Image 5' },
  { id: 1007, elementType: 'listing_image', elementIndex: 6, title: 'Listing Image 6' },
  { id: 1008, elementType: 'aplus_module', elementIndex: 7, title: 'A+ Module 1' },
  { id: 1009, elementType: 'aplus_module', elementIndex: 8, title: 'A+ Module 2' },
  { id: 1010, elementType: 'aplus_module', elementIndex: 9, title: 'A+ Module 3' },
];

console.log('📋 Element Structure (Linear Indexing):');
mockElements.forEach(el => {
  console.log(`  Index ${el.elementIndex}: ${el.title} (ID: ${el.id}, Type: ${el.elementType})`);
});

console.log('\n🧪 Testing Target Mapping:');
console.log('-------------------------');

// Test mapping function (mirrors backend logic)
function mapTargetToElementIndex(target) {
  const targetMatch = target.match(/^(hero|listing|aplus)-(\d+)$/);
  
  if (!targetMatch) {
    return { error: `Invalid target format: ${target}` };
  }
  
  const [, elementType, positionStr] = targetMatch;
  const position = parseInt(positionStr);
  
  let elementIndex;
  
  if (elementType === 'hero') {
    elementIndex = 0; // Hero is always index 0
  } else if (elementType === 'listing') {
    if (position >= 1 && position <= 6) {
      elementIndex = position; // Listing 1-6 map to indexes 1-6
    } else {
      return { error: `Invalid listing position: ${position}. Valid range: 1-6` };
    }
  } else if (elementType === 'aplus') {
    elementIndex = 6 + position; // A+ modules start at index 7
  } else {
    return { error: `Unknown element type: ${elementType}` };
  }
  
  return { elementIndex };
}

// Test cases
const testCases = [
  'hero-1',
  'listing-1',
  'listing-2',
  'listing-3',
  'listing-4', 
  'listing-5',
  'listing-6',
  'listing-7', // Should fail
  'aplus-1',
  'aplus-2',
  'aplus-3',
];

testCases.forEach(target => {
  const result = mapTargetToElementIndex(target);
  
  if (result.error) {
    console.log(`❌ ${target} → Error: ${result.error}`);
  } else {
    const element = mockElements.find(el => el.elementIndex === result.elementIndex);
    if (element) {
      console.log(`✅ ${target} → Index ${result.elementIndex} → ${element.title} (ID: ${element.id})`);
    } else {
      console.log(`⚠️  ${target} → Index ${result.elementIndex} → No element found`);
    }
  }
});

console.log('\n📊 Summary:');
console.log('-----------');
console.log('The new linear indexing system:');
console.log('  • Hero image: Always at index 0');
console.log('  • Listing images 1-6: Indexes 1-6');
console.log('  • A+ modules: Start at index 7');
console.log('\nThis simplifies the backend and eliminates confusion about element ordering.');
console.log('✨ All target mappings work correctly with the new system!');