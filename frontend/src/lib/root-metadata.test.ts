import { beforeEach, describe, expect, it, vi } from "vitest";
const state=vi.hoisted(()=>({lang:"en" as "en"|"bn"}));
vi.mock("@/lib/i18n-server",()=>({getLang:async()=>state.lang}));
vi.mock("@/lib/settings",()=>({getSettings:async()=>({})}));
import { generateMetadata } from "@/app/layout";
beforeEach(()=>{state.lang="en";});
describe("root metadata locale",()=>{
  it.each(["en","bn"] as const)("matches the %s page language",async(lang)=>{
    state.lang=lang;const meta=await generateMetadata();
    expect(meta.openGraph).toMatchObject({locale:lang==='en'?'en_US':'bn_BD'});
    expect(meta.alternates?.canonical).toBe('/');
  });
});
