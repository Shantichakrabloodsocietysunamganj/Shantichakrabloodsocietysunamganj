import type { Campaign } from "./campaigns";
const encode = (value: string) => value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").replace(/\\/g, "\\\\").replace(/\r\n?|\n/g, "\\n").replace(/;/g, "\\;").replace(/,/g, "\\,");
function fold(line: string) {
  const lines: string[] = []; let part = "", bytes = 0;
  for (const char of line) {
    const size = new TextEncoder().encode(char).length;
    if (bytes + size > 75) { lines.push(part); part = " "; bytes = 1; }
    part += char; bytes += size;
  }
  lines.push(part); return lines.join("\r\n");
}
const stamp = (date: Date) => date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
/** Public schedule only. No roster, donor, contact, medical or token fields. */
export function campaignCalendar(campaign: Campaign, now = new Date()): string | null {
  const start = new Date(campaign.starts_at), end = new Date(campaign.ends_at);
  if (!campaign.is_public || !/^[a-zA-Z0-9-]{1,80}$/.test(campaign.id) || !Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || end <= start) return null;
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Shantichakra//Public Campaign Calendar//EN", "CALSCALE:GREGORIAN", "BEGIN:VEVENT", `UID:${campaign.id}@shantichakra-campaign`, `DTSTAMP:${stamp(now)}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`, `SUMMARY:${encode(campaign.title)}`, `LOCATION:${encode([campaign.venue,campaign.upazila,campaign.district].filter(Boolean).join(", "))}`, "DESCRIPTION:Public schedule only. Confirm arrangements with the organizer. Not a registration or eligibility confirmation.", "END:VEVENT", "END:VCALENDAR"].map(fold).join("\r\n") + "\r\n";
}
export function downloadCampaignCalendar(campaign: Campaign) {
  const calendar = campaignCalendar(campaign); if (!calendar) return;
  const url = URL.createObjectURL(new Blob([calendar], { type: "text/calendar;charset=utf-8" }));
  const anchor = document.createElement("a"); anchor.href = url; anchor.download = "public-campaign.ics";
  document.body.appendChild(anchor); anchor.click(); anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
