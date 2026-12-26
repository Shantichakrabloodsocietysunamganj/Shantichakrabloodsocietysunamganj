// =============================================================
//  একটি প্রকাশ্য অনুরোধ থেকে SOS ফর্মের প্রাথমিক মান।
//  ফোন নম্বর কখনোই আনা হয় না — প্রকাশ্য projection-এ সেটি নেই,
//  এবং ব্যবহারকারীকেই নিজের নম্বর দিতে হবে।
// =============================================================

export type SosInitialValues = {
  patientName: string;
  bloodGroup: string;
  units: string;
  hospital: string;
  district: string;
  upazila: string;
  neededDate: string;
};

export type SosRequestRow = {
  patient_name?: string | null;
  blood_group?: string | null;
  units_needed?: number | string | null;
  hospital?: string | null;
  district?: string | null;
  upazila?: string | null;
  needed_date?: string | null;
};

export const SOS_DEFAULT_DISTRICT = "সুনামগঞ্জ";

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function sosInitialFromRequest(row: SosRequestRow): SosInitialValues {
  const units = row.units_needed;
  return {
    patientName: text(row.patient_name),
    bloodGroup: text(row.blood_group),
    units: typeof units === "number" && Number.isFinite(units) ? String(units) : text(units) || "1",
    hospital: text(row.hospital),
    district: text(row.district) || SOS_DEFAULT_DISTRICT,
    upazila: text(row.upazila),
    neededDate: text(row.needed_date),
  };
}
