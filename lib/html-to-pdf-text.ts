import { rgb, RGB } from 'pdf-lib';

export interface TextSegment {
  text: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  color?: RGB;
}

export function parseHtmlToSegments(html: string): TextSegment[] {
  if (!html?.trim()) return [];
  
  // Remove HTML tags but preserve formatting info
  const segments: TextSegment[] = [];
  
  // Strip out <p> and <br> tags, convert to newlines
  let processed = html
    .replace(/<\/p>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<p[^>]*>/gi, '');
  
  // Parse formatting tags - including mark tags for highlights
  const tagRegex = /<(\/?)(\w+)([^>]*)>/g;
  let lastIndex = 0;
  let currentBold = false;
  let currentItalic = false;
  let currentUnderline = false;
  let currentColor: RGB | undefined = undefined;
  
  const matches = [...processed.matchAll(tagRegex)];
  
  for (let i = 0; i < matches.length; i++) {
    const match = matches[i];
    const [fullMatch, closing, tagName, attributes] = match;
    const matchIndex = match.index!;
    
    // Add text before this tag
    if (matchIndex > lastIndex) {
      const text = processed.substring(lastIndex, matchIndex);
      if (text) {
        segments.push({
          text: decodeHtmlEntities(text),
          bold: currentBold,
          italic: currentItalic,
          underline: currentUnderline,
          color: currentColor,
        });
      }
    }
    
    // Update formatting state
    if (closing === '/') {
      // Closing tag
      if (tagName.toLowerCase() === 'strong' || tagName.toLowerCase() === 'b') {
        currentBold = false;
      } else if (tagName.toLowerCase() === 'em' || tagName.toLowerCase() === 'i') {
        currentItalic = false;
      } else if (tagName.toLowerCase() === 'u') {
        currentUnderline = false;
      } else if (tagName.toLowerCase() === 'span' || tagName.toLowerCase() === 'mark') {
        currentColor = undefined;
      }
    } else {
      // Opening tag
      if (tagName.toLowerCase() === 'strong' || tagName.toLowerCase() === 'b') {
        currentBold = true;
      } else if (tagName.toLowerCase() === 'em' || tagName.toLowerCase() === 'i') {
        currentItalic = true;
      } else if (tagName.toLowerCase() === 'u') {
        currentUnderline = true;
      } else if (tagName.toLowerCase() === 'span' || tagName.toLowerCase() === 'mark') {
        // Extract color from style attribute - Tiptap uses style="color: rgb(...)" or style="color: #..."
        const styleMatch = attributes.match(/style=["']([^"']+)["']/i);
        if (styleMatch) {
          const styleContent = styleMatch[1];
          // Try hex color first
          const hexMatch = styleContent.match(/color:\s*#([0-9a-fA-F]{6})/i);
          if (hexMatch) {
            currentColor = hexToRgb('#' + hexMatch[1]);
          } else {
            // Try rgb color
            const rgbMatch = styleContent.match(/color:\s*rgb\((\d+),\s*(\d+),\s*(\d+)\)/i);
            if (rgbMatch) {
              const r = parseInt(rgbMatch[1]) / 255;
              const g = parseInt(rgbMatch[2]) / 255;
              const b = parseInt(rgbMatch[3]) / 255;
              currentColor = rgb(r, g, b);
            } else {
              // Try named color or other format
              const colorMatch = styleContent.match(/color:\s*([^;]+)/i);
              if (colorMatch) {
                const colorValue = colorMatch[1].trim();
                if (colorValue.startsWith('#')) {
                  currentColor = hexToRgb(colorValue);
                }
              }
            }
          }
        }
      }
    }
    
    lastIndex = matchIndex + fullMatch.length;
  }
  
  // Add remaining text
  if (lastIndex < processed.length) {
    const text = processed.substring(lastIndex);
    if (text) {
      segments.push({
        text: decodeHtmlEntities(text),
        bold: currentBold,
        italic: currentItalic,
        underline: currentUnderline,
        color: currentColor,
      });
    }
  }
  
  // If no segments were created, return plain text
  if (segments.length === 0 && html.trim()) {
    return [{ text: stripHtmlTags(html) }];
  }
  
  return segments;
}

function hexToRgb(hex: string): RGB {
  // Remove # if present
  hex = hex.replace('#', '');
  
  // Parse hex values
  const r = parseInt(hex.substring(0, 2), 16) / 255;
  const g = parseInt(hex.substring(2, 4), 16) / 255;
  const b = parseInt(hex.substring(4, 6), 16) / 255;
  
  return rgb(r, g, b);
}

function decodeHtmlEntities(text: string): string {
  const entities: Record<string, string> = {
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#39;': "'",
    '&nbsp;': ' ',
  };
  
  return text.replace(/&[^;]+;/g, (entity) => entities[entity] || entity);
}

function stripHtmlTags(html: string): string {
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

export function htmlToPlainText(html: string): string {
  if (!html?.trim()) return '';
  return stripHtmlTags(html)
    .replace(/<\/p>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .trim();
}
