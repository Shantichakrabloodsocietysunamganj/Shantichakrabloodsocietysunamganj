import { expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { CONTENT_REVIEWS, contentReviewState, publicSourceUrl, type ContentReview } from './content-review';
import ContentReviewNotice from '@/components/ContentReviewNotice';
const sample:ContentReview={author:'Synthetic author',reviewer:'Synthetic reviewer',reviewedOn:'2026-12-01',reviewDue:'2027-01-01',sources:['https://example.invalid/source']};
const now=new Date('2026-12-17T00:00:00Z');
it('never fabricates completed reviews for the actual pages',()=>{for(const review of Object.values(CONTENT_REVIEWS))expect(contentReviewState(review,now)).toBe('pending');});
it('distinguishes recorded current and overdue review evidence',()=>{
  expect(contentReviewState(sample,now)).toBe('current');expect(contentReviewState(sample,new Date('2027-01-02T00:00:00Z'))).toBe('due');
});
it.each([{author:null},{reviewer:''},{sources:[]},{reviewedOn:'2026-12-40'},{reviewedOn:'2027-01-01'},{reviewDue:'2026-01-01'},{sources:['javascript:alert(1)']}])('requires all valid review evidence %j',change=>expect(contentReviewState({...sample,...change},now)).toBe('pending'));
it.each(['http://example.invalid','https://u:p@example.invalid','https://example.invalid?token=private','https://example.invalid#secret','/relative'])('rejects unsafe or private-source URL %s',url=>expect(publicSourceUrl(url)).toBe(false));
it('renders honest pending status bilingually without invented review dates',()=>{
  for(const lang of ['en','bn'] as const){const html=renderToStaticMarkup(createElement(ContentReviewNotice,{page:'guide',lang}));expect(html).toContain('<details');expect(html).not.toContain('2026-12-17');}
});
