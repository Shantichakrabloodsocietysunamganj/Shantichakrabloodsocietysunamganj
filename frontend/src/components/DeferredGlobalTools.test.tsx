// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
vi.mock('@/lib/useLang',()=>({useTr:()=>({en:true})}));
vi.mock('@/components/ui/useCookieBanner',()=>({floatingSlot:()=>'',useCookieBannerVisible:()=>false}));
// Model deferred modules without requesting actual chunks/voice services.
vi.mock('next/dynamic',()=>({default:()=>function Deferred(props:{initiallyOpen?:boolean}) {return props.initiallyOpen?<div role="dialog">AI requested</div>:null;}}));
const nav = vi.hoisted(() => ({ pathname: '/' }));
vi.mock('next/navigation',()=>({usePathname:()=>nav.pathname}));
import DeferredGlobalTools from './DeferredGlobalTools';
afterEach(cleanup);
beforeEach(()=>{nav.pathname='/';});
it('keeps AI/voice unmounted until explicit accessible activation',()=>{
  render(<DeferredGlobalTools/>);
  expect(screen.queryByRole('dialog')).toBeNull();
  fireEvent.click(screen.getByRole('button',{name:'Shanti'}));
  expect(screen.getByRole('dialog').textContent).toContain('AI requested');
  expect(screen.queryByRole('button',{name:'Shanti'})).toBeNull();
});
it('hides the AI launcher on form pages that need the space',()=>{
  nav.pathname='/request-blood';
  render(<DeferredGlobalTools/>);
  expect(screen.queryByRole('button',{name:'Shanti'})).toBeNull();
  expect(screen.queryByRole('dialog')).toBeNull();
});
it('hides the launcher on nested form routes too',()=>{
  nav.pathname='/become-donor/thanks';
  render(<DeferredGlobalTools/>);
  expect(screen.queryByRole('button',{name:'Shanti'})).toBeNull();
});
it('keeps the AI launcher off dense public request feeds',()=>{
  nav.pathname='/requests';
  render(<DeferredGlobalTools/>);
  expect(screen.queryByRole('button',{name:'Shanti'})).toBeNull();
});
