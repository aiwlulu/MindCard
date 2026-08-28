import { createHash, timingSafeEqual } from "node:crypto";
import type { AuthInfo } from "@modelcontextprotocol/server";
import { getAdminAuth } from "@/lib/firebase/admin";

export const MCP_READ_SCOPE = "maps:read";

export async function verifyMcpToken(
  _request: Request,
  bearerToken?: string
): Promise<AuthInfo | undefined> {
  if (!bearerToken) return undefined;

  const staticCaller = verifyStaticToken(bearerToken);
  if (staticCaller) return staticCaller;

  try {
    const decodedToken = await getAdminAuth().verifyIdToken(bearerToken);
    if (!decodedToken.uid) return undefined;

    return {
      token: bearerToken,
      clientId: `firebase:${decodedToken.uid}`,
      scopes: [MCP_READ_SCOPE],
      extra: {
        userId: decodedToken.uid,
        authMethod: "firebase-id-token",
      },
    };
  } catch {
    return undefined;
  }
}

function verifyStaticToken(bearerToken: string): AuthInfo | undefined {
  const expectedToken = process.env.MINDCARD_MCP_TOKEN;
  const userId = process.env.MINDCARD_MCP_USER_ID;
  if (!expectedToken || !userId) return undefined;

  const expectedDigest = createHash("sha256").update(expectedToken).digest();
  const actualDigest = createHash("sha256").update(bearerToken).digest();
  if (!timingSafeEqual(actualDigest, expectedDigest)) return undefined;

  return {
    token: bearerToken,
    clientId: `static:${userId}`,
    scopes: [MCP_READ_SCOPE],
    extra: {
      userId,
      authMethod: "static-token",
    },
  };
}
