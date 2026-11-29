# Mind Map Studio Local MCP Bridge

Local loopback WebSocket relay (`127.0.0.1`) + stdio **Model Context Protocol (MCP)** server for co-editing an open Mind Map Studio tab from **Hermes Agent** (or any MCP-capable agent) with **$0 extra cost and no LLM API keys**.

## Running locally

```bash
npm run bridge -- --print-token
# or with an explicit configured token:
node bridge/index.mjs --port 4318 --token <your-pairing-token>
```

Diagnostics print to `stderr`; `stdout` carries pure newline-delimited MCP JSON-RPC 2.0 traffic. Configured pairing tokens (`--token` or `MINDMAP_BRIDGE_TOKEN`) are always redacted from startup logs; generated ephemeral tokens are only printed in interactive terminals or when `--print-token` is passed.

### CLI flags & environment variables

| Flag | Env var | Default | Purpose |
|---|---|---|---|
| `--port <n>` | `MINDMAP_BRIDGE_PORT` | `4318` | Loopback port on `127.0.0.1` |
| `--token <secret>` | `MINDMAP_BRIDGE_TOKEN` | random 24-byte base64url | Per-session pairing token (redacted from logs) |
| `--print-token` | — | `false` | Print an auto-generated ephemeral pairing token to `stderr` even when non-TTY |
| `--origin <url>` | `MINDMAP_BRIDGE_ORIGIN` | built-in allow-list | Additional allowed browser origin(s) |

## Hermes Agent configuration

Add the bridge under `mcp_servers` in `~/.hermes/config.yaml`:

```yaml
mcp_servers:
  mindmap:
    command: "node"
    args:
      - "/path/to/mindmap/bridge/index.mjs"
      - "--port"
      - "4318"
    env:
      MINDMAP_BRIDGE_TOKEN: "choose-a-local-pairing-token"
```

### Windows: generate a pairing code in PowerShell

Run this block in Windows PowerShell 5.1 or later. It does not require Node on your **PowerShell** PATH. The MCP client still needs Node 24+ to launch the bridge; if it cannot resolve `node`, use the absolute path to `node.exe` as the MCP `command`.

```powershell
$bytes = New-Object byte[] 24
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
$pairingCode = [Convert]::ToBase64String($bytes).Replace('+', '-').Replace('/', '_')
Set-Clipboard -Value $pairingCode
```

Use that value for `MINDMAP_BRIDGE_TOKEN` in the MCP configuration and in the Mind Map Studio pairing dialog. Keep it out of chats and logs. Set the bridge entry point to an absolute path in a checkout you intend to keep.

### Verify the bridge before pairing

Load the new MCP configuration in Hermes before probing or pairing:

1. If `/reload-mcp` is available and reconnects the MCP server cleanly, run it and open a fresh session.
2. In Hermes Desktop — especially after changing `--port`, `MINDMAP_BRIDGE_TOKEN`, or when a previous listener still responds — fully quit Hermes Desktop (closing any tray or background Hermes process so the old stdio bridge exits and releases its port), relaunch Desktop, and start a fresh session. A saved configuration or a successful CLI tool-discovery test does not prove the running Desktop session is using the new connection.

Check the configured port before attempting to pair (replace `4318` below if you changed it):

```powershell
$port = 4318
Invoke-RestMethod -Uri "http://127.0.0.1:$port/health" -TimeoutSec 3
```

- `ok: True` and `connected: False` means the bridge is reachable and waiting for a tab. In the open project, choose **Project → Connect AI agent…**, enter that same port and pairing code, and start in **Read-only**.
- Connection refused means no bridge is listening on that port. Recheck the configured port, executable and entry-point path, and confirm that Hermes restarted its MCP subprocess (if an older process still owns the port, the new bridge logs `Port <n> on 127.0.0.1 is already in use` to `stderr` and exits). If the old port still responds, don't switch the browser to it just to get past the error: that listener may belong to an older MCP session with a different pairing code.
- After pairing, use `mindmap_status` in the same Hermes session to confirm the intended project and access mode. An HTTP health response alone does not establish that this is the bridge your session is using.

Existing configurations that explicitly use `4317` or another port continue to work. The browser remembers the last port that successfully paired with a code across projects; you can still change the port in the dialog.

## Security model

### Remember a project in the local browser

On the loopback app (`127.0.0.1` or `localhost`), opt in to **Remember this project in this browser** when pairing. After a tab reload or Edge restart, open that same project at the same address and choose **Project → Connect AI agent… → Reconnect read-only**. You don't need to reenter the code. Switch to **Approve writes** only if you want to review proposals; the agent must reread the map before proposing edits again.

The browser remembers one project pairing for that app address. It saves a separate random reconnect credential, not the original code; the credential is available to scripts on that local origin, so use this option only with a trusted local app and browser profile. **Disconnect and forget** clears the browser copy and requests revocation over an open connection. **Remove pairing from this browser only** clears the browser copy while offline; it does not revoke the relay copy. To invalidate that copy without a working connection, restart the bridge. Restarting the bridge process invalidates remembered credentials; pair again with the code. Hosted app origins do not offer this option.

If a code-paired or remembered-project connection drops unexpectedly and the same project tab remains open, the app shows **Reconnecting…** and makes a limited number of attempts to reach the same bridge. The bridge issues a separate random reconnect credential after pairing; the app keeps it in tab memory and never resends the original pairing code on retry. Unapproved proposals are discarded; saved edits remain. **Disconnect** or leaving the project stops retrying. After a page reload, browser restart, or exhausted retries, reconnect using the saved pairing if you opted in; otherwise pair again with the code. A bridge process restart always requires the code.

### Trust this browser for other projects

On the local app, check **Trust this browser until the bridge restarts** when connecting with the pairing token. This is separate from **Remember this project in this browser**. Later, open or import a project and choose **Project → Connect AI agent… → Connect this project read-only**. Opening, importing or reloading never starts a trusted session by itself. If another project tab is connected to the bridge, disconnect it first; the bridge will not switch tabs for you. To allow proposals, choose **Approve writes** in the connected dialog; each proposal still needs approval before it changes the map.

Trust saves a separate random credential in this browser profile, never the pairing token. It works only at the exact local app origin (including hostname and port) and with the issuing bridge and port. Trust only an app origin and browser profile you control: scripts on that origin can access the stored credential. The bridge keeps one trust credential per origin in memory, and the app saves trust for one bridge per origin. Restarting the bridge invalidates trust even if its port and pairing token stay the same. A disconnected trusted session will not reconnect automatically; use the read-only button again.

**Revoke browser trust** asks the bridge to invalidate the credential and end any session using it, without disconnecting a separate code or remembered-project session. A successful revocation removes the browser copy, too. If the bridge cannot confirm revocation, **Remove from this browser only** clears the browser copy without promising revocation; restart the bridge to invalidate any remaining relay copy. Ordinary **Disconnect** ends the current session without revoking browser trust.

- **Loopback only:** Binds exclusively to `127.0.0.1`.
- **Origin allow-list:** Only accepts requests and WebSocket upgrades from `https://huduzhu.github.io`, `http://localhost:5173`, `http://127.0.0.1:5173`, `http://localhost:4173`, `http://127.0.0.1:4173`, and explicit `--origin` overrides.
- **Constant-time token check:** Every browser WebSocket session must present the matching pairing token in its initial `hello` frame.
- **Single-session isolation:** At most one browser project tab can pair at a time (`4009` if already paired). Disconnecting clears pending requests and revokes access immediately.

## Exposed MCP tools

| Tool | Read / Write | Purpose |
|---|---|---|
| `mindmap_status` | Read | Check pairing state, bound project, mode, and current `rev` |
| `get_map` | Read | Read map outline/tree with stable node IDs and `baseRev` |
| `get_node` | Read | Read full details and notes for a single node by `id` |
| `search_nodes` | Read | Search titles, notes, and tags across the paired map |
| `propose_edits` | Write | Submit an atomic `add_node` / `rename_node` / `move_node` / `update_notes` batch against `baseRev` |
