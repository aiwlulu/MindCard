import type { Metadata } from "next";
import { normalizeMindmapData } from "@/lib/mindmap/tree";
import { OG_IMAGE, SITE_NAME } from "@/lib/site";

const MAX_DESCRIPTION = 160;

/** Link-preview metadata for /share/[id]; private or missing maps reveal nothing. */
export function buildShareMetadata(id: string, stored: unknown): Metadata {
  const record = stored as { data?: unknown; isPublic?: boolean } | null;
  const url = `/share/${encodeURIComponent(id)}`;

  if (!record || record.isPublic !== true) {
    return {
      title: "Shared mind map",
      robots: { index: false },
      openGraph: { title: `Shared mind map | ${SITE_NAME}`, url, images: [OG_IMAGE] },
      twitter: { card: "summary_large_image", images: [OG_IMAGE.url] },
    };
  }

  const root = normalizeMindmapData(record.data).nodeData;
  const topic = root.topic.trim() || "Untitled mind map";
  const branches = (root.children ?? []).map((child) => child.topic.trim()).filter(Boolean);
  let description = branches.length
    ? `A mind map on ${SITE_NAME}: ${branches.join(" · ")}`
    : `A mind map on ${SITE_NAME}.`;
  if (description.length > MAX_DESCRIPTION) {
    description = `${description.slice(0, MAX_DESCRIPTION - 1).trimEnd()}…`;
  }

  return {
    title: topic,
    description,
    openGraph: {
      type: "article",
      title: topic,
      description,
      url,
      siteName: SITE_NAME,
      images: [OG_IMAGE],
    },
    twitter: { card: "summary_large_image", title: topic, description, images: [OG_IMAGE.url] },
  };
}
