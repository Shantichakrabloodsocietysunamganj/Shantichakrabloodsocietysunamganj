import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import RequestRecordTimeline from './RequestRecordTimeline';
it.each(['pending','approved','completed','cancelled','unknown'])('does not invent intermediate events or clinical success for %s',status=>{
  const html=renderToStaticMarkup(<RequestRecordTimeline createdAt="2026-12-17T00:00:00Z" neededDate="2026-12-18" status={status} lang="en"/>);
  expect(html).toContain('Status-change times and intermediate events are not available');
  expect(html).toContain('does not confirm blood receipt');expect(html).not.toContain('Donor assigned');
  expect(html).toContain('href="/faq"');expect(html).toContain('href="/track"');
});
it('does not expose raw unknown marker text and handles missing creation dates',()=>{
  const html=renderToStaticMarkup(<RequestRecordTimeline createdAt="bad" neededDate="2026-12-18" status="PRIVATE-UNKNOWN" lang="en"/>);
  expect(html).toContain('Date unavailable');expect(html).toContain('Status unavailable');expect(html).not.toContain('PRIVATE-UNKNOWN');
});
