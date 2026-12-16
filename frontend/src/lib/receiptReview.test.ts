import { it, expect } from 'vitest';
import { reviewReceipts } from './receiptReview';
const row = {id:'1', member_id:'a', dues_year:2026, dues_month:5, voided:false, voucher_no:'V1'};
it('flags both payments for the same member and month', () => {
  expect(reviewReceipts([row, {...row,id:'2',voucher_no:'V2'}])).toEqual(new Set(['1','2']));
});
it('ignores voids and separates periods and members', () => {
  expect(reviewReceipts([row, {...row,id:'2',voided:true,voucher_no:null}, {...row,id:'3',member_id:'b'}, {...row,id:'4',dues_year:2025}, {...row,id:'5',dues_month:6}]).size).toBe(0);
});
it('flags a blank voucher for review', () => {
  expect(reviewReceipts([{...row,voucher_no:' '}]).has('1')).toBe(true);
});
