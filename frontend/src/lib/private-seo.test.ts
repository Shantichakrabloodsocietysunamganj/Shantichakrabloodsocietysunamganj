import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe,expect,it,vi } from "vitest";
const chain = { select:()=>chain, eq:()=>chain, is:async()=>({ data:[] }) };
vi.mock("@/lib/supabase/server",()=>({ createClient:async()=>({ from:()=>chain,rpc:async()=>({data:[]}) }) }));
import sitemap from "@/app/sitemap";
import { generateMetadata } from "@/app/track/page";
vi.mock("@/lib/i18n-server",()=>({ getLang:async()=>"en" }));
describe("private utility SEO boundaries",()=>{
  it("excludes tracking and token/profile/receipt utilities from sitemap",async()=>{
    const entries=await sitemap();
    for(const entry of entries) expect(new URL(entry.url).pathname).not.toMatch(/^\/(track|reveal|invite|donor-contact|donor|certificate|dashboard|admin|reset-password)(\/|$)/);
  });
  it("prevents indexing and referrer leakage on request tracking",async()=>{
    const meta=await generateMetadata();
    expect(meta.robots).toMatchObject({index:false,follow:false,nocache:true});
    expect(meta.referrer).toBe('no-referrer');
  });
  it("configures response-level protection for bearer-token paths",()=>{
    const config=readFileSync(join(process.cwd(),'next.config.mjs'),'utf8');
    for(const path of ['/invite/:path*','/reveal/:path*','/donor-contact/:path*','/track/:path*','/certificate/:path*']) expect(config).toContain(path);
    expect(config).toContain('noindex, nofollow, noarchive');
    expect(config).toContain('private, no-store, max-age=0');
  });
});
