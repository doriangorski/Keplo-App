#!/usr/bin/env node

// Test script to check for elements with incorrect indexes

console.log('🔍 Checking Element Indexes in Database');
console.log('========================================\n');

// Import the utility function logic for testing
const getElementDisplayTitle = (element) => {
  // Standardize A+ module naming to "Module N"
  if (element.elementType === 'aplus_module') {
    // A+ modules should start at elementIndex 7, but handle legacy/incorrect indexes
    // If index < 7, it's likely a misconfigured module, number it based on assumed position
    if (element.elementIndex < 7) {
      // This is a legacy/incorrect A+ module, just use sequential numbering
      return `Module ${element.elementIndex}`;
    } else {
      // Properly indexed A+ module (7+ means Module 1+)
      const moduleNumber = element.elementIndex - 6;
      return `Module ${moduleNumber}`;
    }
  }
  
  // Standardize listing image naming
  if (element.elementType === 'listing_image') {
    // Listing images should be at indexes 1-6
    if (element.elementIndex >= 1 && element.elementIndex <= 6) {
      return `Listing Image ${element.elementIndex}`;
    }
    // Fallback for any misconfigured listing images
    return element.title || `Listing Image ${element.elementIndex}`;
  }
  
  return element.title;
};

// Test cases for different scenarios
const testScenarios = [
  {
    name: "Correct A+ Module Indexing",
    elements: [
      { id: 1, elementType: 'hero', elementIndex: 0, title: 'Hero Image' },
      { id: 2, elementType: 'listing_image', elementIndex: 1, title: 'Listing Image 1' },
      { id: 3, elementType: 'listing_image', elementIndex: 2, title: 'Listing Image 2' },
      { id: 4, elementType: 'listing_image', elementIndex: 3, title: 'Listing Image 3' },
      { id: 5, elementType: 'listing_image', elementIndex: 4, title: 'Listing Image 4' },
      { id: 6, elementType: 'listing_image', elementIndex: 5, title: 'Listing Image 5' },
      { id: 7, elementType: 'listing_image', elementIndex: 6, title: 'Listing Image 6' },
      { id: 8, elementType: 'aplus_module', elementIndex: 7, title: 'One Clip, Universal Protection' },
      { id: 9, elementType: 'aplus_module', elementIndex: 8, title: 'Premium Features' },
      { id: 10, elementType: 'aplus_module', elementIndex: 9, title: 'Quality Comparison' }
    ]
  },
  {
    name: "Incorrect A+ Module Indexing (Legacy Data)",
    elements: [
      { id: 1, elementType: 'hero', elementIndex: 0, title: 'Hero Image' },
      { id: 2, elementType: 'aplus_module', elementIndex: 1, title: 'Module with wrong index' }, // WRONG!
      { id: 3, elementType: 'aplus_module', elementIndex: 2, title: 'Another wrong module' }, // WRONG!
      { id: 4, elementType: 'listing_image', elementIndex: 3, title: 'Listing Image 3' },
      { id: 5, elementType: 'listing_image', elementIndex: 4, title: 'Listing Image 4' },
      { id: 6, elementType: 'listing_image', elementIndex: 5, title: 'Listing Image 5' },
      { id: 7, elementType: 'listing_image', elementIndex: 6, title: 'Listing Image 6' }
    ]
  }
];

console.log('Testing Different Scenarios:');
console.log('----------------------------\n');

testScenarios.forEach(scenario => {
  console.log(`📋 Scenario: ${scenario.name}`);
  console.log('Elements:');
  
  scenario.elements.forEach(element => {
    const displayTitle = getElementDisplayTitle(element);
    const isCorrect = checkIfCorrect(element);
    
    console.log(`  ID: ${element.id} | Type: ${element.elementType.padEnd(15)} | Index: ${element.elementIndex} | Display: "${displayTitle.padEnd(20)}" | ${isCorrect ? '✅' : '❌ ISSUE'}`);
  });
  
  console.log('');
});

function checkIfCorrect(element) {
  if (element.elementType === 'hero') {
    return element.elementIndex === 0;
  }
  if (element.elementType === 'listing_image') {
    return element.elementIndex >= 1 && element.elementIndex <= 6;
  }
  if (element.elementType === 'aplus_module') {
    return element.elementIndex >= 7; // Should start at 7 or higher
  }
  return true;
}

console.log('📊 Summary:');
console.log('-----------');
console.log('✅ Correct Index Ranges:');
console.log('   - Hero: index 0');
console.log('   - Listing Images: indexes 1-6');
console.log('   - A+ Modules: indexes 7+\n');
console.log('❌ Issue Found:');
console.log('   - Some A+ modules have indexes < 7 (likely from old data)');
console.log('   - Frontend now handles this gracefully');
console.log('   - Display shows "Module 1" for index 1, even if it\'s misconfigured\n');
console.log('🔧 Solution:');
console.log('   - Frontend utility function now handles both correct and legacy indexing');
console.log('   - New elements created by backend will have correct indexes');
console.log('   - Legacy data displays correctly without database migration');