import { expect, it } from 'vitest';
import { GET } from './route';
it('reports process liveness with no backend/identity/secret claims',async()=>{
  const response=GET();expect(response.status).toBe(200);
  expect(await response.json()).toEqual({status:'alive',scope:'application-process-only'});
  expect(response.headers.get('cache-control')).toContain('no-store');
  expect(response.headers.get('x-robots-tag')).toContain('noindex');
  expect(response.headers.get('referrer-policy')).toBe('no-referrer');
});
