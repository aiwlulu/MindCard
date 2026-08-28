import type { MindmapData } from "@/lib/types";

export type TimestampLike =
  | Date
  | string
  | number
  | { toDate: () => Date }
  | { seconds: number; nanoseconds?: number }
  | null
  | undefined;

/** The small document shape the MCP service needs from its persistence layer. */
export interface MindmapDocument {
  id: string;
  userId?: string;
  data?: unknown;
  createdAt?: TimestampLike;
  updatedAt?: TimestampLike;
  isPublic?: boolean;
  [key: string]: unknown;
}

export interface MindmapSummary {
  id: string;
  title: string;
  createdAt: string | null;
  updatedAt: string | null;
  isPublic: boolean;
  nodeCount: number;
}

export interface MindmapDetail extends MindmapSummary {
  data: MindmapData;
  markdown: string;
}

export interface MindmapSearchResult {
  mapId: string;
  mapTitle: string;
  nodeId: string;
  topic: string;
  path: string[];
}

export interface MindmapStore {
  listByUser(userId: string, limit: number): Promise<MindmapDocument[]>;
  getById(mapId: string): Promise<MindmapDocument | null>;
}

export interface MindmapService {
  list(userId: string, limit?: number): Promise<MindmapSummary[]>;
  get(userId: string, mapId: string): Promise<MindmapDetail>;
  search(
    userId: string,
    query: string,
    limit?: number
  ): Promise<MindmapSearchResult[]>;
}
