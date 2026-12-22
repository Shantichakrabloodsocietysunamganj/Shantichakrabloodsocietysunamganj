// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
vi.mock('@/lib/useLang',()=>({useTr:()=>({t:(s:string)=>s,lang:'en'})}));
import CookieBanner from './CookieBanner';
afterEach(()=>{cleanup();localStorage.clear();vi.restoreAllMocks();document.documentElement.style.removeProperty('--cookie-banner-clearance');});
it('measures actual banner height and clears floating offset after dismissal',async()=>{
  vi.spyOn(HTMLElement.prototype,'offsetHeight','get').mockReturnValue(240);
  const computed=window.getComputedStyle;
  vi.spyOn(window,'getComputedStyle').mockImplementation((element,pseudo)=>{const style=computed(element,pseudo);Object.defineProperty(style,'bottom',{value:'80px',configurable:true});return style;});
  render(<CookieBanner/>);await screen.findByRole('button',{name:'Essential only'});
  await waitFor(()=>expect(document.documentElement.style.getPropertyValue('--cookie-banner-clearance')).toBe('336px'));
  fireEvent.click(screen.getByRole('button',{name:'Essential only'}));
  expect(document.documentElement.style.getPropertyValue('--cookie-banner-clearance')).toBe('');
});
it('recalculates the offset after viewport changes instead of assuming a fixed banner size',async()=>{
  let height=240;
  vi.spyOn(HTMLElement.prototype,'offsetHeight','get').mockImplementation(()=>height);
  const computed=window.getComputedStyle;
  vi.spyOn(window,'getComputedStyle').mockImplementation((element,pseudo)=>{const style=computed(element,pseudo);Object.defineProperty(style,'bottom',{value:'80px',configurable:true});return style;});
  render(<CookieBanner/>);await screen.findByRole('button',{name:'Essential only'});
  height=320;fireEvent(window,new Event('resize'));
  expect(document.documentElement.style.getPropertyValue('--cookie-banner-clearance')).toBe('416px');
});
