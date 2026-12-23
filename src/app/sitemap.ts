import { baseUrl } from "./site-url";
import { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();

  return [
    {
      url: baseUrl + "/",
      lastModified,
      changeFrequency: "weekly",
      priority: 1.0,
    },
  ];
}
