// =============================================================
//  অনুরোধ ফর্মের "নিরাপদ খসড়া" — শুধু গ্রুপ, ইউনিট, এলাকা,
//  হাসপাতাল ও তারিখ। রোগীর নাম, যোগাযোগের নাম বা ফোন কখনো নয়।
//  sessionStorage: ট্যাব বন্ধ হলে নিজেই মুছে যায়।
// =============================================================

export const REQUEST_DRAFT_KEY = "shantichakra:request-draft:v1";

export const REQUEST_DRAFT_FIELDS = [
  "blood_group",
  "units_needed",
  "district",
  "upazila",
  "hospital",
  "needed_date",
] as const;

export type RequestDraftField = (typeof REQUEST_DRAFT_FIELDS)[number];
export type RequestDraft = Partial<Record<RequestDraftField, string>>;

const MAX_LENGTH: Record<RequestDraftField, number> = {
  blood_group: 4,
  units_needed: 2,
  district: 40,
  upazila: 60,
  hospital: 200,
  needed_date: 10,
};

const BLOOD_GROUPS = new Set(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]);

function valid(field: RequestDraftField, value: string): boolean {
  if (!value || value.length > MAX_LENGTH[field]) return false;
  if (field === "blood_group") return BLOOD_GROUPS.has(value);
  if (field === "units_needed") return /^([1-9]|10)$/.test(value);
  if (field === "needed_date") return /^\d{4}-\d{2}-\d{2}$/.test(value);
  return true;
}

/** ফর্ম থেকে শুধু অনুমোদিত, খালি নয় এমন মান নেয়। */
export function pickRequestDraft(form: Record<string, unknown>): RequestDraft {
  const draft: RequestDraft = {};
  for (const field of REQUEST_DRAFT_FIELDS) {
    const raw = form[field];
    const value = typeof raw === "number" ? String(raw) : raw;
    if (typeof value === "string" && valid(field, value)) draft[field] = value;
  }
  return draft;
}

export function hasDraftValues(draft: RequestDraft | null): draft is RequestDraft {
  return Boolean(draft && Object.keys(draft).length > 0);
}

export function readRequestDraft(storage: Pick<Storage, "getItem">): RequestDraft | null {
  try {
    const raw = storage.getItem(REQUEST_DRAFT_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const draft: RequestDraft = {};
    for (const field of REQUEST_DRAFT_FIELDS) {
      const value = (parsed as Record<string, unknown>)[field];
      if (typeof value === "string" && valid(field, value)) draft[field] = value;
    }
    return draft;
  } catch {
    return null;
  }
}

export function writeRequestDraft(
  storage: Pick<Storage, "setItem">,
  form: Record<string, unknown>,
): void {
  const draft = pickRequestDraft(form);
  if (!hasDraftValues(draft)) return;
  try {
    storage.setItem(REQUEST_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Storage can be blocked; the form must still work.
  }
}

export function clearRequestDraft(storage: Pick<Storage, "removeItem">): void {
  try {
    storage.removeItem(REQUEST_DRAFT_KEY);
  } catch {
    // Ignore blocked storage.
  }
}
