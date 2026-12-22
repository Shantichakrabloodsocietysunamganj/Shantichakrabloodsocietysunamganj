// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import TxnList from './TxnList';
import type { Txn } from './types';
afterEach(cleanup);
const original:Txn={id:'original',txn_type:'income',amount:100,category:'Synthetic',txn_date:'2026-12-17',description:null,voucher_no:null,method:null,deleted_at:null,voided_at:'2026-12-17',reversal_of:null,is_reversal:false,public_visible:false};
const reversal:Txn={...original,id:'reversal',txn_type:'expense',reversal_of:'original',is_reversal:true,voided_at:null};
function view(rows:Txn[]){render(<TxnList rows={rows} lang="en" t={s=>s} filter="all" onFilter={vi.fn()} canEdit onVoid={vi.fn()}/>);}
it('links both directions only between authorized loaded entries',()=>{
  view([original,reversal]);
  expect(screen.getByRole('link',{name:'View original entry'}).getAttribute('href')).toBe('#finance-entry-original');
  expect(screen.getByRole('link',{name:'View reversal entry'}).getAttribute('href')).toBe('#finance-entry-reversal');
  expect(screen.queryByRole('button',{name:'বাতিল করুন'})).toBeNull();
});
it('explains a missing original without fabricating an accessible link',()=>{
  view([reversal]);expect(screen.queryByRole('link',{name:'View original entry'})).toBeNull();
  expect(screen.getByText(/Original entry is outside/)).toBeTruthy();
});
