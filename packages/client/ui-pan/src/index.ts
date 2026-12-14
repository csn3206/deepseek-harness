/** Host loader entry for the PAN panel plugin; volatile fields sync to the browser. */
import type { Context } from '@deepseek-ai/cordis'
import z from '@deepseek-ai/schemastery'
import type { PanConfig } from './types.ts'

/** Live PAN agent endpoints and polling interval; the browser receives them through its synced Config. */
export type Config = PanConfig

/** Validated PAN endpoints; the Loader validates this entry and the browser face receives its volatile fields. */
export const Config = z.object({
  aliceBaseUrl: z.string().default('http://127.0.0.1:4011').volatile(),
  bobBaseUrl: z.string().default('http://127.0.0.1:15001').volatile(),
  carolBaseUrl: z.string().default('http://127.0.0.1:15002').volatile(),
  pollIntervalMs: z.natural().min(500).max(60_000).default(2500).volatile(),
})

/** Register the browser plugin without Host behavior.
 * @param _ctx - Host context; unused.
 * @param _config - validated Config; unused on the Host.
 */
export function apply(_ctx: Context, _config: Config): void {}
