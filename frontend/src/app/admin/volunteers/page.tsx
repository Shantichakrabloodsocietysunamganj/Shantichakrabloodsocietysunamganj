"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Mail, MapPin, Phone } from "lucide-react";
import { ListSkeleton } from "@/components/ui/Skeleton";
import { Card, CardBody } from "@/components/ui/Card";
import { Callout } from "@/components/ui/Callout";
import { FormField } from "@/components/ui/FormField";
import { Avatar } from "@/components/ui/Avatar";
import StatusBadge from "@/components/StatusBadge";
import AdminGate from "@/components/admin/AdminGate";
import { roleHas } from "@/lib/roles";
import { useTr } from "@/lib/useLang";
import { dbErrorMessage } from "@/lib/dbError";
import { num } from "@/lib/format";
import { BLOOD_GROUPS, DISTRICTS, upazilasOf, SYLHET_DISTRICTS } from "@/data/constants";
import {
  fetchOrgAreas,
  fetchOrgMemberOptions,
  fetchVolunteerActivity,
  setVolunteerStatus,
  updateVolunteerProfile,
} from "@/lib/org-data";
import {
  volunteerStatusLabel,
  type OrgArea,
  type OrgMemberOption,
  type VolunteerActivity,
  type VolunteerRow,
} from "@/lib/org";

const ALL_UPAZILAS = SYLHET_DISTRICTS.flatMap((d) => [...d.upazilas]);
const STATUS_FILTERS = ["all", "pending", "active", "suspended", "inactive"] as const;
type StatusFilter = (typeof STATUS_FILTERS)[number];

const EMPTY_ADD = { full_name: "", phone: "", email: "", upazila: "", role: "" };

export default function AdminVolunteersPage() {
  const { t: tx, lang } = useTr();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [items, setItems] = useState<VolunteerRow[]>([]);
  const [members, setMembers] = useState<OrgMemberOption[]>([]);
  const [areas, setAreas] = useState<OrgArea[]>([]);
  const [failed, setFailed] = useState(false);
  const [error, setError] = useState("");
  const [doneMsg, setDoneMsg] = useState("");
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [addForm, setAddForm] = useState({ ...EMPTY_ADD });
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [activityId, setActivityId] = useState<string | null>(null);
  const [activity, setActivity] = useState<VolunteerActivity | null>(null);
  const [editForm, setEditForm] = useState({
    profile_id: "",
    photo_url: "",
    blood_group: "",
    district: "",
    upazila: "",
    role: "",
    skills: "",
    availability: "",
    responsibilities: "",
    area_id: "",
  });

  const load = useCallback(async () => {
    const { getBrowserClient } = await import("@/lib/supabase/lazy");
    const supabase = await getBrowserClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }
    const { data: prof } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();
    if (!roleHas(prof?.role, "volunteers.manage")) {
      setReady(true);
      return;
    }
    setAuthed(true);
    const { data, error: qErr } = await supabase
      .from("volunteers")
      .select("*")
      .is("deleted_at", null)
      .order("created_at", { ascending: false });
    if (qErr) setFailed(true);
    setItems((data ?? []) as VolunteerRow[]);
    setMembers(await fetchOrgMemberOptions());
    setAreas((await fetchOrgAreas()).filter((a) => a.is_active));
    setReady(true);
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: items.length };
    for (const v of items) {
      const s = v.status ?? "inactive";
      c[s] = (c[s] ?? 0) + 1;
    }
    return c;
  }, [items]);

  const visible = useMemo(
    () => (filter === "all" ? items : items.filter((v) => (v.status ?? "inactive") === filter)),
    [items, filter],
  );

  async function act(id: string, status: string) {
    setError("");
    setDoneMsg("");
    const res = await setVolunteerStatus(id, status);
    if (!res.ok) {
      setError(res.error ?? tx("অবস্থা বদলানো যায়নি।"));
      return;
    }
    setDoneMsg(tx("স্বেচ্ছাসেবকের অবস্থা আপডেট হয়েছে।"));
    load();
  }

  async function addVolunteer(e: React.FormEvent) {
    e.preventDefault();
    setAdding(true);
    setError("");
    setDoneMsg("");
    const { getBrowserClient } = await import("@/lib/supabase/lazy");
    const supabase = await getBrowserClient();
    const { error: insErr } = await supabase.from("volunteers").insert({
      full_name: addForm.full_name.trim(),
      phone: addForm.phone.trim(),
      email: addForm.email.trim() || null,
      upazila: addForm.upazila || null,
      role: addForm.role.trim() || null,
    });
    setAdding(false);
    if (insErr) {
      setError(dbErrorMessage(insErr as any, lang));
      return;
    }
    setDoneMsg(tx("স্বেচ্ছাসেবক যোগ হয়েছেন। 'অনুমোদনের অপেক্ষায়' ছাঁকনিতে দেখুন।"));
    setAddForm({ ...EMPTY_ADD });
    load();
  }

  function startEdit(v: VolunteerRow) {
    setEditingId(v.id);
    setEditForm({
      profile_id: v.profile_id ?? "",
      photo_url: v.photo_url ?? "",
      blood_group: v.blood_group ?? "",
      district: v.district ?? "",
      upazila: v.upazila ?? "",
      role: v.role ?? "",
      skills: v.skills ?? "",
      availability: v.availability ?? "",
      responsibilities: v.responsibilities ?? "",
      area_id: v.area_id ?? "",
    });
  }

  async function saveEdit(id: string) {
    setError("");
    setDoneMsg("");
    const res = await updateVolunteerProfile({
      id,
      profile_id: editForm.profile_id || null,
      photo_url: editForm.photo_url,
      blood_group: editForm.blood_group,
      district: editForm.district,
      upazila: editForm.upazila,
      role: editForm.role,
      skills: editForm.skills,
      availability: editForm.availability,
      responsibilities: editForm.responsibilities,
      area_id: editForm.area_id || null,
    });
    if (!res.ok) {
      setError(res.error ?? tx("সংরক্ষণ করা যায়নি।"));
      return;
    }
    setDoneMsg(tx("স্বেচ্ছাসেবকের প্রোফাইল আপডেট হয়েছে।"));
    setEditingId(null);
    load();
  }

  async function toggleActivity(id: string) {
    if (activityId === id) {
      setActivityId(null);
      setActivity(null);
      return;
    }
    setActivityId(id);
    setActivity(await fetchVolunteerActivity(id));
  }

  if (!ready) return <ListSkeleton />;
  if (!authed) return <AdminGate />;

  const upazilaOptions = editForm.district
    ? [...upazilasOf(editForm.district)]
    : ALL_UPAZILAS;

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
          {tx("স্বেচ্ছাসেবক ব্যবস্থাপনা")}
        </h1>
        <p className="mt-1 text-sm text-ink-2">
          {tx("আবেদন অনুমোদন, স্থগিত ও পুনঃসক্রিয়করণ, সম্পূর্ণ প্রোফাইল ও কার্যকলাপের ইতিহাস।")}
        </p>
      </header>

      {failed && (
        <Callout tone="blood">{tx("স্বেচ্ছাসেবক তালিকা লোড করা যায়নি। পরে আবার চেষ্টা করুন।")}</Callout>
      )}
      {error && <Callout tone="blood">{error}</Callout>}
      {doneMsg && <Callout tone="info">{doneMsg}</Callout>}

      <Card>
        <CardBody className="p-5">
          <h2 className="font-display text-base font-bold text-ink">{tx("নতুন স্বেচ্ছাসেবক যোগ করুন")}</h2>
          <p className="text-xs text-ink-3">{tx("যোগ করা আবেদন 'অনুমোদনের অপেক্ষায়' অবস্থায় থাকবে; অনুমোদন না দিলে প্রকাশ্য তালিকায় আসবে না।")}</p>
          <form onSubmit={addVolunteer} className="mt-3 grid gap-3 sm:grid-cols-2">
            <FormField label={tx("পুরো নাম *")} htmlFor="new-vol-name" required>
              <input id="new-vol-name" required className="input" value={addForm.full_name} onChange={(e) => setAddForm({ ...addForm, full_name: e.target.value })} />
            </FormField>
            <FormField label={tx("মোবাইল *")} htmlFor="new-vol-phone" required>
              <input id="new-vol-phone" required className="input" value={addForm.phone} onChange={(e) => setAddForm({ ...addForm, phone: e.target.value })} />
            </FormField>
            <FormField label={tx("ইমেইল")} htmlFor="new-vol-email">
              <input id="new-vol-email" className="input" value={addForm.email} onChange={(e) => setAddForm({ ...addForm, email: e.target.value })} />
            </FormField>
            <FormField label={tx("উপজেলা")} htmlFor="new-vol-upazila">
              <select id="new-vol-upazila" className="input" value={addForm.upazila} onChange={(e) => setAddForm({ ...addForm, upazila: e.target.value })}>
                <option value="">{tx("নির্বাচন করুন")}</option>
                {ALL_UPAZILAS.map((u) => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </select>
            </FormField>
            <FormField label={tx("ভূমিকা / দায়িত্ব")} htmlFor="new-vol-role">
              <input id="new-vol-role" className="input" value={addForm.role} onChange={(e) => setAddForm({ ...addForm, role: e.target.value })} />
            </FormField>
            <div className="flex items-end">
              <button type="submit" disabled={adding} className="btn-blood min-h-11">
                {adding ? tx("যোগ হচ্ছে…") : tx("যোগ করুন")}
              </button>
            </div>
          </form>
        </CardBody>
      </Card>

      <div className="flex flex-wrap gap-2" role="group" aria-label={tx("অবস্থা অনুযায়ী ছাঁকনি")}>
        {STATUS_FILTERS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setFilter(s)}
            aria-pressed={filter === s}
            className={`min-h-11 rounded-full px-4 text-sm font-semibold ${
              filter === s ? "bg-blood text-white" : "btn-outline"
            }`}
          >
            {s === "all" ? tx("সবাই") : tx(volunteerStatusLabel(s))} ({num(counts[s] ?? 0, lang)})
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {visible.map((v) => {
          const status = v.status ?? "inactive";
          return (
            <Card key={v.id} className="p-5">
              <CardBody>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <Avatar name={v.full_name} src={v.photo_url} size="lg" />
                    <div>
                      <p className="font-semibold text-ink">
                        {v.full_name} <StatusBadge status={status} />
                      </p>
                      <p className="text-sm text-ink-2">
                        <span className="inline-flex items-center gap-1">
                          <Phone className="h-3 w-3 shrink-0" aria-hidden />
                          {v.phone}
                        </span>{" "}
                        {v.email && (
                          <span className="inline-flex items-center gap-1">
                            <Mail className="h-3 w-3 shrink-0" aria-hidden />
                            {v.email}
                          </span>
                        )}
                      </p>
                      <p className="text-sm text-ink-2">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3 shrink-0" aria-hidden />
                          {[v.district, v.upazila].filter(Boolean).join(" · ") || "—"}
                        </span>
                        {v.blood_group && <> · {tx("রক্তের গ্রুপ")}: {v.blood_group}</>}
                        {v.role && <> · {v.role}</>}
                      </p>
                      {v.skills && (
                        <p className="mt-1 text-sm text-ink-2">
                          <span className="font-semibold">{tx("দক্ষতা")}:</span> {v.skills}
                        </p>
                      )}
                      {v.availability && (
                        <p className="text-sm text-ink-2">
                          <span className="font-semibold">{tx("সময় দিতে পারবেন")}:</span> {v.availability}
                        </p>
                      )}
                      {v.responsibilities && (
                        <p className="text-sm text-ink-2">
                          <span className="font-semibold">{tx("দায়িত্ব")}:</span> {v.responsibilities}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {status === "pending" && (
                      <button type="button" onClick={() => act(v.id, "active")} className="btn-outline min-h-11 text-success">
                        {tx("অনুমোদন")}
                      </button>
                    )}
                    {status === "active" && (
                      <button type="button" onClick={() => act(v.id, "suspended")} className="btn-outline min-h-11 text-blood">
                        {tx("স্থগিত করুন")}
                      </button>
                    )}
                    {(status === "suspended" || status === "inactive") && (
                      <button type="button" onClick={() => act(v.id, "active")} className="btn-outline min-h-11 text-success">
                        {status === "suspended" ? tx("পুনঃসক্রিয় করুন") : tx("সক্রিয় করুন")}
                      </button>
                    )}
                    {status !== "inactive" && (
                      <button type="button" onClick={() => act(v.id, "inactive")} className="btn-ghost min-h-11 text-ink-2">
                        {tx("নিষ্ক্রিয় করুন")}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => (editingId === v.id ? setEditingId(null) : startEdit(v))}
                      aria-expanded={editingId === v.id}
                      className="btn-outline min-h-11"
                    >
                      {tx("প্রোফাইল সম্পাদনা")}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleActivity(v.id)}
                      aria-expanded={activityId === v.id}
                      className="btn-outline min-h-11"
                    >
                      {tx("কার্যকলাপ")}
                    </button>
                  </div>
                </div>

                {editingId === v.id && (
                  <div className="mt-4 grid gap-3 border-t border-line pt-4 sm:grid-cols-2">
                    <FormField label={tx("লিঙ্ক করা সদস্য অ্যাকাউন্ট")} htmlFor={`edit-profile-${v.id}`}>
                      <select id={`edit-profile-${v.id}`} className="input" value={editForm.profile_id} onChange={(e) => setEditForm({ ...editForm, profile_id: e.target.value })}>
                        <option value="">{tx("কোনোটি নয়")}</option>
                        {members.map((m) => (
                          <option key={m.id} value={m.id}>{m.full_name || m.id}</option>
                        ))}
                      </select>
                    </FormField>
                    <FormField label={tx("ছবির লিংক")} htmlFor={`edit-photo-${v.id}`}>
                      <input id={`edit-photo-${v.id}`} className="input" value={editForm.photo_url} onChange={(e) => setEditForm({ ...editForm, photo_url: e.target.value })} />
                    </FormField>
                    <FormField label={tx("রক্তের গ্রুপ")} htmlFor={`edit-blood-${v.id}`}>
                      <select id={`edit-blood-${v.id}`} className="input" value={editForm.blood_group} onChange={(e) => setEditForm({ ...editForm, blood_group: e.target.value })}>
                        <option value="">{tx("নির্বাচন করুন")}</option>
                        {BLOOD_GROUPS.map((g) => (
                          <option key={g} value={g}>{g}</option>
                        ))}
                      </select>
                    </FormField>
                    <FormField label={tx("জেলা")} htmlFor={`edit-district-${v.id}`}>
                      <select
                        id={`edit-district-${v.id}`}
                        className="input"
                        value={editForm.district}
                        onChange={(e) => setEditForm({ ...editForm, district: e.target.value, upazila: "" })}
                      >
                        <option value="">{tx("নির্বাচন করুন")}</option>
                        {DISTRICTS.map((d) => (
                          <option key={d} value={d}>{tx(d)}</option>
                        ))}
                      </select>
                    </FormField>
                    <FormField label={tx("উপজেলা")} htmlFor={`edit-upazila-${v.id}`}>
                      <select id={`edit-upazila-${v.id}`} className="input" value={editForm.upazila} onChange={(e) => setEditForm({ ...editForm, upazila: e.target.value })}>
                        <option value="">{tx("নির্বাচন করুন")}</option>
                        {upazilaOptions.map((u) => (
                          <option key={u} value={u}>{u}</option>
                        ))}
                      </select>
                    </FormField>
                    <FormField label={tx("এলাকা / শাখা")} htmlFor={`edit-area-${v.id}`}>
                      <select id={`edit-area-${v.id}`} className="input" value={editForm.area_id} onChange={(e) => setEditForm({ ...editForm, area_id: e.target.value })}>
                        <option value="">{tx("নির্বাচন করুন")}</option>
                        {areas.map((a) => (
                          <option key={a.id} value={a.id}>{a.name_bn}</option>
                        ))}
                      </select>
                    </FormField>
                    <FormField label={tx("ভূমিকা / দায়িত্ব")} htmlFor={`edit-role-${v.id}`}>
                      <input id={`edit-role-${v.id}`} className="input" value={editForm.role} onChange={(e) => setEditForm({ ...editForm, role: e.target.value })} />
                    </FormField>
                    <FormField label={tx("সময় দিতে পারবেন")} htmlFor={`edit-avail-${v.id}`}>
                      <input id={`edit-avail-${v.id}`} className="input" value={editForm.availability} onChange={(e) => setEditForm({ ...editForm, availability: e.target.value })} />
                    </FormField>
                    <div className="sm:col-span-2">
                      <FormField label={tx("দক্ষতা ও অভিজ্ঞতা")} htmlFor={`edit-skills-${v.id}`}>
                        <textarea id={`edit-skills-${v.id}`} rows={2} className="input" value={editForm.skills} onChange={(e) => setEditForm({ ...editForm, skills: e.target.value })} />
                      </FormField>
                    </div>
                    <div className="sm:col-span-2">
                      <FormField label={tx("দায়িত্ব")} htmlFor={`edit-resp-${v.id}`}>
                        <textarea id={`edit-resp-${v.id}`} rows={2} className="input" value={editForm.responsibilities} onChange={(e) => setEditForm({ ...editForm, responsibilities: e.target.value })} />
                      </FormField>
                    </div>
                    <div className="flex flex-wrap gap-2 sm:col-span-2">
                      <button type="button" onClick={() => saveEdit(v.id)} className="btn-blood min-h-11">
                        {tx("সংরক্ষণ করুন")}
                      </button>
                      <button type="button" onClick={() => setEditingId(null)} className="btn-outline min-h-11">
                        {tx("বাতিল")}
                      </button>
                    </div>
                  </div>
                )}

                {activityId === v.id && (
                  <div className="mt-4 border-t border-line pt-3 text-sm text-ink-2">
                    {activity ? (
                      <p>
                        {tx("উপস্থিত")} {num(activity.attendance_present, lang)}/{num(activity.attendance_total, lang)}
                        {" · "}
                        {tx("কর্মসূচিতে দায়িত্ব")} {num(activity.event_assignments, lang)}
                        {" · "}
                        {tx("দল")}: {activity.teams.length > 0 ? activity.teams.join(", ") : tx("কোনোটি নয়")}
                        {!v.profile_id && (
                          <>
                            {" · "}
                            <span className="text-ink-3">{tx("সদস্য অ্যাকাউন্ট লিঙ্ক করলে উপস্থিতির হিসাব দেখাবে।")}</span>
                          </>
                        )}
                      </p>
                    ) : (
                      <p>{tx("কার্যকলাপ লোড হচ্ছে…")}</p>
                    )}
                  </div>
                )}
              </CardBody>
            </Card>
          );
        })}
        {visible.length === 0 && (
          <p className="text-center text-sm text-ink-3">{tx("কোনো স্বেচ্ছাসেবক নেই।")}</p>
        )}
      </div>
    </div>
  );
}
