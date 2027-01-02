const storageKey = 'mindmap.coedit.lastBridgePort.v1'

function validPort(port: number): boolean {
  return Number.isInteger(port) && port >= 1 && port <= 65535
}

export function lastBridgePort(): number | undefined {
  try {
    const port = Number(localStorage.getItem(storageKey))
    return validPort(port) ? port : undefined
  } catch {
    return undefined
  }
}

export function saveBridgePort(port: number): void {
  if (!validPort(port)) return
  try {
    localStorage.setItem(storageKey, String(port))
  } catch {
    // Storage failures must not affect a working bridge connection.
  }
}
