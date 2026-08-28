import type {
  AuthInfo,
  CallToolResult,
  McpServer,
} from "@modelcontextprotocol/server";
import { createMcpHandler, withMcpAuth } from "mcp-handler";
import { z } from "zod";
import { getAdminDb } from "@/lib/firebase/admin";
import { MCP_READ_SCOPE, verifyMcpToken } from "@/lib/mcp/auth";
import {
  createFirestoreMindmapStore,
  createMindmapService,
  type MindmapService,
} from "@/lib/mcp/mindmaps";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_LIST_LIMIT = 50;

const listInputSchema = z
  .object({
    limit: z.number().int().min(1).max(MAX_LIST_LIMIT).optional().default(20),
  })
  .strict();

const getInputSchema = z
  .object({
    mapId: z.string().trim().min(1).max(128),
  })
  .strict();

const searchInputSchema = z
  .object({
    query: z.string().trim().min(1).max(200),
    limit: z.number().int().min(1).max(MAX_LIST_LIMIT).optional().default(20),
  })
  .strict();

interface NodeOutput {
  id: string;
  topic: string;
  root?: boolean;
  bold?: boolean;
  hyperLink?: string;
  externalLink?: string;
  collapsed?: boolean;
  children?: NodeOutput[];
}

const nodeOutputSchema: z.ZodType<NodeOutput> = z.lazy(() =>
  z
    .object({
      id: z.string(),
      topic: z.string(),
      root: z.boolean().optional(),
      bold: z.boolean().optional(),
      hyperLink: z.string().optional(),
      externalLink: z.string().optional(),
      collapsed: z.boolean().optional(),
      children: z.array(nodeOutputSchema).optional(),
    })
    .strict()
);

const summaryOutputSchema = z
  .object({
    id: z.string(),
    title: z.string(),
    createdAt: z.string().nullable(),
    updatedAt: z.string().nullable(),
    isPublic: z.boolean(),
    nodeCount: z.number().int().nonnegative(),
  })
  .strict();

const listOutputSchema = z
  .object({ maps: z.array(summaryOutputSchema) })
  .strict();

const detailOutputSchema = z
  .object({
    ...summaryOutputSchema.shape,
    data: z
      .object({
        nodeData: nodeOutputSchema,
        root: nodeOutputSchema.optional(),
      })
      .strict(),
    markdown: z.string(),
  })
  .strict();

const searchOutputSchema = z
  .object({
    matches: z.array(
      z
        .object({
          mapId: z.string(),
          mapTitle: z.string(),
          nodeId: z.string(),
          topic: z.string(),
          path: z.array(z.string()),
        })
        .strict()
    ),
  })
  .strict();

const readOnlyAnnotations = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
} as const;

let mindmapService: MindmapService | undefined;

function getMindmapService(): MindmapService {
  if (!mindmapService) {
    mindmapService = createMindmapService(
      createFirestoreMindmapStore(getAdminDb())
    );
  }
  return mindmapService;
}

function getUserId(authInfo?: AuthInfo): string | null {
  const userId = authInfo?.extra?.userId;
  return typeof userId === "string" && userId.length > 0 ? userId : null;
}

function result<T extends object>(value: T): CallToolResult {
  return {
    content: [{ type: "text", text: JSON.stringify(value) }],
    structuredContent: value as Record<string, unknown>,
  };
}

function errorResult(message: string): CallToolResult {
  return {
    isError: true,
    content: [{ type: "text", text: message }],
  };
}

async function runForUser<T extends object>(
  authInfo: AuthInfo | undefined,
  action: (userId: string) => Promise<T>,
  failureMessage: string
): Promise<CallToolResult> {
  const userId = getUserId(authInfo);
  if (!userId) return errorResult("Authenticated user is unavailable.");

  try {
    return result(await action(userId));
  } catch {
    return errorResult(failureMessage);
  }
}

function initializeMcpServer(server: McpServer) {
  server.registerTool(
    "mindmap.list",
    {
      title: "List MindCards",
      description: "List the authenticated user's MindCard mind maps.",
      inputSchema: listInputSchema,
      outputSchema: listOutputSchema,
      annotations: readOnlyAnnotations,
    },
    async ({ limit }, context) =>
      runForUser(
        context.http?.authInfo,
        async (userId) => ({ maps: await getMindmapService().list(userId, limit) }),
        "Unable to list MindCard mind maps."
      )
  );

  server.registerTool(
    "mindmap.get",
    {
      title: "Get a MindCard",
      description: "Read one of the authenticated user's MindCard mind maps.",
      inputSchema: getInputSchema,
      outputSchema: detailOutputSchema,
      annotations: readOnlyAnnotations,
    },
    async ({ mapId }, context) =>
      runForUser(
        context.http?.authInfo,
        (userId) => getMindmapService().get(userId, mapId),
        "Unable to read that MindCard mind map."
      )
  );

  server.registerTool(
    "mindmap.search",
    {
      title: "Search MindCards",
      description: "Search node topics in the authenticated user's MindCards.",
      inputSchema: searchInputSchema,
      outputSchema: searchOutputSchema,
      annotations: readOnlyAnnotations,
    },
    async ({ query, limit }, context) =>
      runForUser(
        context.http?.authInfo,
        async (userId) => ({
          matches: await getMindmapService().search(userId, query, limit),
        }),
        "Unable to search MindCard mind maps."
      )
  );
}

const handler = createMcpHandler(initializeMcpServer, {
  serverInfo: { name: "mindcard", version: "0.1.0" },
  maxSubscriptions: 0,
});

const authenticatedHandler = withMcpAuth(handler, verifyMcpToken, {
  required: true,
  requiredScopes: [MCP_READ_SCOPE],
});

export { authenticatedHandler as GET, authenticatedHandler as POST };
