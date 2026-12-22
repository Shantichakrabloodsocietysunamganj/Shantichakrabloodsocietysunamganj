import { expect, it } from 'vitest';
import { floatingSlot, AI_LAUNCHER_SLOT } from '@/components/ui/useCookieBanner';
it('uses complete statically discoverable Tailwind utilities for every supported slot',()=>{
  expect(floatingSlot(0,false)).toBe('bottom-[calc(6rem_+_env(safe-area-inset-bottom))] lg:bottom-[calc(1.5rem)]');
  expect(floatingSlot(0,true)).toBe('bottom-[calc(var(--cookie-banner-clearance,12.5rem)_+_env(safe-area-inset-bottom))] lg:bottom-[var(--cookie-banner-clearance,8rem)]');
  expect(floatingSlot(AI_LAUNCHER_SLOT,false)).toBe('bottom-[calc(10.5rem_+_env(safe-area-inset-bottom))] lg:bottom-[calc(6rem)]');
  expect(floatingSlot(AI_LAUNCHER_SLOT,true)).toBe('bottom-[calc(var(--cookie-banner-clearance,12.5rem)_+_4.5rem_+_env(safe-area-inset-bottom))] lg:bottom-[calc(var(--cookie-banner-clearance,8rem)_+_4.5rem)]');
});
