import { expect, it } from 'vitest';
import { importDuplicateRows } from './import-database-review';
it('accepts only complete ordinal boolean responses',()=>expect(importDuplicateRows([{row_number:2,already_exists:true},{row_number:1,already_exists:false}],2)).toEqual([2]));
it.each([null,[],[{row_number:1,already_exists:false}],[{row_number:1,already_exists:false},{row_number:1,already_exists:false}],[{row_number:0,already_exists:false},{row_number:2,already_exists:false}],[{row_number:1,already_exists:'false'},{row_number:2,already_exists:false}],[{row_number:1,already_exists:false},null]])('rejects malformed/incomplete review %j',data=>expect(()=>importDuplicateRows(data,2)).toThrow());
it('does not treat oversized/empty batches as reviewed',()=>{expect(()=>importDuplicateRows([],0)).toThrow();expect(()=>importDuplicateRows([],501)).toThrow();});
