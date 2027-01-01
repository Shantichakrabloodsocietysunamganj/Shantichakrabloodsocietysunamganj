"use client";

// =============================================================
//  Blood community feed — Facebook-familiar interaction patterns
//  (composer, reactions, comments/replies, share, save, report)
//  restricted to blood-donation content. Every write goes to the
//  real Supabase backend (validated RPCs + RLS-guarded tables);
//  phone numbers are never read or shown here.
// =============================================================

import { useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Award,
  BadgeCheck,
  BookOpen,
  Bookmark,
  CalendarDays,
  Droplet,
  Flag,
  Heart,
  HeartHandshake,
  ImagePlus,
  Loader2,
  Megaphone,
  MessageCircle,
  Pencil,
  Send,
  Share2,
  Siren,
  ThumbsUp,
  Trash2,
  UserCheck,
  X,
  type LucideIcon,
} from "lucide-react";
import { BLOOD_GROUPS } from "@/data/constants";
import {
  POST_CATEGORIES,
  REPORT_REASONS,
  availabilityLabel,
  categoryLabel,
  validatePostDraft,
  threadRootId,
  type CommunityComment,
  type CommunityPost,
  type ReactionType,
} from "@/lib/community";
import { fmtDate } from "@/lib/format";
import { relativeTime } from "@/lib/request";
import { useTr } from "@/lib/useLang";
import { dbErrorMessage } from "@/lib/dbError";
import { getBrowserClient } from "@/lib/supabase/lazy";
import { useToast } from "@/components/Toast";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { Card } from "@/components/ui/Card";
import { Avatar } from "@/components/ui/Avatar";
import { SmartImage } from "@/components/ui/SmartImage";
import BloodGroupBadge from "@/components/BloodGroupBadge";

export type ActiveRequestLite = {
  id: string;
  blood_group: string;
  hospital: string;
  upazila: string;
  needed_date: string;
  status: string;
  units_needed: number;
};

export type CampaignLite = {
  id: string;
  title: string;
  starts_at: string;
  venue: string | null;
};

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  blood_needed: Droplet,
  blood_donated: Heart,
  donor_availability: UserCheck,
  campaign: CalendarDays,
  success_story: Award,
  emergency_blood_request: Siren,
  awareness: BookOpen,
  organization_announcement: Megaphone,
};

export async function prepareUpload(file: File): Promise<File> {
  if (file.size <= 200 * 1024) return file;
  try {
    if (typeof createImageBitmap !== "function") return file;
    const bitmap = await createImageBitmap(file);
    const maxSide = 1200;
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close?.();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.82),
    );
    if (!blob) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}

export async function uploadPhoto(file: File): Promise<string> {
  const prepared = await prepareUpload(file);
  const body = new FormData();
  body.append("file", prepared);
  const res = await fetch("/api/community-upload", { method: "POST", body });
  const data = (await res.json().catch(() => null)) as { url?: string; error?: string } | null;
  if (!res.ok || !data?.url) throw new Error(data?.error || "Photo upload failed");
  return data.url;
}

function Composer({
  currentUserId,
  currentUserName,
  currentUserAvatarUrl,
  currentUserBloodGroup,
  currentUserIsVerifiedDonor,
  activeRequests,
  campaigns,
  initialRequestId,
  onCreated,
}: {
  currentUserId: string;
  currentUserName: string | null;
  currentUserAvatarUrl: string | null;
  currentUserBloodGroup: string | null;
  currentUserIsVerifiedDonor: boolean;
  activeRequests: ActiveRequestLite[];
  campaigns: CampaignLite[];
  initialRequestId?: string | null;
  onCreated: (post: CommunityPost) => void;
}) {
  const { t: tx, lang } = useTr();
  const toast = useToast();
  const [category, setCategory] = useState<string>("blood_needed");
  const [content, setContent] = useState("");
  const [bloodGroup, setBloodGroup] = useState<string>("");
  const [linkedRequestId, setLinkedRequestId] = useState(initialRequestId ?? "");
  const [linkedCampaignId, setLinkedCampaignId] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const addFiles = (list: FileList | null) => {
    if (!list) return;
    const picked = Array.from(list).filter((f) => f.type.startsWith("image/"));
    const next = [...files, ...picked].slice(0, 4);
    setFiles(next);
    setPreviews(next.map((f) => URL.createObjectURL(f)));
    if (fileRef.current) fileRef.current.value = "";
  };

  const removeFile = (index: number) => {
    setPreviews((prev) => {
      const url = prev[index];
      if (url) URL.revokeObjectURL(url);
      return prev.filter((_, i) => i !== index);
    });
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError(null);
    const draftError = validatePostDraft({
      category,
      content,
      imageUrls: [],
      bloodGroup: bloodGroup || null,
    });
    if (draftError === "content") {
      setError(tx("Write something about blood donation, or separate shorter sentences."));
      return;
    }
    if (draftError) {
      setError(tx("Please check the category and blood group."));
      return;
    }
    setBusy(true);
    try {
      const urls: string[] = [];
      for (const file of files) urls.push(await uploadPhoto(file));
      const supabase = await getBrowserClient();
      const { data, error: rpcError } = await supabase.rpc("create_community_post", {
        p_category: category,
        p_content: content.trim(),
        p_image_urls: urls,
        p_blood_group: bloodGroup || null,
        p_linked_request_id: linkedRequestId || null,
        p_linked_campaign_id: linkedCampaignId || null,
      });
      if (rpcError) throw rpcError;
      const now = new Date().toISOString();
      onCreated({
        id: String(data),
        author_id: currentUserId,
        category,
        content: content.trim(),
        image_urls: urls,
        blood_group: bloodGroup || null,
        linked_request_id: linkedRequestId || null,
        linked_campaign_id: linkedCampaignId || null,
        status: "published",
        created_at: now,
        updated_at: now,
        author_name: currentUserName,
        author_avatar_url: currentUserAvatarUrl,
        author_blood_group: currentUserBloodGroup,
        author_is_verified_member: false,
        author_is_verified_donor: currentUserIsVerifiedDonor,
        author_availability: null,
        reaction_count: 0,
        like_count: 0,
        support_count: 0,
        comment_count: 0,
        share_count: 0,
        linked_request_blood_group:
          activeRequests.find((r) => r.id === linkedRequestId)?.blood_group ?? null,
        linked_request_units_needed:
          activeRequests.find((r) => r.id === linkedRequestId)?.units_needed ?? null,
        linked_request_hospital:
          activeRequests.find((r) => r.id === linkedRequestId)?.hospital ?? null,
        linked_request_district: null,
        linked_request_upazila:
          activeRequests.find((r) => r.id === linkedRequestId)?.upazila ?? null,
        linked_request_needed_date:
          activeRequests.find((r) => r.id === linkedRequestId)?.needed_date ?? null,
        linked_request_status:
          activeRequests.find((r) => r.id === linkedRequestId)?.status ?? null,
        linked_campaign_title: campaigns.find((c) => c.id === linkedCampaignId)?.title ?? null,
        linked_campaign_starts_at:
          campaigns.find((c) => c.id === linkedCampaignId)?.starts_at ?? null,
        linked_campaign_venue: campaigns.find((c) => c.id === linkedCampaignId)?.venue ?? null,
      });
      setContent("");
      setFiles([]);
      setPreviews([]);
      setBloodGroup("");
      setLinkedRequestId("");
      setLinkedCampaignId("");
      toast("success", tx("Your post has been published."));
    } catch (err) {
      const message =
        err instanceof Error && err.message && !("code" in err)
          ? err.message
          : dbErrorMessage(err as { code?: string; message?: string }, lang);
      setError(
        message.includes("Too many")
          ? tx("You have posted many times recently. Please wait a little.")
          : message,
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card as="form" onSubmit={submit} className="p-4 sm:p-5" aria-label={tx("Write a blood post")}>
      <div className="flex items-start gap-3">
        <Avatar name={currentUserName ?? ""} src={currentUserAvatarUrl} size="md" />
        <label className="sr-only" htmlFor="community-composer-content">
          {tx("Write a blood post")}
        </label>
        <textarea
          id="community-composer-content"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={3}
          maxLength={5000}
          placeholder={tx("Share blood need, donation news or awareness…")}
          className="min-h-20 flex-1 resize-y rounded-2xl border border-line bg-surface-2 px-4 py-3 text-base leading-6 text-ink outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
        />
      </div>

      <fieldset className="mt-4">
        <legend className="text-sm font-semibold text-ink">{tx("Post category")}</legend>
        <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label={tx("Post category")}>
          {POST_CATEGORIES.map((c) => {
            const Icon = CATEGORY_ICONS[c.value] ?? Droplet;
            const activeCategory = category === c.value;
            return (
              <button
                key={c.value}
                type="button"
                aria-pressed={activeCategory}
                onClick={() => setCategory(c.value)}
                className={`chip min-h-11 ${activeCategory ? "border-blood-600 bg-blood-600 text-white" : ""}`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {lang === "en" ? c.en : c.bn}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div>
          <span className="label" id="composer-blood-group-label">
            {tx("Blood group (optional)")}
          </span>
          <div className="mt-1 flex flex-wrap gap-1.5" role="group" aria-labelledby="composer-blood-group-label">
            <button
              type="button"
              aria-pressed={bloodGroup === ""}
              onClick={() => setBloodGroup("")}
              className={`chip min-h-11 ${bloodGroup === "" ? "border-brand-600 bg-brand-600 text-white" : ""}`}
            >
              {tx("None")}
            </button>
            {BLOOD_GROUPS.map((g) => (
              <button
                key={g}
                type="button"
                aria-pressed={bloodGroup === g}
                onClick={() => setBloodGroup(g)}
                className={`chip min-h-11 ${bloodGroup === g ? "border-brand-600 bg-brand-600 text-white" : ""}`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-3">
          {activeRequests.length > 0 && (
            <div>
              <label htmlFor="composer-linked-request" className="label">
                {tx("Link a blood request (optional)")}
              </label>
              <select
                id="composer-linked-request"
                className="input min-h-11"
                value={linkedRequestId}
                onChange={(e) => setLinkedRequestId(e.target.value)}
              >
                <option value="">{tx("None")}</option>
                {activeRequests.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.blood_group} · {r.hospital} · {r.upazila}
                  </option>
                ))}
              </select>
            </div>
          )}
          {campaigns.length > 0 && (
            <div>
              <label htmlFor="composer-linked-campaign" className="label">
                {tx("Link a campaign (optional)")}
              </label>
              <select
                id="composer-linked-campaign"
                className="input min-h-11"
                value={linkedCampaignId}
                onChange={(e) => setLinkedCampaignId(e.target.value)}
              >
                <option value="">{tx("None")}</option>
                {campaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {previews.length > 0 && (
        <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label={tx("Selected photos")}>
          {previews.map((url, i) => (
            <li key={url + i} className="relative aspect-square overflow-hidden rounded-xl bg-surface-2">
              {/* Local preview only — never submitted as a URL. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt={tx("Selected photo preview")} className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => removeFile(i)}
                aria-label={tx("Remove photo")}
                className="absolute right-1.5 top-1.5 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {error && (
        <p role="alert" className="mt-3 rounded-xl bg-blood-50 px-3 py-2 text-sm font-medium text-blood dark:bg-blood-950/50">
          {error}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          aria-label={tx("Add photos")}
          onChange={(e) => addFiles(e.target.files)}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="btn-outline min-h-11"
        >
          <ImagePlus className="h-4 w-4" aria-hidden="true" />
          {tx("Add photos")} ({files.length}/4)
        </button>
        <span className="text-xs text-ink-3">{tx("Up to 4 photos, each within 200 KB")}</span>
        <button type="submit" disabled={busy} className="btn-blood ml-auto min-h-11">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Send className="h-4 w-4" aria-hidden="true" />}
          {busy ? tx("Posting…") : tx("Post")}
        </button>
      </div>
    </Card>
  );
}

function CommentItem({
  comment,
  currentUserId,
  isStaff,
  onReply,
  onChanged,
}: {
  comment: CommunityComment;
  currentUserId: string | null;
  isStaff: boolean;
  onReply: (comment: CommunityComment) => void;
  onChanged: (comment: CommunityComment) => void;
}) {
  const { t: tx, lang } = useTr();
  const toast = useToast();
  const confirmAction = useConfirm();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(comment.body);
  const [busy, setBusy] = useState(false);
  const own = currentUserId !== null && comment.author_id === currentUserId;
  const deleted = Boolean(comment.deleted_at);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const body = draft.trim();
    if (!body || body.length > 1000 || busy) return;
    setBusy(true);
    const supabase = await getBrowserClient();
    const { error } = await supabase.from("post_comments").update({ body, updated_at: new Date().toISOString() }).eq("id", comment.id);
    setBusy(false);
    if (error) {
      toast("error", dbErrorMessage(error, lang));
      return;
    }
    onChanged({ ...comment, body, updated_at: new Date().toISOString() });
    setEditing(false);
  };

  const remove = async () => {
    if (
      !(await confirmAction({
        title: tx("Delete this comment?"),
        description: tx("The comment text will be removed."),
        confirmLabel: tx("Delete"),
        tone: "danger",
      }))
    ) {
      return;
    }
    setBusy(true);
    const now = new Date().toISOString();
    const supabase = await getBrowserClient();
    const { error } = await supabase
      .from("post_comments")
      .update({ deleted_at: now, body: "", updated_at: now })
      .eq("id", comment.id);
    setBusy(false);
    if (error) {
      toast("error", dbErrorMessage(error, lang));
      return;
    }
    onChanged({ ...comment, deleted_at: now, body: "" });
  };

  return (
    <li className="flex items-start gap-2.5">
      <Avatar name={comment.author_name ?? ""} src={comment.author_avatar_url} size="sm" />
      <div className="min-w-0 flex-1">
        <div className="rounded-2xl bg-surface-2 px-3 py-2">
          <p className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-ink">
            <span className="break-words">{comment.author_name ?? tx("Community member")}</span>
            {comment.author_is_verified_donor && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand">
                <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {tx("Verified donor")}
              </span>
            )}
            {comment.author_blood_group && <BloodGroupBadge group={comment.author_blood_group} size="sm" />}
          </p>
          {deleted ? (
            <p className="mt-0.5 text-sm italic text-ink-3">{tx("This comment was removed")}</p>
          ) : editing ? (
            <form onSubmit={save} className="mt-1.5">
              <label className="sr-only" htmlFor={`edit-comment-${comment.id}`}>
                {tx("Edit comment")}
              </label>
              <textarea
                id={`edit-comment-${comment.id}`}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                rows={2}
                maxLength={1000}
                className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-base text-ink outline-none focus:border-brand-400"
              />
              <div className="mt-2 flex gap-2">
                <button type="submit" disabled={busy} className="btn-primary btn-sm min-h-11">
                  {tx("Save")}
                </button>
                <button type="button" onClick={() => setEditing(false)} className="btn-outline btn-sm min-h-11">
                  {tx("Cancel")}
                </button>
              </div>
            </form>
          ) : (
            <p className="mt-0.5 whitespace-pre-wrap break-words text-sm leading-6 text-ink-2">{comment.body}</p>
          )}
        </div>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 px-1 text-xs text-ink-3">
          <time dateTime={comment.created_at} title={fmtDate(comment.created_at, lang)}>
            {relativeTime(comment.created_at, lang === "en")}
          </time>
          {!deleted && currentUserId && (
            <button type="button" onClick={() => onReply(comment)} className="min-h-8 font-semibold text-brand">
              {tx("Reply")}
            </button>
          )}
          {!deleted && (own || isStaff) && (
            <>
              {own && (
                <button type="button" onClick={() => { setDraft(comment.body); setEditing(true); }} className="min-h-8 font-semibold text-brand">
                  {tx("Edit")}
                </button>
              )}
              <button type="button" onClick={() => void remove()} disabled={busy} className="min-h-8 font-semibold text-blood">
                {tx("Delete")}
              </button>
            </>
          )}
        </p>
      </div>
    </li>
  );
}

export function CommunityPostCard({
  initialPost,
  initialComments,
  currentUserId,
  currentUserName,
  currentUserAvatarUrl,
  initialReaction,
  initialSaved,
  isStaff,
  onRemoved,
  onUpdated,
}: {
  initialPost: CommunityPost;
  initialComments: CommunityComment[];
  currentUserId: string | null;
  currentUserName: string | null;
  currentUserAvatarUrl: string | null;
  initialReaction?: ReactionType | null;
  initialSaved?: boolean;
  isStaff?: boolean;
  onRemoved?: (id: string) => void;
  onUpdated?: (post: CommunityPost) => void;
}) {
  const { t: tx, lang } = useTr();
  const en = lang === "en";
  const toast = useToast();
  const confirmAction = useConfirm();
  const router = useRouter();
  const [post, setPost] = useState(initialPost);
  const [comments, setComments] = useState<CommunityComment[]>(initialComments);
  const [reaction, setReaction] = useState<ReactionType | null>(initialReaction ?? null);
  const [saved, setSaved] = useState(Boolean(initialSaved));
  const [likeCount, setLikeCount] = useState(initialPost.like_count);
  const [supportCount, setSupportCount] = useState(initialPost.support_count);
  const [shareCount, setShareCount] = useState(initialPost.share_count);
  const [shared, setShared] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [commentDraft, setCommentDraft] = useState("");
  const [replyTo, setReplyTo] = useState<CommunityComment | null>(null);
  const [commentBusy, setCommentBusy] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("misleading");
  const [reportDetails, setReportDetails] = useState("");
  const [editing, setEditing] = useState(false);
  const [editContent, setEditContent] = useState(initialPost.content);
  const [editCategory, setEditCategory] = useState(initialPost.category);
  const [editBloodGroup, setEditBloodGroup] = useState(initialPost.blood_group ?? "");
  const [editImages, setEditImages] = useState<string[]>(initialPost.image_urls ?? []);
  const editFileRef = useRef<HTMLInputElement>(null);

  const own = currentUserId !== null && post.author_id === currentUserId;
  const CategoryIcon = CATEGORY_ICONS[post.category] ?? Droplet;
  const commentCount = comments.filter((c) => !c.deleted_at).length;

  const byId = useMemo(() => new Map(comments.map((c) => [c.id, c])), [comments]);
  const roots = useMemo(
    () =>
      comments
        .filter((c) => threadRootId(c, byId) === c.id)
        .sort((a, b) => +new Date(a.created_at) - +new Date(b.created_at)),
    [comments, byId],
  );

  const applyPost = (next: CommunityPost) => {
    setPost(next);
    onUpdated?.(next);
  };

  const react = async (nextReaction: ReactionType) => {
    if (!currentUserId) return;
    const previousReaction = reaction;
    const previousLike = likeCount;
    const previousSupport = supportCount;
    const optimisticLike = previousLike - (previousReaction === "like" ? 1 : 0) + (nextReaction === "like" ? 1 : 0);
    const optimisticSupport =
      previousSupport - (previousReaction === "support" ? 1 : 0) + (nextReaction === "support" ? 1 : 0);
    const removing = previousReaction === nextReaction;
    setReaction(removing ? null : nextReaction);
    setLikeCount(removing ? previousLike - (previousReaction === "like" ? 1 : 0) : optimisticLike);
    setSupportCount(removing ? previousSupport - (previousReaction === "support" ? 1 : 0) : optimisticSupport);
    try {
      const supabase = await getBrowserClient();
      if (removing) {
        const { error } = await supabase.from("post_reactions").delete().eq("post_id", post.id).eq("user_id", currentUserId);
        if (error) throw error;
      } else if (previousReaction) {
        const { error } = await supabase
          .from("post_reactions")
          .update({ reaction: nextReaction, updated_at: new Date().toISOString() })
          .eq("post_id", post.id)
          .eq("user_id", currentUserId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("post_reactions").insert({ post_id: post.id, user_id: currentUserId, reaction: nextReaction });
        if (error) throw error;
      }
    } catch (err) {
      setReaction(previousReaction);
      setLikeCount(previousLike);
      setSupportCount(previousSupport);
      toast("error", dbErrorMessage(err as { code?: string; message?: string }, lang));
    }
  };

  const toggleSave = async () => {
    if (!currentUserId) return;
    const next = !saved;
    setSaved(next);
    try {
      const supabase = await getBrowserClient();
      const query = next
        ? supabase.from("saved_posts").insert({ post_id: post.id, user_id: currentUserId })
        : supabase.from("saved_posts").delete().eq("post_id", post.id).eq("user_id", currentUserId);
      const { error } = await query;
      if (error) throw error;
      toast("success", next ? tx("Saved") : tx("Removed from saved"));
    } catch (err) {
      setSaved(!next);
      toast("error", dbErrorMessage(err as { code?: string; message?: string }, lang));
    }
  };

  const share = async () => {
    const url = `${window.location.origin}/community/${post.id}`;
    if (currentUserId && !shared) {
      try {
        const supabase = await getBrowserClient();
        const { error } = await supabase.from("post_shares").insert({ post_id: post.id, user_id: currentUserId });
        if (!error) {
          setShared(true);
          setShareCount((n) => n + 1);
        } else if (error.code === "23505") {
          setShared(true);
        } else {
          throw error;
        }
      } catch (err) {
        toast("error", dbErrorMessage(err as { code?: string; message?: string }, lang));
      }
    }
    try {
      const nav = navigator as Navigator & { share?: (data: ShareData) => Promise<void> };
      if (nav.share) {
        await nav.share({ title: tx("Blood community post"), text: post.content.slice(0, 180), url });
      } else {
        await navigator.clipboard.writeText(url);
        toast("success", tx("Link copied"));
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      try {
        await navigator.clipboard.writeText(url);
        toast("success", tx("Link copied"));
      } catch {
        toast("info", tx("Copy this link to share"));
      }
    }
  };

  const submitComment = async (e: FormEvent) => {
    e.preventDefault();
    const body = commentDraft.trim();
    if (!currentUserId || !body || body.length > 1000 || commentBusy) return;
    setCommentBusy(true);
    try {
      const supabase = await getBrowserClient();
      const parentId = replyTo ? threadRootId(replyTo, byId) : null;
      const { data, error } = await supabase
        .from("post_comments")
        .insert({ post_id: post.id, author_id: currentUserId, parent_id: parentId, body })
        .select("id, created_at, updated_at")
        .single();
      if (error) throw error;
      const created: CommunityComment = {
        id: data.id,
        post_id: post.id,
        author_id: currentUserId,
        parent_id: parentId,
        body,
        created_at: data.created_at,
        updated_at: data.updated_at,
        deleted_at: null,
        author_name: currentUserName,
        author_avatar_url: currentUserAvatarUrl,
        author_blood_group: null,
        author_is_verified_donor: false,
      };
      setComments((prev) => [...prev, created]);
      setCommentDraft("");
      setReplyTo(null);
      setShowComments(true);
    } catch (err) {
      toast("error", dbErrorMessage(err as { code?: string; message?: string }, lang));
    } finally {
      setCommentBusy(false);
    }
  };

  const submitReport = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentUserId) return;
    const supabase = await getBrowserClient();
    const { error } = await supabase.from("post_reports").insert({
      post_id: post.id,
      reporter_id: currentUserId,
      reason: reportReason,
      details: reportDetails.trim() || null,
    });
    if (error) {
      toast(
        "error",
        error.code === "23505"
          ? tx("You have already reported this post. Our team will review it.")
          : dbErrorMessage(error, lang),
      );
      return;
    }
    setReportOpen(false);
    setReportDetails("");
    toast("success", tx("Report received. Our team will review it."));
  };

  const saveEdit = async (e: FormEvent) => {
    e.preventDefault();
    const urls = [...editImages];
    try {
      const supabase = await getBrowserClient();
      const { error } = await supabase.rpc("update_community_post", {
        p_post_id: post.id,
        p_category: editCategory,
        p_content: editContent.trim(),
        p_image_urls: urls,
        p_blood_group: editBloodGroup || null,
        p_linked_request_id: post.linked_request_id,
        p_linked_campaign_id: post.linked_campaign_id,
      });
      if (error) throw error;
      applyPost({
        ...post,
        category: editCategory,
        content: editContent.trim(),
        blood_group: editBloodGroup || null,
        image_urls: urls,
        updated_at: new Date().toISOString(),
      });
      setEditing(false);
      toast("success", tx("Post updated"));
    } catch (err) {
      toast("error", dbErrorMessage(err as { code?: string; message?: string }, lang));
    }
  };

  const addEditPhotos = async (list: FileList | null) => {
    if (!list) return;
    const picked = Array.from(list).filter((f) => f.type.startsWith("image/"));
    const slots = Math.max(0, 4 - editImages.length);
    if (picked.length === 0 || slots === 0) return;
    try {
      const urls: string[] = [];
      for (const file of picked.slice(0, slots)) urls.push(await uploadPhoto(file));
      setEditImages((prev) => [...prev, ...urls].slice(0, 4));
    } catch {
      toast("error", tx("Photo upload failed"));
    }
    if (editFileRef.current) editFileRef.current.value = "";
  };

  const removePost = async () => {
    if (
      !(await confirmAction({
        title: tx("Delete this post?"),
        description: tx("The post will be removed from the blood community feed."),
        confirmLabel: tx("Delete"),
        tone: "danger",
      }))
    ) {
      return;
    }
    const supabase = await getBrowserClient();
    const { error } = await supabase.rpc("delete_community_post", { p_post_id: post.id });
    if (error) {
      toast("error", dbErrorMessage(error, lang));
      return;
    }
    onRemoved?.(post.id);
    if (!onRemoved) router.refresh();
  };

  const moderate = async (action: "hide" | "restore" | "remove") => {
    if (
      action !== "restore" &&
      !(await confirmAction({
        title: action === "hide" ? tx("Hide this post?") : tx("Remove this post?"),
        confirmLabel: action === "hide" ? tx("Hide") : tx("Remove"),
        tone: "danger",
      }))
    ) {
      return;
    }
    const supabase = await getBrowserClient();
    const { error } = await supabase.rpc("moderate_community_post", { p_post_id: post.id, p_action: action });
    if (error) {
      toast("error", dbErrorMessage(error, lang));
      return;
    }
    if (action === "remove") {
      onRemoved?.(post.id);
      if (!onRemoved) router.refresh();
      return;
    }
    applyPost({ ...post, status: action === "hide" ? "hidden" : "published" });
    toast("success", action === "hide" ? tx("Post hidden") : tx("Post restored"));
  };

  const loginLink = `/login?next=${encodeURIComponent("/community")}`;
  const images = post.image_urls ?? [];

  return (
    <Card as="article" id={`post-${post.id}`} className="scroll-mt-24 p-4 sm:p-5">
      <header className="flex items-start gap-3">
        <Avatar name={post.author_name ?? ""} src={post.author_avatar_url} size="md" />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-1.5 font-semibold text-ink">
            <span className="break-words">{post.author_name ?? tx("Community member")}</span>
            {post.author_is_verified_donor ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand">
                <BadgeCheck className="h-4 w-4" aria-hidden="true" />
                {tx("Verified donor")}
              </span>
            ) : post.author_is_verified_member ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand">
                <BadgeCheck className="h-4 w-4" aria-hidden="true" />
                {tx("Verified member")}
              </span>
            ) : null}
            {post.blood_group ? <BloodGroupBadge group={post.blood_group} size="sm" /> : post.author_blood_group ? <BloodGroupBadge group={post.author_blood_group} size="sm" /> : null}
          </p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-3">
            <Link href={`/community/${post.id}`} className="hover:text-brand hover:underline">
              <time dateTime={post.created_at} title={fmtDate(post.created_at, lang)}>
                {relativeTime(post.created_at, en)}
              </time>
            </Link>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-2 py-0.5 font-semibold text-ink-2">
              <CategoryIcon className="h-3.5 w-3.5" aria-hidden="true" />
              {categoryLabel(post.category, lang)}
            </span>
            {post.author_is_verified_donor && post.author_availability && (
              <span>{availabilityLabel(post.author_availability, lang)}</span>
            )}
            {post.status !== "published" && (
              <span className="rounded-full bg-warning-50 px-2 py-0.5 font-semibold text-warning-700 ring-1 ring-warning-200 dark:bg-warning-500/10">
                {post.status === "hidden" ? tx("Hidden") : tx("Removed")}
              </span>
            )}
          </p>
        </div>
      </header>

      {images.length > 0 && (
        <div className={`mt-4 grid gap-2 ${images.length > 1 ? "grid-cols-2" : ""}`}>
          {images.map((url, i) => (
            <div
              key={url + i}
              className={`relative overflow-hidden rounded-2xl bg-surface-2 ${
                images.length === 1 ? "aspect-[16/10]" : i === 0 && images.length === 3 ? "col-span-2 aspect-[16/9]" : "aspect-square"
              }`}
            >
              <SmartImage src={url} alt={tx("Blood donation related photo")} sizes="(max-width: 768px) 100vw, 640px" className="object-cover" />
            </div>
          ))}
        </div>
      )}

      <p className="mt-4 whitespace-pre-wrap break-words text-base leading-7 text-ink">{post.content}</p>

      {post.linked_request_id && (
        <Link
          href={`/requests/${post.linked_request_id}`}
          className="mt-4 flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-blood-100 bg-blood-50 px-4 py-3 text-sm text-ink transition hover:border-blood-200 dark:border-blood-500/20 dark:bg-blood-950/40"
        >
          <span className="font-bold text-blood">{tx("Linked blood request")}</span>
          {post.linked_request_blood_group && <BloodGroupBadge group={post.linked_request_blood_group} size="sm" />}
          <span className="break-words">
            {post.linked_request_hospital}
            {post.linked_request_upazila ? ` · ${post.linked_request_upazila}` : ""}
            {post.linked_request_needed_date ? ` · ${fmtDate(post.linked_request_needed_date, lang)}` : ""}
          </span>
        </Link>
      )}

      {post.linked_campaign_id && post.linked_campaign_title && (
        <Link
          href="/campaigns"
          className="mt-3 flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-line bg-surface-2 px-4 py-3 text-sm text-ink transition hover:border-brand-200"
        >
          <span className="font-bold text-brand">{tx("Campaign")}</span>
          <span className="break-words">{post.linked_campaign_title}</span>
          {post.linked_campaign_starts_at && <span>{fmtDate(post.linked_campaign_starts_at, lang)}</span>}
        </Link>
      )}

      {(likeCount + supportCount > 0 || commentCount > 0 || shareCount > 0) && (
        <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-3" aria-label={tx("Post activity")}>
          <span>
            {tx("Likes")} {likeCount.toLocaleString(en ? "en-US" : "bn-BD")} · {tx("Support")} {supportCount.toLocaleString(en ? "en-US" : "bn-BD")}
          </span>
          <span>
            {tx("Comments")} {commentCount.toLocaleString(en ? "en-US" : "bn-BD")}
          </span>
          <span>
            {tx("Shares")} {shareCount.toLocaleString(en ? "en-US" : "bn-BD")}
          </span>
        </p>
      )}

      <div className="mt-3 grid grid-cols-4 gap-1 border-t border-line pt-2">
        {currentUserId ? (
          <>
            <button
              type="button"
              onClick={() => void react("like")}
              aria-pressed={reaction === "like"}
              className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-1 text-sm font-semibold transition ${reaction === "like" ? "bg-tint text-brand" : "text-ink-2 hover:bg-surface-2"}`}
            >
              <ThumbsUp className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{tx("Like")}</span>
            </button>
            <button
              type="button"
              onClick={() => void react("support")}
              aria-pressed={reaction === "support"}
              className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-1 text-sm font-semibold transition ${reaction === "support" ? "bg-blood-50 text-blood dark:bg-blood-950/60" : "text-ink-2 hover:bg-surface-2"}`}
            >
              <HeartHandshake className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{tx("Support")}</span>
            </button>
          </>
        ) : (
          <>
            <Link href={loginLink} className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-1 text-sm font-semibold text-ink-2 hover:bg-surface-2">
              <ThumbsUp className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{tx("Like")}</span>
            </Link>
            <Link href={loginLink} className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-1 text-sm font-semibold text-ink-2 hover:bg-surface-2">
              <HeartHandshake className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{tx("Support")}</span>
            </Link>
          </>
        )}
        <button
          type="button"
          onClick={() => setShowComments((v) => !v)}
          aria-expanded={showComments}
          className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-1 text-sm font-semibold text-ink-2 transition hover:bg-surface-2"
        >
          <MessageCircle className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
          <span className="truncate">{tx("Comment")}</span>
        </button>
        <button
          type="button"
          onClick={() => void share()}
          className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-1 text-sm font-semibold text-ink-2 transition hover:bg-surface-2"
        >
          <Share2 className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
          <span className="truncate">{tx("Share")}</span>
        </button>
      </div>

      <div className="mt-1 flex flex-wrap items-center gap-1">
        {currentUserId ? (
          <button
            type="button"
            onClick={() => void toggleSave()}
            aria-pressed={saved}
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold ${saved ? "text-brand" : "text-ink-2 hover:bg-surface-2"}`}
          >
            <Bookmark className={`h-4 w-4 ${saved ? "fill-current" : ""}`} aria-hidden="true" />
            {saved ? tx("Saved") : tx("Save")}
          </button>
        ) : (
          <Link href={loginLink} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold text-ink-2 hover:bg-surface-2">
            <Bookmark className="h-4 w-4" aria-hidden="true" />
            {tx("Save")}
          </Link>
        )}
        {!own && currentUserId && (
          <button type="button" onClick={() => setReportOpen((v) => !v)} aria-expanded={reportOpen} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold text-ink-2 hover:bg-surface-2">
            <Flag className="h-4 w-4" aria-hidden="true" />
            {tx("Report")}
          </button>
        )}
        {(own || isStaff) && (
          <>
            {own && post.status !== "removed" && (
              <button
                type="button"
                onClick={() => {
                  setEditContent(post.content);
                  setEditCategory(post.category);
                  setEditBloodGroup(post.blood_group ?? "");
                  setEditImages(post.image_urls ?? []);
                  setEditing((v) => !v);
                }}
                aria-expanded={editing}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold text-ink-2 hover:bg-surface-2"
              >
                <Pencil className="h-4 w-4" aria-hidden="true" />
                {tx("Edit")}
              </button>
            )}
            <button type="button" onClick={() => void removePost()} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold text-blood hover:bg-blood-50 dark:hover:bg-blood-950/60">
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              {tx("Delete")}
            </button>
          </>
        )}
        {isStaff && !own && post.status === "published" && (
          <button type="button" onClick={() => void moderate("hide")} className="inline-flex min-h-11 items-center rounded-xl px-2.5 text-sm font-semibold text-ink-2 hover:bg-surface-2">
            {tx("Hide for review")}
          </button>
        )}
        {isStaff && post.status === "hidden" && (
          <button type="button" onClick={() => void moderate("restore")} className="inline-flex min-h-11 items-center rounded-xl px-2.5 text-sm font-semibold text-brand hover:bg-tint">
            {tx("Restore post")}
          </button>
        )}
      </div>

      {editing && own && (
        <form onSubmit={saveEdit} className="mt-3 space-y-3 rounded-2xl bg-surface-2 p-3">
          <label className="label" htmlFor={`edit-post-content-${post.id}`}>
            {tx("Edit post")}
          </label>
          <textarea
            id={`edit-post-content-${post.id}`}
            value={editContent}
            onChange={(e) => setEditContent(e.target.value)}
            rows={4}
            maxLength={5000}
            className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-base text-ink outline-none focus:border-brand-400"
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor={`edit-post-category-${post.id}`}>
                {tx("Post category")}
              </label>
              <select id={`edit-post-category-${post.id}`} className="input min-h-11" value={editCategory} onChange={(e) => setEditCategory(e.target.value)}>
                {POST_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {lang === "en" ? c.en : c.bn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor={`edit-post-group-${post.id}`}>
                {tx("Blood group (optional)")}
              </label>
              <select id={`edit-post-group-${post.id}`} className="input min-h-11" value={editBloodGroup} onChange={(e) => setEditBloodGroup(e.target.value)}>
                <option value="">{tx("None")}</option>
                {BLOOD_GROUPS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {editImages.length > 0 && (
            <ul className="flex flex-wrap gap-2" aria-label={tx("Post photos")}>
              {editImages.map((url, i) => (
                <li key={url + i} className="relative h-20 w-20 overflow-hidden rounded-xl">
                  <SmartImage src={url} alt={tx("Blood donation related photo")} sizes="80px" className="object-cover" />
                  <button
                    type="button"
                    onClick={() => setEditImages((prev) => prev.filter((_, idx) => idx !== i))}
                    aria-label={tx("Remove photo")}
                    className="absolute right-1 top-1 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <input ref={editFileRef} type="file" accept="image/*" multiple className="sr-only" aria-label={tx("Add photos")} onChange={(e) => void addEditPhotos(e.target.files)} />
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => editFileRef.current?.click()} className="btn-outline btn-sm min-h-11">
              <ImagePlus className="h-4 w-4" aria-hidden="true" />
              {tx("Add photos")}
            </button>
            <button type="submit" className="btn-primary btn-sm min-h-11">
              {tx("Save changes")}
            </button>
            <button type="button" onClick={() => setEditing(false)} className="btn-outline btn-sm min-h-11">
              {tx("Cancel")}
            </button>
          </div>
        </form>
      )}

      {reportOpen && currentUserId && !own && (
        <form onSubmit={submitReport} className="mt-3 space-y-3 rounded-2xl bg-surface-2 p-3">
          <div>
            <label className="label" htmlFor={`report-reason-${post.id}`}>
              {tx("Why are you reporting this post?")}
            </label>
            <select id={`report-reason-${post.id}`} className="input min-h-11" value={reportReason} onChange={(e) => setReportReason(e.target.value)}>
              {REPORT_REASONS.map((r) => (
                <option key={r.value} value={r.value}>
                  {lang === "en" ? r.en : r.bn}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor={`report-details-${post.id}`}>
              {tx("Details (optional)")}
            </label>
            <textarea
              id={`report-details-${post.id}`}
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              rows={2}
              maxLength={500}
              className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-base text-ink outline-none focus:border-brand-400"
            />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="btn-blood btn-sm min-h-11">
              {tx("Send report")}
            </button>
            <button type="button" onClick={() => setReportOpen(false)} className="btn-outline btn-sm min-h-11">
              {tx("Cancel")}
            </button>
          </div>
        </form>
      )}

      {showComments && (
        <section className="mt-4 border-t border-line pt-4" aria-label={tx("Comments")}>
          {currentUserId ? (
            <form onSubmit={submitComment} className="flex items-start gap-2.5">
              <Avatar name={currentUserName ?? ""} src={currentUserAvatarUrl} size="sm" />
              <div className="min-w-0 flex-1">
                {replyTo && (
                  <p className="mb-1.5 flex items-center gap-2 text-xs text-ink-3">
                    <span>
                      {tx("Replying to")} {replyTo.author_name ?? ""}
                    </span>
                    <button type="button" onClick={() => setReplyTo(null)} className="inline-flex min-h-8 items-center gap-1 font-semibold text-brand">
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      {tx("Cancel")}
                    </button>
                  </p>
                )}
                <label className="sr-only" htmlFor={`comment-${post.id}`}>
                  {tx("Write a comment")}
                </label>
                <div className="flex gap-2">
                  <input
                    id={`comment-${post.id}`}
                    value={commentDraft}
                    onChange={(e) => setCommentDraft(e.target.value)}
                    maxLength={1000}
                    placeholder={replyTo ? tx("Write a reply…") : tx("Write a comment…")}
                    className="input min-h-11 min-w-0 flex-1"
                  />
                  <button type="submit" disabled={commentBusy || !commentDraft.trim()} aria-label={tx("Send comment")} className="btn-primary min-h-11 shrink-0 px-3">
                    {commentBusy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Send className="h-4 w-4" aria-hidden="true" />}
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <Link href={loginLink} className="btn-outline min-h-11">
              {tx("Log in to comment")}
            </Link>
          )}

          {roots.length > 0 ? (
            <ul className="mt-4 space-y-4">
              {roots.map((root) => (
                <li key={root.id} className="space-y-3">
                  <CommentItem
                    comment={root}
                    currentUserId={currentUserId}
                    isStaff={Boolean(isStaff)}
                    onReply={(c) => {
                      setReplyTo(c);
                      setShowComments(true);
                    }}
                    onChanged={(next) => setComments((prev) => prev.map((c) => (c.id === next.id ? next : c)))}
                  />
                  <ul className="ml-10 space-y-3 border-l-2 border-line pl-3 sm:ml-14">
                    {comments
                      .filter((c) => c.id !== root.id && threadRootId(c, byId) === root.id)
                      .sort((a, b) => +new Date(a.created_at) - +new Date(b.created_at))
                      .map((reply) => (
                        <CommentItem
                          key={reply.id}
                          comment={reply}
                          currentUserId={currentUserId}
                          isStaff={Boolean(isStaff)}
                          onReply={(c) => setReplyTo(c)}
                          onChanged={(next) => setComments((prev) => prev.map((c) => (c.id === next.id ? next : c)))}
                        />
                      ))}
                  </ul>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-ink-3">{tx("No comments yet. Be the first to help with a kind reply.")}</p>
          )}
        </section>
      )}
    </Card>
  );
}

export default function CommunityFeed({
  initialPosts,
  initialComments,
  currentUserId,
  currentUserName,
  currentUserAvatarUrl,
  currentUserBloodGroup,
  currentUserIsVerifiedDonor,
  reactions,
  savedIds,
  isStaff,
  activeRequests = [],
  campaigns = [],
  initialRequestId,
  showComposer = true,
}: {
  initialPosts: CommunityPost[];
  initialComments: CommunityComment[];
  currentUserId: string | null;
  currentUserName: string | null;
  currentUserAvatarUrl: string | null;
  currentUserBloodGroup?: string | null;
  currentUserIsVerifiedDonor?: boolean;
  reactions?: Record<string, ReactionType>;
  savedIds?: string[];
  isStaff?: boolean;
  activeRequests?: ActiveRequestLite[];
  campaigns?: CampaignLite[];
  initialRequestId?: string | null;
  showComposer?: boolean;
}) {
  const { t: tx } = useTr();
  const [posts, setPosts] = useState(initialPosts);
  const savedSet = useMemo(() => new Set(savedIds ?? []), [savedIds]);

  const commentsByPost = useMemo(() => {
    const map = new Map<string, CommunityComment[]>();
    for (const c of initialComments) {
      const list = map.get(c.post_id) ?? [];
      list.push(c);
      map.set(c.post_id, list);
    }
    return map;
  }, [initialComments]);

  return (
    <div className="space-y-4">
      {showComposer &&
        (currentUserId ? (
          <Composer
            currentUserId={currentUserId}
            currentUserName={currentUserName}
            currentUserAvatarUrl={currentUserAvatarUrl}
            currentUserBloodGroup={currentUserBloodGroup ?? null}
            currentUserIsVerifiedDonor={Boolean(currentUserIsVerifiedDonor)}
            activeRequests={activeRequests}
            campaigns={campaigns}
            initialRequestId={initialRequestId}
            onCreated={(post) => setPosts((prev) => [post, ...prev])}
          />
        ) : (
          <Card className="flex flex-wrap items-center gap-3 p-4 sm:p-5">
            <Avatar name="" size="md" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-ink">{tx("Share blood needs and donation news")}</p>
              <p className="text-sm text-ink-2">{tx("Log in to post, react and comment. Everyone can read the feed.")}</p>
            </div>
            <Link href="/login?next=%2Fcommunity" className="btn-primary min-h-11">
              {tx("Log in")}
            </Link>
          </Card>
        ))}

      {posts.length === 0 ? (
        <Card className="p-8 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-blood-50 text-blood dark:bg-blood-950/60" aria-hidden="true">
            <Droplet className="h-7 w-7" />
          </span>
          <p className="mt-3 font-semibold text-ink">{tx("No posts in this category yet")}</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-ink-2">
            {tx("Blood needs, donation stories and campaign news from members will appear here.")}
          </p>
          <Link href="/request-blood" className="btn-blood mt-4 min-h-11">
            {tx("Need blood? Post a request")}
          </Link>
        </Card>
      ) : (
        posts.map((post) => (
          <CommunityPostCard
            key={post.id}
            initialPost={post}
            initialComments={commentsByPost.get(post.id) ?? []}
            currentUserId={currentUserId}
            currentUserName={currentUserName}
            currentUserAvatarUrl={currentUserAvatarUrl}
            initialReaction={reactions?.[post.id] ?? null}
            initialSaved={savedSet.has(post.id)}
            isStaff={isStaff}
            onRemoved={(id) => setPosts((prev) => prev.filter((p) => p.id !== id))}
            onUpdated={(next) => setPosts((prev) => prev.map((p) => (p.id === next.id ? next : p)))}
          />
        ))
      )}

      <p className="text-center text-xs leading-5 text-ink-3">
        {tx("Final blood compatibility and medical eligibility are confirmed by the hospital or blood bank — this feed never declares anyone eligible.")}
      </p>
    </div>
  );
}

