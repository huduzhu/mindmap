const storageKey = 'mindmap.coedit.browser-trust.v1'

export interface BrowserTrust {
  port: number
  secret: string
}

export function isHex256(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{64}$/.test(value)
}

export function canTrustBrowser(): boolean {
  return (
    Boolean(globalThis.crypto?.subtle) &&
    ['http:', 'https:'].includes(location.protocol) &&
    ['localhost', '127.0.0.1'].includes(location.hostname)
  )
}

function readBrowserTrust(): BrowserTrust | null {
  const value = JSON.parse(
    localStorage.getItem(storageKey) ?? 'null',
  ) as Partial<BrowserTrust> | null
  if (
    value &&
    typeof value.port === 'number' &&
    Number.isInteger(value.port) &&
    value.port >= 1 &&
    value.port <= 65535 &&
    isHex256(value.secret)
  ) {
    return { port: value.port, secret: value.secret }
  }
  return null
}

export function browserTrust(): BrowserTrust | null {
  if (!canTrustBrowser()) return null
  try {
    return readBrowserTrust()
  } catch {
    // Code pairing still works if browser storage is damaged or blocked.
    return null
  }
}

export function storeBrowserTrust(trust: BrowserTrust): boolean {
  if (!canTrustBrowser()) return false
  try {
    localStorage.setItem(storageKey, JSON.stringify(trust))
    return true
  } catch {
    return false
  }
}

export function removeBrowserTrust(trust: BrowserTrust): boolean {
  try {
    // Avoid deleting a credential another tab saved while revocation was in flight.
    const saved = readBrowserTrust()
    if (saved?.port === trust.port && saved.secret === trust.secret)
      localStorage.removeItem(storageKey)
    return true
  } catch {
    return false
  }
}

export function hex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

export function startBrowserTrustChallenge(ws: WebSocket): string {
  const nonce = hex(crypto.getRandomValues(new Uint8Array(32)))
  ws.send(JSON.stringify({ type: 'browser_trust_challenge', nonce }))
  return nonce
}

export async function verifyBrowserTrustRelay(
  trust: BrowserTrust,
  nonce: string,
  msg: { type?: unknown; serverNonce?: unknown; proof?: unknown; nextRev?: unknown },
) {
  const { serverNonce, proof, nextRev } = msg
  if (
    msg.type !== 'browser_trust_proof' ||
    !isHex256(serverNonce) ||
    !isHex256(proof) ||
    typeof nextRev !== 'number' ||
    !Number.isSafeInteger(nextRev) ||
    nextRev < 1
  ) {
    throw new Error('Invalid browser trust relay proof.')
  }
  const context = [location.origin, trust.port, nonce, serverNonce]
  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(trust.secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  )
  const payload = (domain: string, fields: unknown[]) =>
    encoder.encode(JSON.stringify([domain, ...context, ...fields]))
  const verify = (sig: string, domain: string, ...fields: unknown[]) =>
    crypto.subtle.verify(
      'HMAC',
      key,
      Uint8Array.from(sig.match(/../g) ?? [], (pair) => parseInt(pair, 16)),
      payload(domain, fields),
    )
  if (!(await verify(proof, 'mindmap-browser-trust-relay-v1', nextRev))) {
    throw new Error('Could not authenticate the trusted relay.')
  }
  return {
    nextRev,
    verify,
    sign: async (domain: string, ...fields: unknown[]) =>
      hex(new Uint8Array(await crypto.subtle.sign('HMAC', key, payload(domain, fields)))),
  }
}

/** Revoke without pairing a project or displacing an unrelated live session. */
export function revokeBrowserTrust(trust: BrowserTrust): Promise<void> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(`ws://127.0.0.1:${trust.port}/ws`)
    let nonce: string | undefined
    let proof: Awaited<ReturnType<typeof verifyBrowserTrustRelay>> | undefined
    let phase: 'challenge' | 'verifying' | 'receipt' | 'confirming' | 'done' = 'challenge'
    const timer = window.setTimeout(() => finish(false), 5000)
    function finish(ok: boolean) {
      if (phase === 'done') return
      phase = 'done'
      window.clearTimeout(timer)
      ws.close()
      if (ok) resolve()
      else reject(new Error('Could not confirm revocation with the bridge.'))
    }
    ws.addEventListener('open', () => {
      if (phase === 'challenge') nonce = startBrowserTrustChallenge(ws)
    })
    ws.addEventListener('close', () => {
      if (phase !== 'confirming') finish(false)
    })
    ws.addEventListener('error', () => finish(false))
    ws.addEventListener('message', (event) => {
      void (async () => {
        const value: unknown = JSON.parse(String(event.data))
        if (!value || typeof value !== 'object' || Array.isArray(value)) return
        const msg = value as Record<string, unknown>
        if (phase === 'challenge' && nonce) {
          phase = 'verifying'
          proof = await verifyBrowserTrustRelay(trust, nonce, msg)
          const signed = await proof.sign('mindmap-browser-trust-revoke-v1')
          if (phase !== 'verifying' || ws.readyState !== WebSocket.OPEN) return
          phase = 'receipt'
          ws.send(JSON.stringify({ type: 'browser_trust_revoke', proof: signed }))
        } else if (
          phase === 'receipt' &&
          proof &&
          msg?.type === 'browser_trust_revoked' &&
          isHex256(msg.proof)
        ) {
          phase = 'confirming'
          finish(await proof.verify(msg.proof, 'mindmap-browser-trust-revoked-v1'))
        }
      })().catch(() => finish(false))
    })
  })
}
