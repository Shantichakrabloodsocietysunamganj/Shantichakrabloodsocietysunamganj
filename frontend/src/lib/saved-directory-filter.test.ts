import { describe, expect, it } from 'vitest';
import { directoryFilter, directoryFilterHref, readDirectoryFilter } from './saved-directory-filter';
import { DISTRICTS, upazilasOf } from '@/data/constants';
import { importReviewReport } from './import-review-report';
describe('privacy-limited saved directory filters',()=>{
  it('drops names, query, phone, token, pagination and donor ids',()=>{
    const f=directoryFilter({group:'O+',q:'private name',phone:'01712345678',token:'secret',request:'id',page:20});
    expect(f).toEqual({group:'O+',district:'',upazila:''});
    expect(directoryFilterHref(f)).toBe('/donors?group=O%2B');
  });
  it('accepts only real group/district/upazila combinations',()=>{
    const district=DISTRICTS[0],upazila=upazilasOf(district)[0];
    expect(directoryFilter({group:'AB-',district,upazila})).toEqual({group:'AB-',district,upazila});
    expect(directoryFilter({group:'evil',district:'evil',upazila})).toEqual({group:'',district:'',upazila:''});
    expect(directoryFilter({district,upazila:'<script>'}).upazila).toBe('');
  });
  it.each([null,[],42,'secret',undefined])('handles malformed input %s',input=>{
    expect(directoryFilterHref(input)).toBe('/donors');
  });
  it('handles denied or malformed storage without throwing',()=>{
    expect(readDirectoryFilter({getItem:()=>{throw Error('denied');}})).toBeNull();
    expect(readDirectoryFilter({getItem:()=>'{bad'})).toBeNull();
    expect(readDirectoryFilter({getItem:()=>'{"q":"private"}'})).toBeNull();
  });
  it('revalidates saved categories instead of trusting storage',()=>{
    expect(readDirectoryFilter({getItem:()=>'{"group":"A+","token":"secret"}'})).toEqual({group:'A+',district:'',upazila:''});
  });
});
it('exports file-validation diagnostics with explicit scope, not raw donor rows',()=>{
  const result=JSON.parse(importReviewReport(['Line 3: Invalid mobile number'],2));
  expect(result.validRows).toBe(2);expect(result.errors).toEqual(['Line 3: Invalid mobile number']);
  expect(result.scope).toContain('not a database duplicate');expect(Object.keys(result)).toEqual(['version','scope','validRows','errors']);
});
