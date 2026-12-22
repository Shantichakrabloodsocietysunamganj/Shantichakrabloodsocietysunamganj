// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
vi.mock('@/lib/useLang',()=>({useTr:()=>({en:true})}));
vi.mock('@/components/ui/useCookieBanner',()=>({floatingSlot:()=>'',useCookieBannerVisible:()=>false}));
// Model deferred modules without requesting actual chunks/voice services.
vi.mock('next/dynamic',()=>({default:()=>function Deferred(props:{initiallyOpen?:boolean}) {return props.initiallyOpen?<div role="dialog">AI requested</div>:null;}}));
import DeferredGlobalTools from './DeferredGlobalTools';
afterEach(cleanup);
it('keeps AI/voice unmounted until explicit accessible activation',()=>{
  render(<DeferredGlobalTools/>);
  expect(screen.queryByRole('dialog')).toBeNull();
  fireEvent.click(screen.getByRole('button',{name:'Shanti'}));
  expect(screen.getByRole('dialog').textContent).toContain('AI requested');
  expect(screen.queryByRole('button',{name:'Shanti'})).toBeNull();
});
