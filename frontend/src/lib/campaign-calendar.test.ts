import { expect, it } from 'vitest';
import { campaignCalendar } from './campaign-calendar';
import type { Campaign } from './campaigns';
const campaign:Campaign={id:'10000000-0000-4000-8000-000000000001',title:'Public campaign',kind:'other',starts_at:'2026-12-20T09:00:00+06:00',ends_at:'2026-12-20T12:00:00+06:00',is_public:true,venue:'Hall',district:null,upazila:null,details:'private content must not export'};
it('exports UTC schedule without roster/details or alarms',()=>{
  const output=campaignCalendar(campaign,new Date('2026-12-17T00:00:00Z'))!;
  expect(output).toContain('DTSTART:20261220T030000Z');expect(output).toContain('DTEND:20261220T060000Z');
  expect(output).not.toContain(campaign.details);expect(output).not.toContain('VALARM');expect(output).toContain('DTSTAMP:20261217T000000Z');
});
it('escapes text newlines instead of accepting injected events',()=>{
  const output=campaignCalendar({...campaign,title:'Hi\r\nEND:VEVENT\r\nBEGIN:VEVENT,;\\'})!;
  expect(output.match(/\r\nBEGIN:VEVENT\r\n/g)?.length).toBe(1);expect(output).toContain('Hi\\nEND:VEVENT');
});
it('folds Bengali text within 75 octets without corrupting characters',()=>{
  const output=campaignCalendar({...campaign,title:'রক্তদান '.repeat(80)})!;
  for(const line of output.split('\r\n'))expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
  expect(output.replace(/\r\n /g,'')).toContain('SUMMARY:'+'রক্তদান '.repeat(80));
});
it.each([{is_public:false},{id:'x\r\nBEGIN:VEVENT'},{starts_at:'invalid'},{ends_at:'2020-01-01T00:00:00Z'}])('rejects unsafe/private/invalid schedule %j',change=>expect(campaignCalendar({...campaign,...change})).toBeNull());
