import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const routes = ["", "/exams", "/privacy", "/terms", "/refund", "/disclaimer", "/contact", "/docs", "/login", "/register"];
  return routes.map((route) => ({
    url: `${base}${route}`,
    lastModified: new Date(),
    changeFrequency: route === "" || route === "/exams" ? "weekly" : "monthly",
    priority: route === "" ? 1 : 0.7,
  }));
}
