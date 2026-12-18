import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin/", "/account/", "/seller/", "/auth/", "/checkout/"],
    },
    sitemap: "https://qetaa-web-production.up.railway.app/sitemap.xml",
    host: "https://qetaa-web-production.up.railway.app",
  };
}
