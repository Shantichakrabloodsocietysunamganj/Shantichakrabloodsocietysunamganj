export async function certificateCheck(donor: {
  id: string; full_name: string; blood_group: string; district: string; upazila: string;
}, count: number, units: number) {
  const fields = ['v1', donor.id, donor.full_name, donor.blood_group, donor.district, donor.upazila, count, units];
  const bytes = new TextEncoder().encode(JSON.stringify(fields));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, '0')).join('');
}
