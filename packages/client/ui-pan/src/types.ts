/** PAN panel configuration carried from the Host entry to the browser. */
export interface PanConfig {
  /** Alice agent-server base URL. */
  aliceBaseUrl: string
  /** Bob agent-server base URL. */
  bobBaseUrl: string
  /** Carol agent-server base URL. */
  carolBaseUrl: string
  /** Topology polling interval in milliseconds. */
  pollIntervalMs: number
}
