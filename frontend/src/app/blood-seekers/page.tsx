import { permanentRedirect } from "next/navigation";
import {
  filtersFromSearchParams,
  requestFilterQuery,
  type SearchParamsRecord,
} from "@/lib/filterParams";

/**
 * আগে `/requests` ও `/blood-seekers` দুটি আলাদা তালিকা ছিল — একই অনুরোধ
 * দুই রকম দেখাত। এখন একটাই তালিকা; পুরোনো লিংক ও সার্চ ফল যাতে না ভাঙে,
 * ফিল্টারসহ ৩০৮ (permanent) রিডাইরেক্ট করা হয়।
 */
export default async function BloodSeekersPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsRecord>;
}) {
  const filters = filtersFromSearchParams(await searchParams, { allowOpen: true });
  const query = requestFilterQuery(filters, { allowOpen: true });
  permanentRedirect(`/requests${query ? `?${query}` : ""}`);
}
