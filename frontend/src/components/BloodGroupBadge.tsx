import { BLOOD_GROUP_COLORS } from "@/data/constants";

export default function BloodGroupBadge({
  group,
  size = "md",
}: {
  group: string;
  size?: "sm" | "md" | "lg";
}) {
  const color = BLOOD_GROUP_COLORS[group] ?? "bg-surface-2 text-ink ring-line";
  const sizing =
    size === "lg"
      ? "h-14 w-14 text-xl"
      : size === "sm"
        ? "h-8 min-w-8 px-1 text-xs"
        : "h-11 w-11 text-base";

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold ring-1 ${color} ${sizing}`}
    >
      {group}
    </span>
  );
}
