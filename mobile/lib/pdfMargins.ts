import { Platform } from 'react-native';

/**
 * Page margins for expo-print. iOS ignores the templates' CSS `@page { margin }`,
 * so PDFs made on iPhone/iPad had content touching the page edge (the invoice
 * header card flush with the top). Pass the template's margin explicitly there
 * (mm → pt); Android honours @page, so nothing is added.
 */
export function pdfMargins(mm: number): { margins?: { top: number; right: number; bottom: number; left: number } } {
  if (Platform.OS !== 'ios') return {};
  const pt = Math.round(mm * 2.835);
  return { margins: { top: pt, right: pt, bottom: pt, left: pt } };
}
