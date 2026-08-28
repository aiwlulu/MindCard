import { verifyMcpToken } from "./auth";

const mockVerifyIdToken = jest.fn();

jest.mock("@/lib/firebase/admin", () => ({
  getAdminAuth: () => ({
    verifyIdToken: mockVerifyIdToken,
  }),
}));

describe("MCP authentication", () => {
  const originalEnvironment = { ...process.env };
  const request = {} as Request;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env = { ...originalEnvironment };
    delete process.env.MINDCARD_MCP_TOKEN;
    delete process.env.MINDCARD_MCP_USER_ID;
    mockVerifyIdToken.mockRejectedValue(new Error("invalid token"));
  });

  afterAll(() => {
    process.env = originalEnvironment;
  });

  it("rejects requests without a bearer token", async () => {
    await expect(verifyMcpToken(request)).resolves.toBeUndefined();
    expect(mockVerifyIdToken).not.toHaveBeenCalled();
  });

  it("rejects an invalid Firebase ID token", async () => {
    await expect(
      verifyMcpToken(request, "invalid-firebase-token")
    ).resolves.toBeUndefined();
    expect(mockVerifyIdToken).toHaveBeenCalledWith("invalid-firebase-token");
  });

  it("returns a read-only caller for a valid Firebase ID token", async () => {
    mockVerifyIdToken.mockResolvedValueOnce({
      uid: "user-1",
      email: "owner@example.com",
    });

    await expect(verifyMcpToken(request, "firebase-token")).resolves.toEqual({
      token: "firebase-token",
      clientId: "firebase:user-1",
      scopes: ["maps:read"],
      extra: {
        userId: "user-1",
        authMethod: "firebase-id-token",
      },
    });
  });

  it("supports a private single-user bearer token without calling Firebase", async () => {
    process.env.MINDCARD_MCP_TOKEN = "private-token";
    process.env.MINDCARD_MCP_USER_ID = "user-2";

    await expect(verifyMcpToken(request, "private-token")).resolves.toEqual({
      token: "private-token",
      clientId: "static:user-2",
      scopes: ["maps:read"],
      extra: {
        userId: "user-2",
        authMethod: "static-token",
      },
    });
    expect(mockVerifyIdToken).not.toHaveBeenCalled();
  });

  it("does not accept a mismatched private token", async () => {
    process.env.MINDCARD_MCP_TOKEN = "private-token";
    process.env.MINDCARD_MCP_USER_ID = "user-2";

    await expect(verifyMcpToken(request, "wrong-token")).resolves.toBeUndefined();
    expect(mockVerifyIdToken).toHaveBeenCalledWith("wrong-token");
  });
});
