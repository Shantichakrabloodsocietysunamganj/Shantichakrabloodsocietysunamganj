import type { MetadataRoute } from "next";

import { absoluteUrl, SITE_URL } from "@/lib/site-url";
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin",
        "/dashboard",
        "/api/",
        "/login",
        "/register",
        "/forgot-password",
        "/notifications",
      ],
    },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
