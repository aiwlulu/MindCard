# MindCard MCP

MindCard exposes a Vercel-hosted, Streamable HTTP MCP endpoint for the
authenticated user's mind maps:

```text
https://<your-vercel-domain>/mcp
```

The first release is intentionally read-only. It can read MindCard mind-map
documents, not project source files, and it does not expose create, update, or
delete tools.

## Tools

| Tool | Input | Result |
| --- | --- | --- |
| `mindmap.list` | Optional `limit` from 1 to 50 | Map IDs, titles, timestamps, sharing state, and node counts |
| `mindmap.get` | `mapId` | Normalized tree data and Markdown for one owned map |
| `mindmap.search` | `query`, optional `limit` from 1 to 50 | Case-insensitive topic matches with ancestor paths |

Every tool is marked read-only and requires the `maps:read` scope. Ownership is
checked again in the server-side service, so a caller cannot read another
user's map by guessing its document ID. Raw Firestore fields such as `userId`
and unrelated document metadata are not returned.

## Vercel setup

1. In Firebase Console, open **Project settings → Service accounts** and
   generate a private key for the Firebase project used by MindCard.
2. In the Vercel project, add these server-only variables for the deployment
   environments that should expose MCP:

   ```dotenv
   FIREBASE_ADMIN_PROJECT_ID=your-project-id
   FIREBASE_ADMIN_CLIENT_EMAIL=firebase-adminsdk-...@your-project-id.iam.gserviceaccount.com
   FIREBASE_ADMIN_PRIVATE_KEY=-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n
   MINDCARD_MCP_TOKEN=<long-random-token>
   MINDCARD_MCP_USER_ID=<your-Firebase-auth-uid>
   ```

   `FIREBASE_ADMIN_PRIVATE_KEY` may contain literal `\n` sequences; the server
   converts them to newlines. Do not use `NEXT_PUBLIC_` for any Admin or MCP
   variable. Do not put real values in `.env.example`, source control, or a
   client-side bundle.
3. Redeploy after changing Vercel environment variables. The MCP route runs on
   the Node.js runtime and is stateless; it does not require Redis or a
   long-lived SSE process.

Generate a private token locally, for example:

```bash
openssl rand -hex 32
```

The static token mode is intended for a private, single-user deployment. Anyone
who obtains the token can act as the configured `MINDCARD_MCP_USER_ID`, so keep
it in a password manager or secret store and rotate it if exposed. The server
also accepts Firebase Auth ID tokens when Firebase Admin credentials are set;
those tokens expire and are less convenient for a persistent MCP client.

## Codex (preferred)

Set the token in the shell that starts Codex:

```bash
export MINDCARD_MCP_TOKEN='your-private-token'
```

Register the remote server:

```bash
codex mcp add mindcard --url https://<your-vercel-domain>/mcp
```

Then ensure the corresponding entry in `~/.codex/config.toml` references the
environment variable rather than storing the secret directly:

```toml
[mcp_servers.mindcard]
url = "https://<your-vercel-domain>/mcp"
bearer_token_env_var = "MINDCARD_MCP_TOKEN"
default_tools_approval_mode = "prompt"
```

Check the connection with `codex mcp list`. In a Codex session, the MCP tools
should appear in the `/mcp` view. Keep the approval mode at `prompt` while this
integration is being evaluated.

The Codex MCP configuration format and CLI commands are documented in the
[official Codex MCP documentation](https://developers.openai.com/codex/mcp).

## Claude Code

Claude Code can connect to the same HTTP endpoint. With the token available in
the current shell:

```bash
export MINDCARD_MCP_TOKEN='your-private-token'
claude mcp add --transport http mindcard \
  https://<your-vercel-domain>/mcp \
  --header "Authorization: Bearer ${MINDCARD_MCP_TOKEN}"
```

Confirm it with:

```bash
claude mcp list
```

Claude Code may persist the header in its MCP configuration. Treat that file as
secret material and remove/re-add the server when rotating the token. See the
[official Claude Code MCP documentation](https://docs.anthropic.com/en/docs/claude-code/mcp)
for current CLI options.

## Future write boundary

Future AI writes will be limited to MindCard mind-map data through the same
service boundary. The intended sequence is a preview/diff operation followed
by an explicitly approved apply operation. Before enabling it, the server must
also require a map version, idempotency key, allowlisted fields, payload limits,
an audit record, and a `maps:write` scope. Delete remains intentionally out of
scope for now.

The MCP endpoint uses a private bearer token today, not a full OAuth 2.1
authorization server. Before exposing it to multiple users or adding writes,
replace the single-user mode with per-user OAuth/token issuance and validate
the token audience and scopes.
