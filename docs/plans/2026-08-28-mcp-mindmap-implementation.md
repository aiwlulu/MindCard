# MindCard MCP Integration Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a Vercel-hosted, authenticated, read-only MCP endpoint that lets Codex and Claude list, inspect, and search the current user's MindCard mind maps while keeping future write operations behind a shared service boundary.

**Architecture:** Mount a stateless Streamable HTTP MCP handler at `app/mcp/route.ts` using Vercel's `mcp-handler` package. The route will pass authenticated caller context into a framework-independent `lib/mcp` service that reads Firestore through Firebase Admin and enforces ownership explicitly. The first release accepts a configured bearer token for a private deployment and Firebase Auth ID tokens when supplied; it exposes no create, update, or delete tool.

**Tech Stack:** Next.js App Router, Vercel Functions, `mcp-handler` v2, MCP TypeScript SDK v2, Zod 4, Firebase Admin SDK, Firestore, Jest, Testing Library, TypeScript.

### Task 1: Add MCP and server-side Firebase dependencies

**Files:**
- Modify: `package.json`
- Modify: `package-lock.json`
- Create: `lib/firebase/admin.ts`
- Test: `lib/firebase/admin.test.ts`

**Step 1: Write the failing test**

Add tests that verify Firebase Admin initialization is lazy, uses the separated Vercel environment variables, normalizes escaped private-key newlines, and reuses the same initialized app.

**Step 2: Run test to verify it fails**

Run: `npm test -- --runInBand lib/firebase/admin.test.ts`
Expected: FAIL because the Admin Firebase module does not exist.

**Step 3: Write minimal implementation**

Install `mcp-handler@^2`, `@modelcontextprotocol/server@^2`, `zod@^4`, and `firebase-admin`. Implement lazy `getAdminAuth()` and `getAdminDb()` helpers using `getApps()`/`initializeApp()` and the Vercel-safe environment variables `FIREBASE_ADMIN_PROJECT_ID`, `FIREBASE_ADMIN_CLIENT_EMAIL`, and `FIREBASE_ADMIN_PRIVATE_KEY`.

**Step 4: Run test to verify it passes**

Run: `npm test -- --runInBand lib/firebase/admin.test.ts`
Expected: PASS.

**Step 5: Commit**

```bash
git add package.json package-lock.json lib/firebase/admin.ts lib/firebase/admin.test.ts
git commit -m "feat(mcp): add server-side firebase dependencies"
```

### Task 2: Add authenticated MCP caller verification

**Files:**
- Create: `lib/mcp/auth.ts`
- Test: `lib/mcp/auth.test.ts`

**Step 1: Write the failing test**

Cover missing tokens, invalid tokens, valid Firebase ID tokens, and the private single-user bearer-token mode. Assert that valid callers receive the `maps:read` scope and a `userId`, while invalid callers return `undefined`. Assert that static token comparison does not log or expose the token.

**Step 2: Run test to verify it fails**

Run: `npm test -- --runInBand lib/mcp/auth.test.ts`
Expected: FAIL because the verifier does not exist.

**Step 3: Write minimal implementation**

Implement `verifyMcpToken(request, bearerToken)` returning MCP `AuthInfo`. Prefer the configured `MINDCARD_MCP_TOKEN` plus `MINDCARD_MCP_USER_ID` for a private deployment, comparing SHA-256 digests with `timingSafeEqual`; otherwise verify the bearer token with Firebase Admin Auth. Return only `maps:read` in this release. Never accept query-string tokens and never log secrets.

**Step 4: Run test to verify it passes**

Run: `npm test -- --runInBand lib/mcp/auth.test.ts`
Expected: PASS.

**Step 5: Commit**

```bash
git add lib/mcp/auth.ts lib/mcp/auth.test.ts
git commit -m "feat(mcp): verify authenticated callers"
```

### Task 3: Build the read-only mind-map service boundary

**Files:**
- Create: `lib/mcp/types.ts`
- Create: `lib/mcp/mindmaps.ts`
- Test: `lib/mcp/mindmaps.test.ts`

**Step 1: Write the failing test**

Test an injected Firestore-like store and verify:

- `list(userId, limit)` returns only that user's map summaries with bounded results and ISO timestamps.
- `get(userId, mapId)` rejects missing maps and maps owned by another user, and returns normalized tree data plus Markdown.
- `search(userId, query, limit)` matches node topics case-insensitively, returns map/node IDs and ancestor paths, and caps results.
- The response projection omits internal ownership fields and does not expose arbitrary Firestore document data.

**Step 2: Run test to verify it fails**

Run: `npm test -- --runInBand lib/mcp/mindmaps.test.ts`
Expected: FAIL because the service does not exist.

**Step 3: Write minimal implementation**

Define a small `MindmapStore` interface and a Firestore Admin implementation. Reuse `normalizeMindmapData`, `findNodePath`, `countDescendants`, and `convertToMarkdown` from the existing mind-map modules. Keep all operations parameterized by authenticated `userId`. Use bounded Firestore queries and in-memory topic scanning for the first search implementation. Keep future write methods out of the public interface for now, but make this service the single place where ownership and validation will live.

**Step 4: Run test to verify it passes**

Run: `npm test -- --runInBand lib/mcp/mindmaps.test.ts`
Expected: PASS.

**Step 5: Commit**

```bash
git add lib/mcp/types.ts lib/mcp/mindmaps.ts lib/mcp/mindmaps.test.ts
git commit -m "feat(mcp): add read-only mindmap service"
```

### Task 4: Expose the service through Vercel's MCP route

**Files:**
- Create: `app/mcp/route.ts`
- Test: `app/mcp/route.test.ts`

**Step 1: Write the failing test**

Mock `mcp-handler`, capture the registered tools, and verify the route registers exactly `mindmap.list`, `mindmap.get`, and `mindmap.search` with strict Zod input/output schemas, read-only annotations, and the `maps:read` authorization wrapper. Verify tool handlers use the caller's authenticated `userId` and return safe structured content.

**Step 2: Run test to verify it fails**

Run: `npm test -- --runInBand app/mcp/route.test.ts`
Expected: FAIL because the route does not exist.

**Step 3: Write minimal implementation**

Create a Node.js route handler with `createMcpHandler` and `withMcpAuth` from `mcp-handler`. Register only the three read-only tools and export `GET` and `POST` for the stateless endpoint. Return bounded, JSON-serializable structured content and sanitized error messages. Do not export application-level create/update/delete tools. Keep the handler stateless and avoid SSE/Redis requirements.

**Step 4: Run test to verify it passes**

Run: `npm test -- --runInBand app/mcp/route.test.ts`
Expected: PASS.

**Step 5: Commit**

```bash
git add app/mcp/route.ts app/mcp/route.test.ts
git commit -m "feat(mcp): expose read-only tools on vercel"
```

### Task 5: Document Vercel, Codex, Claude, and future write boundaries

**Files:**
- Modify: `.env.example`
- Create: `docs/mcp.md`
- Modify: `README.md`

**Step 1: Write the documentation**

Document the endpoint URL, required server-only Vercel variables, Firebase Admin credential setup, private bearer-token setup, and the fact that secrets must never be committed. Include Codex CLI/config examples and Claude Code HTTP configuration. Explain that the current tools are read-only, while future create/update work must use preview/apply semantics, base versions, idempotency keys, allowlisted fields, and explicit approval; delete remains intentionally absent.

**Step 2: Verify the documentation**

Run: `rg -n "MINDCARD_MCP|FIREBASE_ADMIN|mindmap\.list|mindmap\.get|mindmap\.search|codex mcp|claude mcp" .env.example docs/mcp.md README.md`
Expected: All required setup and tool names are present, with no real credentials.

**Step 3: Commit**

```bash
git add .env.example docs/mcp.md README.md
git commit -m "docs(mcp): document vercel client setup"
```

### Task 6: Run complete verification and review the branch

**Files:**
- No source changes expected.

**Step 1: Run the complete test suite**

Run: `npm test -- --runInBand`
Expected: All existing and new suites pass.

**Step 2: Run type checking**

Run: `npx tsc --noEmit --incremental false`
Expected: Exit 0 with no TypeScript errors.

**Step 3: Run the production build**

Run: `npm run build`
Expected: Exit 0. Build must not require Firebase Admin credentials because initialization is lazy until an authenticated MCP request.

**Step 4: Inspect the final diff**

Run: `git diff main...HEAD --stat` and `git diff main...HEAD`
Expected: Only MCP implementation, tests, dependency, and documentation changes are present; no secrets or unrelated edits.

**Step 5: Commit any verification-only corrections**

Use a focused Conventional Commit if a correction is required; otherwise leave the verified commits unchanged.

### Task 7: Push and open the pull request

**Files:**
- No source changes expected.

**Step 1: Push the branch**

Run: `git push -u origin feat/mcp-mindmap`
Expected: The remote branch is created successfully.

**Step 2: Open the PR**

Run: `gh pr create --base main --head feat/mcp-mindmap --title "feat: add Vercel MCP read access for MindCard" --body-file <prepared-pr-body>`
Expected: A GitHub PR URL is returned.

**Step 3: Report the PR**

Include the PR URL, test/typecheck/build results, required Vercel variables, and the explicit limitation that create/update/delete are not exposed yet.
