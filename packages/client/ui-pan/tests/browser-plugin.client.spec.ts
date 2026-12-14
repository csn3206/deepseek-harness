// @vitest-environment jsdom
/**
 * ui-pan plugin halves: the browser entry polls stubbed PAN backends into its
 * snapshot, registers the `pan` main panel and sidebar entry against the real
 * SlotRegistry (fiber disposal removes both), and the inert node entry.
 */
import { Context } from '@deepseek-ai/cordis'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SlotRegistry } from '@deepseek-ai/dsh-client-ui-renderer/client'
import { resolveSlotLabel } from '@deepseek-ai/dsh-client-ui-slots/client'
import { createElement, type ReactNode } from 'react'
import { render } from '@testing-library/react'
import { createSnapshotStore } from '@deepseek-ai/dsh-client-store'
import { stubConfigForm } from '@deepseek-ai/dsh-client-test-runtime'
import { apply as applyLocale, inject as localeInject } from '@deepseek-ai/dsh-client-locale/client'
import { apply, inject } from '../src/client/index.ts'
import type { PanInjected } from '../src/client/PanPanel.tsx'
import { apply as applyNode } from '../src/index.ts'
import type { PanConfig } from '../src/types.ts'

const config: PanConfig = {
  aliceBaseUrl: 'http://pan-alice.test',
  bobBaseUrl: 'http://pan-bob.test',
  carolBaseUrl: 'http://pan-carol.test',
  pollIntervalMs: 60_000,
}

const topologyAlice = {
  workspaces: [{ key: 'personal', title: '个人 WorkSpace', topics: [{ topicId: 't1', title: '旅行', sessions: [{ sessionId: 's1', title: '周末出游规划' }] }] }],
  inquiries: [{ inquiryId: 'inq-1', questionType: 'CHECK_SCHEDULE', status: 'answered', fromAgentId: 'bob', targetAgentId: 'alice' }],
}
const memoryAlice = {
  internal: { general: [{}], topics: { t1: [{}] }, teams: {} },
  external: { common: [{}, {}], teams: { 'grp-1': { all: [{}], topics: {} } } },
}

const calls: Array<{ url: string; body: unknown }> = []
let chatOk = true
let malformed = false
let throwForBob = false
let chatThrows = false

/** Stubbed PAN backend fetch: alice answers, bob/carol are offline, chat is switchable. */
function stubFetch(): void {
  vi.stubGlobal('fetch', async (input: unknown, init?: { method?: string; body?: string }) => {
    const url = String(input)
    calls.push({ url, body: init?.body ?? null })
    const json = async (data: unknown) => data
    if (throwForBob && url.includes('pan-bob.test')) throw new Error('unreachable')
    if (url.includes('/api/chat')) { if (chatThrows) throw new Error('chat unreachable'); return { ok: chatOk, status: chatOk ? 202 : 500, json: async () => json({ jobId: 'job-1' }) } }
    if (!url.includes('pan-alice.test')) return { ok: false, status: 503, json: async () => json({}) }
    if (url.includes('/api/topology')) return { ok: true, status: 200, json: async () => json(malformed ? {} : topologyAlice) }
    if (url.includes('/api/memories/tree')) return { ok: true, status: 200, json: async () => json(malformed ? {} : memoryAlice) }
    return { ok: false, status: 404, json: async () => json({}) }
  })
}

/** Boot the browser half over a real slot tree declaring the main and panellist slots. */
async function bench(overrides: Partial<PanConfig> = {}) {
  const ctx = new Context()
  await ctx.plugin(SlotRegistry).await()
  ctx.slots.register({
    name: 'root',
    children: {
      'main': { kind: 'keyed', scope: 'root' },
      'sidebar.panellist': { kind: 'list', scope: 'root' },
    },
  } as never, () => null)
  ctx.provide('connection', { api: { settings: {} }, isLoopback: false } as never)
  ctx.provide('remote', { $on: () => () => {} } as never)
  ctx.provide('configForms', { developerTools: { enabled: createSnapshotStore(true) }, get: () => stubConfigForm().scope } as never)
  await ctx.plugin({ inject: localeInject, apply: applyLocale }).await()
  ctx.locale.setLocale('zh')
  const merged: PanConfig = { ...config, ...overrides }
  const fiber = ctx.plugin({ inject: [...inject], apply: (clientCtx: never) => apply(clientCtx, merged) as never })
  await fiber.await()
  return { ctx, fiber }
}

afterEach(() => {
  vi.unstubAllGlobals()
  calls.length = 0
  chatOk = true
  malformed = false
  throwForBob = false
  chatThrows = false
})

describe('ui-pan browser half', () => {
  it('declares the services it binds', () => {
    expect(inject).toEqual(['slots', 'locale'])
  })

  it('polls agents into the snapshot, sends async chat, and removes registrations on disposal', async () => {
    stubFetch()
    const { ctx, fiber } = await bench()
    const mainEntry = ctx.slots.entries('main').find((entry) => entry.options.key === 'pan')
    expect(mainEntry).toBeDefined()
    const panelEntry = ctx.slots.entries('sidebar.panellist').find((entry) => entry.options.id === 'pan')
    expect(panelEntry).toBeDefined()
    expect(resolveSlotLabel(panelEntry?.options.label)).toBe('PAN 智能体网络')
    const iconView = render(createElement(panelEntry!.component as () => ReactNode))
    expect(iconView.container.querySelector('svg')).not.toBeNull()
    iconView.unmount()
    const face = (mainEntry?.inject as (() => PanInjected) | undefined)?.()
    expect(face?.agents.map((agent) => agent.id)).toEqual(['alice', 'bob', 'carol'])
    await vi.waitFor(() => {
      const snap = face!.hooks.pan.getSnapshot()
      expect(snap.agents[0]?.online).toBe(true)
      expect(snap.agents[0]?.commonExternal).toBe(2)
      expect(snap.agents[1]?.online).toBe(false)
    })
    const before = calls.length
    await face!.refresh()
    expect(calls.length).toBeGreaterThan(before)
    expect(await face!.sendChat('alice', '你好')).toBe(true)
    const chatCall = calls.find((call) => call.url.includes('/api/chat'))
    expect(String(chatCall?.body ?? '')).toContain('"async":true')
    expect(await face!.sendChat('nobody', '你好')).toBe(false)
    chatOk = false
    expect(await face!.sendChat('alice', '你好')).toBe(false)
    await fiber.dispose()
    expect(ctx.slots.entries('main').find((entry) => entry.options.key === 'pan')).toBeUndefined()
    expect(ctx.slots.entries('sidebar.panellist').find((entry) => entry.options.id === 'pan')).toBeUndefined()
  })

  it('tolerates malformed payloads and throwing fetches, polls on interval, and keeps snapshot identity when unchanged', async () => {
    malformed = true
    throwForBob = true
    stubFetch()
    const { ctx, fiber } = await bench({ pollIntervalMs: 25 })
    const mainEntry = ctx.slots.entries('main').find((entry) => entry.options.key === 'pan')
    const face = (mainEntry?.inject as (() => PanInjected) | undefined)?.()
    await vi.waitFor(() => {
      const snap = face!.hooks.pan.getSnapshot()
      expect(snap.agents[0]?.online).toBe(true)
      expect(snap.agents[0]?.workspaces).toEqual([])
      expect(snap.agents[0]?.commonExternal).toBe(0)
      expect(snap.agents[1]?.online).toBe(false)
    })
    const alicePolls = () => calls.filter((call) => call.url.includes('pan-alice.test') && call.url.includes('/api/topology')).length
    const beforePolls = alicePolls()
    await vi.waitFor(() => { expect(alicePolls()).toBeGreaterThan(beforePolls) })
    const snapBefore = face!.hooks.pan.getSnapshot()
    await face!.refresh()
    expect(face!.hooks.pan.getSnapshot()).toBe(snapBefore)
    chatThrows = true
    expect(await face!.sendChat('alice', '你好')).toBe(false)
    await fiber.dispose()
  })
  it('keeps the node entry inert', () => {
    expect(applyNode({} as never, config)).toBeUndefined()
  })
})
