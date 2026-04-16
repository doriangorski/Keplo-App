export interface BriefElement {
  id: number;
  elementType: string;
  elementIndex: number;
  title: string;
  [key: string]: any;
}

export function getDefaultElementTitle(element: BriefElement, positionInGroup?: number): string {
  if (element.elementType === 'aplus_module') {
    if (typeof positionInGroup === 'number') {
      return `Module ${positionInGroup + 1}`;
    }
    if (element.elementIndex < 7) {
      return `Module ${element.elementIndex}`;
    } else {
      const moduleNumber = element.elementIndex - 6;
      return `Module ${moduleNumber}`;
    }
  }
  
  if (element.elementType === 'listing_image') {
    if (typeof positionInGroup === 'number') {
      return `Listing Image ${positionInGroup + 2}`;
    }
    if (element.elementIndex >= 1 && element.elementIndex <= 6) {
      return `Listing Image ${element.elementIndex + 1}`;
    }
    return `Listing Image ${element.elementIndex + 1}`;
  }
  
  if (element.elementType === 'hero') {
    return 'Hero Image';
  }

  return element.title;
}

export function getElementDisplayTitle(element: BriefElement, positionInGroup?: number): string {
  const defaultTitle = getDefaultElementTitle(element, positionInGroup);

  if (element.title && element.title !== defaultTitle) {
    return element.title;
  }

  return defaultTitle;
}

export function getElementFileSafeTitle(element: BriefElement, positionInGroup?: number): string {
  const displayTitle = getElementDisplayTitle(element, positionInGroup);
  return displayTitle.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_]/g, '');
}