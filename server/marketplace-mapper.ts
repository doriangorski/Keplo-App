/**
 * Marketplace mapping utility for converting internal marketplace codes to N8N format
 */

export const mapMarketplaceForN8N = (marketplace: string): string => {
  const marketplaceMap: { [key: string]: string } = {
    'us': 'us',
    'uk': 'uk', 
    'de': 'de',
    'fr': 'fr',
    'it': 'it',
    'es': 'es',
    'ca': 'ca',
    'au': 'au',
    'jp': 'jp',
    'mx': 'mx',
    'in': 'in',
    // Add other N8N supported marketplaces
    'br': 'br',
    'ae': 'ae',
    'eg': 'eg',
    'nl': 'nl',
    'sa': 'sa',
    'se': 'se',
    'tr': 'tr',
    'sg': 'sg',
    'cn': 'cn',
    'pl': 'pl',
    'be': 'be'
  };
  return marketplaceMap[marketplace] || marketplace;
};