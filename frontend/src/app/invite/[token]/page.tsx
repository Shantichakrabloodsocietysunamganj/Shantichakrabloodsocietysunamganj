import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getLang } from "@/lib/i18n-server";
import InviteAccept from "./InviteAccept";

// লিংকটি ব্যক্তিগত — সার্চ ইঞ্জিনে যাওয়া উচিত নয়।
// (স্ট্যাটিক `metadata` নয় — ভাষা অনুযায়ী শিরোনাম আসে।)
export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  return {
    title: lang === "en" ? "Invitation | Shantichakra Blood Society" : "আমন্ত্রণ | শান্তিচক্র ব্লাড সোসাইটি",
    robots: { index: false, follow: false },
  };
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Peek = {
  role: string;
  org_name: string | null;
  invited_by_name: string | null;
  expires_at: string;
  masked_contact: string;
  state: "pending" | "accepted" | "revoked" | "expired";
};

export default async function InvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  if (!UUID_RE.test(token)) {
    return <InviteAccept token={token} peek={null} invalid signedIn={false} />;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data } = await supabase.rpc("peek_invitation", { p_token: token });
  const rows = (data as Peek[] | null) ?? [];
  const peek = rows[0] ?? null;

  return <InviteAccept token={token} peek={peek} invalid={!peek} signedIn={!!user} />;
}
