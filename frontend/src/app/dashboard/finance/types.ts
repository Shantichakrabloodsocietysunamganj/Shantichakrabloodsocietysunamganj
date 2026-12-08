// আয়-ব্যয়ের লেনদেনের ধরন — পেজ ও তালিকা দুটোই ব্যবহার করে।
export type Txn = {
  id: string;
  txn_type: "income" | "expense";
  amount: number;
  category: string;
  txn_date: string;
  description: string | null;
  voucher_no: string | null;
  method: string | null;
  deleted_at: string | null;
  voided_at: string | null;
  reversal_of: string | null;
  is_reversal: boolean;
  public_visible: boolean;
};
