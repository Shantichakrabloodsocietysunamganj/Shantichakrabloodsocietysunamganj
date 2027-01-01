"use client";

// =============================================================
//  My blood-community profile: bio, cover, avatar, blood-group
//  visibility, donor availability, notification preferences and
//  structured donation-record submission. Every write is a real
//  Supabase call; donation records stay "pending" until staff
//  verification — nothing is invented or auto-counted.
// =============================================================

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { BellRing, Camera, Droplets, ImagePlus, Loader2, Save } from "lucide-react";
import {
  DONOR_AVAILABILITY,
  NOTIFICATION_PREFERENCE_KEYS,
  verificationStatusLabel,
  type DonationRecordLite,
  type NotificationPreferenceKey,
} from "@/lib/community";
import { fmtDate } from "@/lib/format";
import { todayDateOnly } from "@/lib/date";
import { useTr } from "@/lib/useLang";
import { dbErrorMessage } from "@/lib/dbError";
import { getBrowserClient } from "@/lib/supabase/lazy";
import { useToast } from "@/components/Toast";
import { Card } from "@/components/ui/Card";
import { SmartImage } from "@/components/ui/SmartImage";
import { uploadPhoto } from "@/components/community/CommunityFeed";

export type SocialProfileInitial = {
  bio: string;
  coverUrl: string | null;
  avatarUrl: string | null;
  showBloodGroup: boolean;
  availabilityStatus: string | null;
  hasDonorProfile: boolean;
};

async function uploadOne(file: File | undefined, toast: (t: "error", m: string) => void, failMsg: string): Promise<string | null> {
  if (!file) return null;
  try {
    return await uploadPhoto(file);
  } catch {
    toast("error", failMsg);
    return null;
  }
}

export default function SocialProfileForm({
  userId,
  initial,
  donations,
}: {
  userId: string;
  initial: SocialProfileInitial;
  donations: DonationRecordLite[];
}) {
  const { t: tx, lang } = useTr();
  const toast = useToast();
  const [bio, setBio] = useState(initial.bio);
  const [coverUrl, setCoverUrl] = useState<string | null>(initial.coverUrl);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(initial.avatarUrl);
  const [coverFile, setCoverFile] = useState<File | undefined>(undefined);
  const [avatarFile, setAvatarFile] = useState<File | undefined>(undefined);
  const [showBloodGroup, setShowBloodGroup] = useState(initial.showBloodGroup);
  const [availability, setAvailability] = useState(initial.availabilityStatus ?? "available");
  const [saving, setSaving] = useState(false);
  const coverRef = useRef<HTMLInputElement>(null);
  const avatarRef = useRef<HTMLInputElement>(null);

  const [prefs, setPrefs] = useState<Record<NotificationPreferenceKey, boolean>>({
    matching_requests: true,
    request_updates: true,
    community_activity: true,
    donation_records: true,
    campaigns: true,
  });
  const [prefsBusy, setPrefsBusy] = useState(false);
  const [preferredDistrict, setPreferredDistrict] = useState("");
  const [preferredUpazila, setPreferredUpazila] = useState("");
  const rawPrefsRef = useRef<Record<string, unknown>>({});

  const [donationDate, setDonationDate] = useState(todayDateOnly());
  const [units, setUnits] = useState(1);
  const [location, setLocation] = useState("");
  const [hospital, setHospital] = useState("");
  const [note, setNote] = useState("");
  const [donationBusy, setDonationBusy] = useState(false);
  const [records, setRecords] = useState<DonationRecordLite[]>(donations);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const supabase = await getBrowserClient();
        const { data, error } = await supabase
          .from("notification_preferences")
          .select("preferences")
          .eq("user_id", userId)
          .maybeSingle();
        if (!alive || error || !data) return;
        const raw = (data.preferences ?? {}) as Record<string, unknown>;
        rawPrefsRef.current = raw;
        if (typeof raw.preferred_district === "string") setPreferredDistrict(raw.preferred_district);
        if (typeof raw.preferred_upazila === "string") setPreferredUpazila(raw.preferred_upazila);
        setPrefs((prev) => {
          const next = { ...prev };
          for (const key of Object.keys(next) as NotificationPreferenceKey[]) {
            const v = raw[key];
            if (typeof v === "boolean") next[key] = v;
            else if (typeof v === "string") next[key] = !["false", "0", "no"].includes(v.toLowerCase());
          }
          return next;
        });
      } catch {
        /* preferences table may not exist before the migration — defaults stay on */
      }
    })();
    return () => {
      alive = false;
    };
  }, [userId]);

  const saveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const uploadedCover = await uploadOne(coverFile, toast, tx("Cover photo upload failed"));
      const uploadedAvatar = await uploadOne(avatarFile, toast, tx("Profile photo upload failed"));
      const nextCover = uploadedCover ?? coverUrl;
      const nextAvatar = uploadedAvatar ?? avatarUrl;
      const supabase = await getBrowserClient();
      const { error } = await supabase.rpc("update_my_social_profile", {
        p_bio: bio.trim() || null,
        p_cover_url: nextCover,
        p_avatar_url: nextAvatar,
        p_show_blood_group_in_posts: showBloodGroup,
        p_availability_status: initial.hasDonorProfile ? availability : null,
      });
      if (error) throw error;
      if (uploadedCover) setCoverUrl(uploadedCover);
      if (uploadedAvatar) setAvatarUrl(uploadedAvatar);
      setCoverFile(undefined);
      setAvatarFile(undefined);
      toast("success", tx("Profile saved."));
    } catch (err) {
      toast("error", dbErrorMessage(err as { code?: string; message?: string }, lang));
    } finally {
      setSaving(false);
    }
  };

  const savePrefs = async () => {
    if (prefsBusy) return;
    setPrefsBusy(true);
    try {
      const supabase = await getBrowserClient();
      const { error } = await supabase.from("notification_preferences").upsert(
        {
          user_id: userId,
          preferences: {
            ...rawPrefsRef.current,
            ...prefs,
            preferred_district: preferredDistrict.trim() || null,
            preferred_upazila: preferredUpazila.trim() || null,
          },
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" },
      );
      if (error) throw error;
      toast("success", tx("Notification preferences saved."));
    } catch (err) {
      toast("error", dbErrorMessage(err as { code?: string; message?: string }, lang));
    } finally {
      setPrefsBusy(false);
    }
  };

  const submitDonation = async (e: FormEvent) => {
    e.preventDefault();
    if (donationBusy) return;
    if (!initial.hasDonorProfile) {
      toast("error", tx("Complete your donor profile first, then submit a donation record."));
      return;
    }
    setDonationBusy(true);
    try {
      const supabase = await getBrowserClient();
      const { data, error } = await supabase.rpc("submit_donation_record", {
        p_donation_date: donationDate,
        p_units: units,
        p_location: location.trim() || null,
        p_hospital_or_org: hospital.trim() || null,
        p_note: note.trim() || null,
        p_request_id: null,
      });
      if (error) throw error;
      setRecords((prev) => [
        {
          id: String(data),
          donated_at: donationDate,
          units,
          blood_group: null,
          location: location.trim() || null,
          hospital_or_org: hospital.trim() || null,
          verification_status: "pending",
          note: note.trim() || null,
        },
        ...prev,
      ]);
      setLocation("");
      setHospital("");
      setNote("");
      toast("success", tx("Donation record submitted for verification."));
    } catch (err) {
      toast("error", dbErrorMessage(err as { code?: string; message?: string }, lang));
    } finally {
      setDonationBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <Card as="form" onSubmit={saveProfile} className="overflow-hidden">
        <div className="relative h-32 bg-surface-2 sm:h-44">
          {(coverFile || coverUrl) && (
            coverFile ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={URL.createObjectURL(coverFile)} alt="" className="h-full w-full object-cover" />
            ) : coverUrl ? (
              <SmartImage src={coverUrl} alt={tx("Profile cover photo")} sizes="(max-width: 1024px) 100vw, 900px" className="object-cover" />
            ) : null
          )}
          <button
            type="button"
            onClick={() => coverRef.current?.click()}
            className="absolute bottom-3 right-3 inline-flex min-h-11 items-center gap-1.5 rounded-full bg-surface/95 px-3 text-sm font-semibold text-ink shadow ring-1 ring-line"
          >
            <ImagePlus className="h-4 w-4" aria-hidden="true" />
            {tx("Change cover")}
          </button>
          <input
            ref={coverRef}
            type="file"
            accept="image/*"
            className="sr-only"
            aria-label={tx("Change cover photo")}
            onChange={(e) => setCoverFile(e.target.files?.[0])}
          />
        </div>

        <div className="p-5 sm:p-6">
          <div className="-mt-14 flex items-end gap-3 sm:-mt-16">
            <span className="relative h-20 w-20 shrink-0 overflow-hidden rounded-3xl bg-tint ring-4 ring-surface sm:h-24 sm:w-24">
              {avatarFile ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={URL.createObjectURL(avatarFile)} alt="" className="h-full w-full object-cover" />
              ) : avatarUrl ? (
                <SmartImage src={avatarUrl} alt={tx("Profile photo")} sizes="96px" className="object-cover" />
              ) : (
                <span className="flex h-full w-full items-center justify-center text-2xl font-bold text-brand" aria-hidden="true">
                  <Camera className="h-6 w-6" />
                </span>
              )}
            </span>
            <button
              type="button"
              onClick={() => avatarRef.current?.click()}
              className="btn-outline mb-1 min-h-11"
            >
              {tx("Change photo")}
            </button>
            <input
              ref={avatarRef}
              type="file"
              accept="image/*"
              className="sr-only"
              aria-label={tx("Change profile photo")}
              onChange={(e) => setAvatarFile(e.target.files?.[0])}
            />
          </div>

          <div className="mt-5">
            <label className="label" htmlFor="social-bio">
              {tx("Bio (shown on your community posts)")}
            </label>
            <textarea
              id="social-bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={3}
              maxLength={300}
              placeholder={tx("A line about you and your blood group…")}
              className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-base text-ink outline-none focus:border-brand-400"
            />
            <p className="mt-1 text-right text-xs text-ink-3">{bio.length} / 300</p>
          </div>

          <div className="mt-4 space-y-4">
            <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-2xl bg-surface-2 p-3">
              <input
                type="checkbox"
                checked={showBloodGroup}
                onChange={(e) => setShowBloodGroup(e.target.checked)}
                className="mt-0.5 h-5 w-5 shrink-0 accent-brand-600"
              />
              <span>
                <span className="block font-semibold text-ink">{tx("Show my blood group on my posts")}</span>
                <span className="block text-sm text-ink-2">{tx("Off by default. Your phone number is never shown on posts either way.")}</span>
              </span>
            </label>

            {initial.hasDonorProfile ? (
              <div>
                <label className="label" htmlFor="donor-availability-status">
                  {tx("Donor availability")}
                </label>
                <select
                  id="donor-availability-status"
                  value={availability}
                  onChange={(e) => setAvailability(e.target.value)}
                  className="input min-h-11"
                >
                  {DONOR_AVAILABILITY.map((a) => (
                    <option key={a.value} value={a.value}>
                      {lang === "en" ? a.en : a.bn}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-xs leading-5 text-ink-3">
                  {tx("Matching donors who mark themselves available can be notified about new requests in their compatible groups.")}
                </p>
              </div>
            ) : (
              <p className="rounded-2xl bg-surface-2 p-3 text-sm leading-6 text-ink-2">
                {tx("You do not have a donor profile yet.")}{" "}
                <Link href="/become-donor" className="font-semibold text-brand hover:underline">
                  {tx("Become a donor")}
                </Link>{" "}
                {tx("to set availability and submit donation records.")}
              </p>
            )}
          </div>

          <button type="submit" disabled={saving} className="btn-primary mt-5 min-h-11">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Save className="h-4 w-4" aria-hidden="true" />}
            {saving ? tx("Saving…") : tx("Save profile")}
          </button>
        </div>
      </Card>

      <Card className="p-5 sm:p-6">
        <h2 className="flex items-center gap-2 font-display text-title-xs font-bold text-ink">
          <BellRing className="h-5 w-5 text-brand" aria-hidden="true" />
          {tx("Notification preferences")}
        </h2>
        <p className="mt-1 text-sm text-ink-2">{tx("Choose what reaches you. Emergency blood requests in your compatible group are the most time-critical.")}</p>
        <ul className="mt-4 space-y-2">
          {NOTIFICATION_PREFERENCE_KEYS.map((item) => (
            <li key={item.key}>
              <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl bg-surface-2 px-3 py-2">
                <input
                  type="checkbox"
                  checked={prefs[item.key]}
                  onChange={(e) => setPrefs((prev) => ({ ...prev, [item.key]: e.target.checked }))}
                  className="h-5 w-5 shrink-0 accent-brand-600"
                />
                <span className="text-sm font-medium text-ink">{lang === "en" ? item.en : item.bn}</span>
              </label>
            </li>
          ))}
        </ul>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="preferred-district">
              {tx("Preferred district")}
            </label>
            <input
              id="preferred-district"
              type="text"
              value={preferredDistrict}
              onChange={(e) => setPreferredDistrict(e.target.value)}
              placeholder={tx("e.g. Sunamganj")}
              className="input min-h-11"
            />
          </div>
          <div>
            <label className="label" htmlFor="preferred-upazila">
              {tx("Preferred upazila")}
            </label>
            <input
              id="preferred-upazila"
              type="text"
              value={preferredUpazila}
              onChange={(e) => setPreferredUpazila(e.target.value)}
              placeholder={tx("e.g. Sadar")}
              className="input min-h-11"
            />
          </div>
        </div>
        <p className="mt-1.5 text-xs text-ink-3">
          {tx("Used to highlight nearby donors in the donor finder. Availability is never a medical eligibility decision.")}
        </p>
        <button type="button" onClick={() => void savePrefs()} disabled={prefsBusy} className="btn-outline mt-4 min-h-11">
          {prefsBusy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
          {tx("Save notification preferences")}
        </button>
      </Card>

      <Card as="form" onSubmit={submitDonation} className="p-5 sm:p-6">
        <h2 className="flex items-center gap-2 font-display text-title-xs font-bold text-ink">
          <Droplets className="h-5 w-5 text-blood" aria-hidden="true" />
          {tx("Submit a donation record")}
        </h2>
        <p className="mt-1 text-sm leading-6 text-ink-2">
          {tx("Records you submit wait for staff verification and are counted only after verification.")}
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="donation-date">
              {tx("Donation date")}
            </label>
            <input
              id="donation-date"
              type="date"
              required
              max={todayDateOnly()}
              value={donationDate}
              onChange={(e) => setDonationDate(e.target.value)}
              className="input min-h-11"
            />
          </div>
          <div>
            <label className="label" htmlFor="donation-units">
              {tx("Units")}
            </label>
            <input
              id="donation-units"
              type="number"
              min={1}
              max={10}
              required
              value={units}
              onChange={(e) => setUnits(Math.max(1, Math.min(10, Number(e.target.value) || 1)))}
              className="input min-h-11"
            />
          </div>
          <div>
            <label className="label" htmlFor="donation-location">
              {tx("Location (optional)")}
            </label>
            <input id="donation-location" value={location} onChange={(e) => setLocation(e.target.value)} maxLength={200} className="input min-h-11" placeholder={tx("For example: Sylhet Sadar")} />
          </div>
          <div>
            <label className="label" htmlFor="donation-hospital">
              {tx("Hospital or organization (optional)")}
            </label>
            <input id="donation-hospital" value={hospital} onChange={(e) => setHospital(e.target.value)} maxLength={200} className="input min-h-11" placeholder={tx("Where you donated")} />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="donation-note">
              {tx("Note (optional)")}
            </label>
            <textarea id="donation-note" value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={500} className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-base text-ink outline-none focus:border-brand-400" />
          </div>
        </div>
        <button type="submit" disabled={donationBusy || !initial.hasDonorProfile} className="btn-blood mt-4 min-h-11">
          {donationBusy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
          {tx("Submit for verification")}
        </button>
        {!initial.hasDonorProfile && (
          <p className="mt-2 text-xs text-ink-3">{tx("A donor profile is required before submitting records.")}</p>
        )}
      </Card>

      <Card className="p-5 sm:p-6">
        <h2 className="font-display text-title-xs font-bold text-ink">{tx("My donation records")}</h2>
        {records.length === 0 ? (
          <p className="mt-2 text-sm text-ink-2">{tx("No donation records yet. Verified records will appear here with their verification status.")}</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {records.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-surface-2 px-3 py-2.5 text-sm">
                <span className="font-semibold text-ink">{fmtDate(r.donated_at, lang)}</span>
                <span className="text-ink-2">
                  {r.units} {tx("units")}
                  {r.hospital_or_org ? ` · ${r.hospital_or_org}` : ""}
                  {r.location ? ` · ${r.location}` : ""}
                </span>
                <span
                  className={`ml-auto rounded-full px-2 py-0.5 text-xs font-bold ${
                    r.verification_status === "verified"
                      ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-500/10"
                      : r.verification_status === "rejected"
                        ? "bg-blood-50 text-blood ring-1 ring-blood-100 dark:bg-blood-950/60"
                        : "bg-warning-50 text-warning-700 ring-1 ring-warning-200 dark:bg-warning-500/10"
                  }`}
                >
                  {verificationStatusLabel(r.verification_status, lang)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
