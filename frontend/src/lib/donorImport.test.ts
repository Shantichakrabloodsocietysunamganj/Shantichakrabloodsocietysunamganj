import { expect, it } from 'vitest';
import { reviewDonors } from './donorImport';
const header = 'name,phone,group\n';
it('flags duplicates across scripts and prefixes without leaking phone numbers', () => {
  const result = reviewDonors(header+'A,০১৭১২৩৪৫৬৭৮,A+\n\nB,+8801712345678,B-',true);
  expect(result.errors).toEqual(['Line 4: Same phone as line 2']);
});
it('handles quoted names and Bangla headers with private defaults', () => {
  expect(reviewDonors('নাম,ফোন,গ্রুপ,উপজেলা\r\n"A, B",01712345678,ab-,X').rows[0]).toMatchObject({full_name:'A, B', blood_group:'AB-', district:'সুনামগঞ্জ', upazila:'X', public_visible:false,is_available:false});
});
it.each(['A,01712345678,X+', 'A,x01712345678,A+', 'A,01712345678,A+,extra', '"A,01712345678,A+', ''])('blocks invalid row %s', line => {
  expect(reviewDonors(header+line).errors).toHaveLength(1);
});
