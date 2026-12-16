import {expect,it} from 'vitest';
import {certificateCheck} from './certificateCheck';
const donor = {id:'abc',full_name:'Example',blood_group:'A+',district:'D',upazila:'U'};
it('binds the comparison code to the owner and displayed totals', async () => {
  const code = await certificateCheck(donor,2,3);
  expect(code).toMatch(/^[a-f0-9]{64}$/);
  expect(await certificateCheck({...donor},2,3)).toBe(code);
  expect(await certificateCheck({...donor,id:'xyz'},2,3)).not.toBe(code);
  expect(await certificateCheck(donor,2,4)).not.toBe(code);
});
