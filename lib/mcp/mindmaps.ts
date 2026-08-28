import type { Firestore } from "firebase-admin/firestore";
import { convertToMarkdown } from "@/lib/mindmap/markdown";
import {
  countDescendants,
  normalizeMindmapData,
} from "@/lib/mindmap/tree";
import type { NodeData } from "@/lib/types";
import type {
  MindmapDetail,
  MindmapDocument,
  MindmapSearchResult,
  MindmapService,
  MindmapStore,
  MindmapSummary,
  TimestampLike,
} from "./types";

export type {
  MindmapDetail,
  MindmapDocument,
  MindmapSearchResult,
  MindmapService,
  MindmapStore,
  MindmapSummary,
} from "./types";

const DEFAULT_LIST_LIMIT = 20;
const MAX_LIST_LIMIT = 50;
const DEFAULT_SEARCH_LIMIT = 20;
const MAX_SEARCH_LIMIT = 50;
const SEARCH_MAP_LIMIT = 100;

export function createMindmapService(store: MindmapStore): MindmapService {
  return {
    async list(userId, requestedLimit = DEFAULT_LIST_LIMIT) {
      const documents = await store.listByUser(
        userId,
        boundLimit(requestedLimit, DEFAULT_LIST_LIMIT, MAX_LIST_LIMIT)
      );

      return documents
        .filter((document) => document.userId === userId)
        .map(toSummary);
    },

    async get(userId, mapId) {
      const document = await store.getById(mapId);
      if (!document || document.userId !== userId) {
        throw new Error("Mind map not found.");
      }

      const data = normalizeMindmapData(document.data);
      const root = data.root ?? data.nodeData;
      return {
        ...toSummary(document),
        data,
        markdown: convertToMarkdown(root),
      };
    },

    async search(userId, query, requestedLimit = DEFAULT_SEARCH_LIMIT) {
      const normalizedQuery = query.trim().toLocaleLowerCase();
      if (!normalizedQuery) throw new Error("Search query is required.");

      const limit = boundLimit(
        requestedLimit,
        DEFAULT_SEARCH_LIMIT,
        MAX_SEARCH_LIMIT
      );
      const documents = await store.listByUser(userId, SEARCH_MAP_LIMIT);
      const results: MindmapSearchResult[] = [];

      for (const document of documents) {
        if (document.userId !== userId) continue;

        const data = normalizeMindmapData(document.data);
        const root = data.root ?? data.nodeData;
        visit(root, []);
        if (results.length >= limit) break;

        function visit(node: NodeData, ancestors: NodeData[]) {
          if (results.length >= limit) return;

          const path = [...ancestors, node];
          if (node.topic.toLocaleLowerCase().includes(normalizedQuery)) {
            results.push({
              mapId: document.id,
              mapTitle: root.topic,
              nodeId: node.id,
              topic: node.topic,
              path: path.map((pathNode) => pathNode.topic),
            });
          }

          for (const child of node.children ?? []) {
            visit(child, path);
            if (results.length >= limit) return;
          }
        }
      }

      return results;
    },
  };
}

export function createFirestoreMindmapStore(database: Firestore): MindmapStore {
  return {
    async listByUser(userId, limit) {
      const snapshot = await database
        .collection("mindmaps")
        .where("userId", "==", userId)
        .orderBy("createdAt", "desc")
        .limit(limit)
        .get();

      return snapshot.docs.map((document) => ({
        ...document.data(),
        id: document.id,
      })) as MindmapDocument[];
    },

    async getById(mapId) {
      const document = await database.collection("mindmaps").doc(mapId).get();
      if (!document.exists) return null;

      return {
        ...document.data(),
        id: document.id,
      } as MindmapDocument;
    },
  };
}

function toSummary(document: MindmapDocument): MindmapSummary {
  const data = normalizeMindmapData(document.data);
  const root = data.root ?? data.nodeData;

  return {
    id: document.id,
    title: root.topic,
    createdAt: timestampToIso(document.createdAt),
    updatedAt: timestampToIso(document.updatedAt),
    isPublic: document.isPublic === true,
    nodeCount: 1 + countDescendants(root),
  };
}

function boundLimit(value: number, fallback: number, maximum: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(maximum, Math.max(1, Math.trunc(value)));
}

function timestampToIso(value: TimestampLike): string | null {
  if (value === null || value === undefined) return null;

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString();
  }

  if (typeof value === "string" || typeof value === "number") {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
  }

  if ("toDate" in value && typeof value.toDate === "function") {
    return timestampToIso(value.toDate());
  }

  if ("seconds" in value && typeof value.seconds === "number") {
    return timestampToIso(value.seconds * 1000);
  }

  return null;
}
