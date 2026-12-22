// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
vi.mock('@/lib/useLang',()=>({useTr:()=>({en:true})}));
import SavedDirectoryFilter from './SavedDirectoryFilter';
import { DIRECTORY_FILTER_KEY } from '@/lib/saved-directory-filter';
beforeEach(()=>localStorage.clear());
afterEach(()=>{cleanup();vi.restoreAllMocks();});
it('saves only after explicit choice and supports removal',()=>{
  render(<SavedDirectoryFilter group="O+" district="" upazila=""/>);
  expect(localStorage.length).toBe(0);
  fireEvent.click(screen.getByRole('button',{name:'Save category filter'}));
  expect(JSON.parse(localStorage.getItem(DIRECTORY_FILTER_KEY)!)).toEqual({group:'O+',district:'',upazila:''});
  expect(screen.getByRole('link',{name:'Apply saved filter'}).getAttribute('href')).toBe('/donors?group=O%2B');
  fireEvent.click(screen.getByRole('button',{name:'Remove saved filter'}));
  expect(localStorage.getItem(DIRECTORY_FILTER_KEY)).toBeNull();
  expect(screen.queryByRole('link',{name:'Apply saved filter'})).toBeNull();
});
it('shows truthful feedback when saving is denied',()=>{
  vi.spyOn(Storage.prototype,'setItem').mockImplementation(()=>{throw Error('denied');});
  render(<SavedDirectoryFilter group="A+" district="" upazila=""/>);
  fireEvent.click(screen.getByRole('button',{name:'Save category filter'}));
  expect(screen.getByRole('status').textContent).toContain('Nothing was saved');
  expect(screen.queryByRole('link',{name:'Apply saved filter'})).toBeNull();
});
it('loads existing choice without changing the active filters',()=>{
  localStorage.setItem(DIRECTORY_FILTER_KEY,JSON.stringify({group:'AB-',q:'never reuse'}));
  render(<SavedDirectoryFilter group="" district="" upazila=""/>);
  expect(screen.getByRole('link',{name:'Apply saved filter'}).getAttribute('href')).toBe('/donors?group=AB-');
  expect((screen.getByRole('button',{name:'Save category filter'}) as HTMLButtonElement).disabled).toBe(true);
});
it('survives a browser that denies storage reads',()=>{
  vi.spyOn(Storage.prototype,'getItem').mockImplementation(()=>{throw Error('denied');});
  render(<SavedDirectoryFilter group="B+" district="" upazila=""/>);
  expect(screen.getByRole('button',{name:'Save category filter'})).toBeTruthy();
});
