import { expect, it } from 'vitest';
import { donorReportRows, requestReportRows } from './report-export';
it.each([donorReportRows,requestReportRows])('excludes contact/medical fields and future accidental columns',project=>{
  const row={id:'synthetic',blood_group:'O+',phone:'SECRET',contact_phone:'SECRET',patient_name:'SECRET',full_name:'SECRET',notes:'SECRET',disease:'SECRET',hemoglobin:'SECRET',message:'SECRET',user_id:'SECRET',future_private_field:'SECRET'};
  const result=project([row]);expect(JSON.stringify(result)).not.toContain('SECRET');expect(result[0].id).toBe('synthetic');
  expect(row.phone).toBe('SECRET');
});
it('preserves authorized category values, booleans and numeric zero',()=>{
  const result=donorReportRows([{id:'d',is_available:false,approved:true,org_id:'own-org'}])[0];
  expect(result.is_available).toBe(false);expect(result.approved).toBe(true);expect(result.org_id).toBe('own-org');
  expect(requestReportRows([{units_needed:0}])[0].units_needed).toBe(0);
});
it('rejects nested objects and inherited values',()=>{
  const row=Object.assign(Object.create({id:'inherited-secret'}),{blood_group:{secret:'hidden'}});
  const result=donorReportRows([row])[0];expect(result.id).toBe('');expect(result.blood_group).toBe('');
});
it('keeps empty exports empty',()=>{expect(donorReportRows([])).toEqual([]);expect(requestReportRows([])).toEqual([]);});
