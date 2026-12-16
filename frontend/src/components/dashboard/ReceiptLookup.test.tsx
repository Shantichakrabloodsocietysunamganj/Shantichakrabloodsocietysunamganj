import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {expect, it, vi} from 'vitest';
import ReceiptLookup from './ReceiptLookup';
import {absoluteUrl} from '@/lib/site-url';
vi.mock('qrcode.react', () => ({QRCodeSVG: ({value}: {value:string}) => value}));
it('links to the protected receipt, encoding the id as one segment', () => {
  const result = renderToStaticMarkup(<ReceiptLookup id="a/b?c" en />);
  expect(result).toContain(absoluteUrl('/dashboard/dues/receipts/a%2Fb%3Fc'));
  expect(result).toContain('not proof of payment');
});
