"use client";

import { useEffect } from "react";
import { trackEvent, type ToolName } from "@/lib/analytics";

/** কোন টুল আসলে ব্যবহার হচ্ছে — পাতার শুরুতে একবার রেকর্ড করে। */
export default function ToolView({ tool }: { tool: ToolName }) {
  useEffect(() => {
    trackEvent("tool_view", { tool });
  }, [tool]);
  return null;
}
