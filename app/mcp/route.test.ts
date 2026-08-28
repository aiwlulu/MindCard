function mockHandler() {}
function mockAuthHandler() {}

var mockCapturedInitializeServer: any;
const mockRegisterTool = jest.fn();
const mockList = jest.fn();
const mockGet = jest.fn();
const mockSearch = jest.fn();
const mockCreateMindmapService = jest.fn(() => ({
  list: mockList,
  get: mockGet,
  search: mockSearch,
}));
const mockGetAdminDb = jest.fn(() => ({}));

jest.mock("mcp-handler", () => ({
  createMcpHandler: (initializeServer: unknown) => {
    mockCapturedInitializeServer = initializeServer;
    return mockHandler;
  },
  withMcpAuth: (_handler: unknown, _verifyToken: unknown, options: unknown) => {
    (mockAuthHandler as typeof mockAuthHandler & { authOptions?: unknown }).authOptions =
      options;
    return mockAuthHandler;
  },
}));

jest.mock("@/lib/firebase/admin", () => ({
  getAdminDb: () => mockGetAdminDb(),
}));

jest.mock("@/lib/mcp/auth", () => ({
  MCP_READ_SCOPE: "maps:read",
  verifyMcpToken: () => undefined,
}));

jest.mock("@/lib/mcp/mindmaps", () => ({
  createFirestoreMindmapStore: jest.fn(() => ({})),
  createMindmapService: () => mockCreateMindmapService(),
}));

import { GET, POST } from "./route";

const mockInitializeServer = async (server: unknown) => {
  if (!mockCapturedInitializeServer) {
    throw new Error("MCP server initializer was not captured");
  }
  return mockCapturedInitializeServer(server);
};

describe("MCP route", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("wraps a stateless handler with read authorization", () => {
    expect(GET).toBe(mockAuthHandler);
    expect(POST).toBe(mockAuthHandler);
    expect(
      (mockAuthHandler as typeof mockAuthHandler & { authOptions?: unknown }).authOptions
    ).toEqual({
      required: true,
      requiredScopes: ["maps:read"],
    });
  });

  it("registers exactly the three read-only mindmap tools", async () => {
    await mockInitializeServer({ registerTool: mockRegisterTool });

    expect(mockRegisterTool).toHaveBeenCalledTimes(3);
    expect(mockRegisterTool.mock.calls.map(([name]) => name)).toEqual([
      "mindmap.list",
      "mindmap.get",
      "mindmap.search",
    ]);

    for (const [, config] of mockRegisterTool.mock.calls) {
      expect(config.annotations).toEqual({
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      });
      expect(config.inputSchema).toBeDefined();
      expect(config.outputSchema).toBeDefined();
    }

    const [, listConfig] = mockRegisterTool.mock.calls[0];
    const [, getConfig] = mockRegisterTool.mock.calls[1];
    expect(listConfig.inputSchema.safeParse({ limit: 10 }).success).toBe(true);
    expect(listConfig.inputSchema.safeParse({ limit: 0 }).success).toBe(false);
    expect(getConfig.inputSchema.safeParse({ mapId: "map-1" }).success).toBe(true);
    expect(getConfig.inputSchema.safeParse({ mapId: "map-1", extra: true }).success).toBe(
      false
    );
  });

  it("passes the authenticated user to tools and returns structured content", async () => {
    mockList.mockResolvedValueOnce([
      {
        id: "map-1",
        title: "Project",
        createdAt: null,
        updatedAt: null,
        isPublic: false,
        nodeCount: 1,
      },
    ]);
    mockGet.mockResolvedValueOnce({
      id: "map-1",
      title: "Project",
      createdAt: null,
      updatedAt: null,
      isPublic: false,
      nodeCount: 1,
      data: { nodeData: { id: "root", topic: "Project" } },
      markdown: "# Project\n",
    });
    mockSearch.mockResolvedValueOnce([
      {
        mapId: "map-1",
        mapTitle: "Project",
        nodeId: "root",
        topic: "Project",
        path: ["Project"],
      },
    ]);
    await mockInitializeServer({ registerTool: mockRegisterTool });

    const context = {
      http: {
        authInfo: {
          token: "private-token",
          clientId: "static:user-1",
          scopes: ["maps:read"],
          extra: { userId: "user-1" },
        },
      },
    };
    const listHandler = mockRegisterTool.mock.calls[0][2];
    const getHandler = mockRegisterTool.mock.calls[1][2];
    const searchHandler = mockRegisterTool.mock.calls[2][2];

    await expect(listHandler({ limit: 10 }, context)).resolves.toMatchObject({
      structuredContent: { maps: [{ id: "map-1" }] },
    });
    await expect(getHandler({ mapId: "map-1" }, context)).resolves.toMatchObject({
      structuredContent: { id: "map-1", markdown: "# Project\n" },
    });
    await expect(searchHandler({ query: "project", limit: 5 }, context)).resolves.toMatchObject({
      structuredContent: { matches: [{ nodeId: "root" }] },
    });

    expect(mockList).toHaveBeenCalledWith("user-1", 10);
    expect(mockGet).toHaveBeenCalledWith("user-1", "map-1");
    expect(mockSearch).toHaveBeenCalledWith("user-1", "project", 5);
    expect(mockGetAdminDb).toHaveBeenCalledTimes(1);
    expect(mockCreateMindmapService).toHaveBeenCalledTimes(1);
  });

  it("returns a safe tool error when caller context has no user id", async () => {
    await mockInitializeServer({ registerTool: mockRegisterTool });
    const listHandler = mockRegisterTool.mock.calls[0][2];

    await expect(
      listHandler({ limit: 10 }, { http: { authInfo: { scopes: ["maps:read"] } } })
    ).resolves.toMatchObject({ isError: true });
    expect(mockList).not.toHaveBeenCalled();
  });
});
