import { expect, it } from 'vitest';
import { loadedMediaReferences, mediaTarget, sameMediaReference } from './media-reference';
it.each(['__proto__','constructor','unknown','storage'])('rejects unsupported target %s',source=>expect(mediaTarget(source)).toBeNull());
it('maps only supported record references, not storage objects',()=>{
  expect(mediaTarget('gallery')).toEqual({table:'gallery',column:null});
  expect(mediaTarget('donor')).toEqual({table:'donors',column:'photo_url'});
  expect(mediaTarget('blog')).toEqual({table:'blogs',column:'cover_url'});
  expect(mediaTarget('event')).toEqual({table:'events',column:'cover_url'});
  expect(mediaTarget('committee')).toEqual({table:'committee_members',column:'photo_url'});
});
it('does not confuse equal ids in different tables',()=>{
  const a={id:'same',source:'donor',url:'https://example.invalid/x'};
  expect(sameMediaReference(a,{...a,source:'gallery'})).toBe(false);
  expect(sameMediaReference(a,{...a})).toBe(true);
});
it('counts exact URL references in loaded records only',()=>{
  const rows=[{id:'1',source:'donor',url:'one'},{id:'2',source:'blog',url:'one'},{id:'3',source:'event',url:'two'}];
  expect(loadedMediaReferences(rows,'one')).toBe(2);expect(loadedMediaReferences(rows,'missing')).toBe(0);
});
