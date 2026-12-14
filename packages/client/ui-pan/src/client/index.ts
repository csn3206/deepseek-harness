/**
 * PAN panel plugin, browser half: polls each configured Personal Agent
 * Network backend (topology, dual-memory tree, inquiries) into one observable
 * snapshot and registers the `pan` main panel plus its sidebar entry.
 * The backends stay external processes; this plugin holds no transport state
 * beyond the poll loop it owns.
 */
import { createElement, type ReactNode } from 'react'
import type { Context as ClientContext } from '@deepseek-ai/cordis'
import { createSnapshotStore } from '@deepseek-ai/dsh-client-store'
import { IconUsersOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { MainPanelId } from '@deepseek-ai/dsh-client-ui-layout/client'
import type {} from '@deepseek-ai/dsh-client-locale/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type {} from '@deepseek-ai/dsh-client-ui-sidebar/client'
import type { PanConfig } from '../types.ts'
import { PanPanel, type PanAgentRef, type PanAgentView, type PanInjected, type PanSnapshot } from './PanPanel.tsx'
import { en, ja, es, fr, de, ru, pt, NS, zh, type PanKey } from './locales.ts'

declare module '@deepseek-ai/dsh-client-ui-slots/client' {
  interface LocaleNamespaceMap {
    /** PAN panel copy. */
    pan: PanKey
  }
}

/** Required services: the slot registry and dictionaries. */
export const inject = ['slots', 'locale']

/** Main panel id shared by the sidebar entry and the `main` occupant. */
const PANEL_ID = 'pan' as MainPanelId

/** 16px multi-agent glyph rendered in the sidebar panel list. */
function PanIcon(): ReactNode {
  return createElement(IconUsersOutlineRegular, { size: 16 })
}

/**
 * Fetch JSON or return null on any transport/HTTP failure.
 * @param url - absolute backend URL.
 * @returns parsed JSON, or null when the agent is unreachable.
 */
async function fetchJsonOrNull(url: string): Promise<unknown> {
  try {
    const res = await fetch(url)
    if (!res.ok) return null
    return await res.json()
  } catch (error) {
    // Unreachable agents render as offline; the poll retries on the next tick.
    void error
    return null
  }
}

/**
 * Build one agent's snapshot view from its topology and memory-tree payloads.
 * @param ref - configured agent reference.
 * @param topology - parsed `/api/topology` payload, or null when offline.
 * @param memoryTree - parsed `/api/memories/tree` payload, or null when offline.
 * @returns the panel view for this agent.
 */
function toAgentView(ref: PanAgentRef, topology: any, memoryTree: any): PanAgentView {
  const online = topology !== null && typeof topology === 'object'
  const internal = memoryTree?.internal ?? {}
  const external = memoryTree?.external ?? {}
  return {
    ...ref,
    online,
    workspaces: online && Array.isArray(topology.workspaces) ? topology.workspaces : [],
    internalGeneral: Array.isArray(internal.general) ? internal.general.length : 0,
    internalTopics: internal.topics && typeof internal.topics === 'object' ? Object.keys(internal.topics).length : 0,
    internalTeams: internal.teams && typeof internal.teams === 'object' ? Object.keys(internal.teams).length : 0,
    commonExternal: Array.isArray(external.common) ? external.common.length : 0,
    teamExternalKeys: external.teams && typeof external.teams === 'object' ? Object.keys(external.teams) : [],
    inquiries: online && Array.isArray(topology.inquiries) ? topology.inquiries : [],
  }
}

/**
 * Client plugin body: register dictionaries, start the PAN poll loop, and
 * register the `pan` main panel and sidebar entry.
 * @param ctx - client root context.
 * @param config - synced PAN endpoints and poll interval.
 */
export function apply(ctx: ClientContext, config: PanConfig): void {
  ctx.effect(() => ctx.locale.register(NS, { zh, en, ja, es, fr, de, ru, pt }), 'ui-pan: dictionaries')
  const agents: readonly PanAgentRef[] = [
    { id: 'alice', label: 'alice', baseUrl: config.aliceBaseUrl },
    { id: 'bob', label: 'bob', baseUrl: config.bobBaseUrl },
    { id: 'carol', label: 'carol', baseUrl: config.carolBaseUrl },
  ]
  const snapshot = createSnapshotStore<PanSnapshot>({
    agents: agents.map((ref) => toAgentView(ref, null, null)),
    updatedAt: 0,
  })
  let lastJson = ''
  const refresh = async (): Promise<void> => {
    const views = await Promise.all(agents.map(async (ref) => {
      const [topology, memoryTree] = await Promise.all([
        fetchJsonOrNull(ref.baseUrl + '/api/topology'),
        fetchJsonOrNull(ref.baseUrl + '/api/memories/tree'),
      ])
      return toAgentView(ref, topology, memoryTree)
    }))
    const next: PanSnapshot = { agents: views, updatedAt: Date.now() }
    const json = JSON.stringify(views)
    if (json !== lastJson) {
      lastJson = json
      snapshot.set(next)
    }
  }
  const sendChat = async (agentId: string, text: string): Promise<boolean> => {
    const ref = agents.find((agent) => agent.id === agentId)
    if (!ref) return false
    try {
      const res = await fetch(ref.baseUrl + '/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, async: true, clientId: 'dsh-ui-pan' }),
      })
      if (res.ok) void refresh()
      return res.ok
    } catch (error) {
      // A rejected intake renders as a failed send; the poll keeps the panel current.
      void error
      return false
    }
  }
  ctx.effect(() => {
    let stopped = false
    const tick = (): void => { if (!stopped) void refresh() }
    tick()
    const timer = setInterval(tick, config.pollIntervalMs)
    return () => { stopped = true; clearInterval(timer) }
  }, 'ui-pan: polling')
  const t = ctx.locale.bind(NS)
  ctx.slots.inject('main', () => ctx.slots.register({
    name: 'main',
    key: PANEL_ID,
    locale: NS,
    inject: (): PanInjected => ({ hooks: { pan: snapshot }, agents, refresh, sendChat }),
  }, PanPanel))
  ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
    name: 'sidebar.panellist',
    id: PANEL_ID,
    order: 40,
    locale: NS,
    label: () => t('panel.title'),
  }, PanIcon))
}
