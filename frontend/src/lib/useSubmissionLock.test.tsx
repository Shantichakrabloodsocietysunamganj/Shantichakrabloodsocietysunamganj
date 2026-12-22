// @vitest-environment jsdom
import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { useSubmissionLock } from "./useSubmissionLock";
afterEach(cleanup);
describe('synchronous form submission lock',()=>{
  it('allows only one acquire before React can rerender',()=>{
    const {result}=renderHook(()=>useSubmissionLock());
    expect(result.current.acquire()).toBe(true);
    expect(result.current.acquire()).toBe(false);
    expect(result.current.acquire()).toBe(false);
  });
  it('permits retry after finally releases the lock',()=>{
    const {result}=renderHook(()=>useSubmissionLock());
    expect(result.current.acquire()).toBe(true);result.current.release();
    expect(result.current.acquire()).toBe(true);
  });
  it('persists lock through rerender',()=>{
    const {result,rerender}=renderHook(()=>useSubmissionLock());
    result.current.acquire();rerender();expect(result.current.acquire()).toBe(false);
  });
  it('does not lock a different form instance',()=>{
    const a=renderHook(()=>useSubmissionLock()),b=renderHook(()=>useSubmissionLock());
    expect(a.result.current.acquire()).toBe(true);expect(b.result.current.acquire()).toBe(true);
  });
});
