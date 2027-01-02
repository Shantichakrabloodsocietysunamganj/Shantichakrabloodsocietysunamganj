// =============================================================
//  ডেটাবেস টাইপ (Supabase schema-র সাথে মিল রাখে)
//
//  IMPORTANT: public-facing types never contain phone, email, internal notes,
//  user_id, approval/consent metadata, or private clinical/request fields.
//  The donor directory intentionally exposes the approved profile details
//  listed in PublicDonor, while keeping phone access behind its audited request flow.
// =============================================================

// ---------------------------------------------------------------
// Donor
// ---------------------------------------------------------------

/** Full donor row — internal/admin only. Contains sensitive fields. */
export type Donor = {
  id: string;
  user_id: string | null;
  full_name: string;
  phone: string;
  blood_group: string;
  gender: string | null;
  age: number | null;
  district: string;
  upazila: string;
  union_name: string | null;
  area: string | null;
  photo_url: string | null;
  last_donation_date: string | null;
  is_available: boolean;
  is_verified: boolean;
  notes: string | null;
  approved: boolean;
  public_visible?: boolean;
  deleted_at?: string | null;
  created_at: string;
};

/** Phone-free projection limited to the exact fields donors agreed to publish. */
export type PublicDonor = {
  id: string;
  full_name: string;
  blood_group: string;
  district: string;
  upazila: string;
  /** Linked profile avatar (Phase 31) — same photo the public profile shows. */
  photo_url?: string | null;
  /** Only present on the consent-scoped search_public_donors() results. */
  availability_status?: string | null;
  is_verified?: boolean | null;
  last_donation_date?: string | null;
  /** Phase22: 0 = same upazila as the "near" anchor, 1 = same district, 2 = other area. */
  proximity_tier?: number | null;
};

export type NewDonor = Omit<Donor, "id" | "created_at" | "district"> & { district?: string };

// ---------------------------------------------------------------
// Blood request
// ---------------------------------------------------------------

/** Full blood request row — internal/admin only. Contains contact_phone etc. */
export type BloodRequest = {
  id: string;
  patient_name: string;
  blood_group: string;
  units_needed: number;
  hospital: string;
  district: string;
  upazila: string;
  needed_date: string;
  contact_name: string;
  contact_phone: string;
  message: string | null;
  hemoglobin: string | null;
  patient_age: number | null;
  patient_gender: string | null;
  disease: string | null;
  blood_component: string | null;
  request_type?: string;
  status: "pending" | "approved" | "responding" | "arranged" | "completed" | "cancelled" | "expired";
  requested_by?: string | null;
  deleted_at?: string | null;
  created_at: string;
};

/**
 * Allow-listed public projection returned by `public_blood_requests`.
 * It omits phone and clinical fields, but includes patient/contact names and
 * the optional message; it is not an anonymous or production-verified dataset.
 */
export type PublicBloodRequest = {
  id: string;
  patient_name: string;
  blood_group: string;
  units_needed: number;
  hospital: string;
  district: string;
  upazila: string;
  needed_date: string;
  contact_name: string;
  message: string | null;
  blood_component: string | null;
  request_type?: string;
  status: "pending" | "approved" | "responding" | "arranged" | "completed" | "cancelled" | "expired";
  created_at: string;
};

export type NewBloodRequest = Omit<BloodRequest, "id" | "created_at" | "district" | "status"> & {
  district?: string;
  status?: BloodRequest["status"];
};

// ---------------------------------------------------------------
// Misc
// ---------------------------------------------------------------

export type ContactMessage = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  message: string;
  created_at: string;
};

// ---------------------------------------------------------------
// API response types
// ---------------------------------------------------------------

export type ContactChannel = "call" | "whatsapp";

export type ApiError = { error: string };

/** Response of the donor/request contact redirect endpoints. */
export type ContactResponse = ApiError;

/** Response of the upload endpoint. */
export type UploadResponse = { url: string } | ApiError;
