---
description: "The PAN panel: routing topology (WorkSpace > Topic > Session), dual-memory tree counts, and half-duplex inquiry state across external Personal Agent Network backends, with async chat intake."
kind: "package-reference"
---

# @deepseek-ai/dsh-client-ui-pan

English | [中文](README.zh.md)

## Summary

`dsh-client-ui-pan` renders one main panel over external Personal Agent Network (PAN) agent servers: the four-level routing topology, dual-memory tree counts (internal vs. common/team external), and recent half-duplex router inquiries, plus an async chat composer per agent. The plugin polls each configured agent's `/api/topology` and `/api/memories/tree` from the apply closure and publishes one snapshot through its `pan` hook; the component owns only agent selection and draft state. Backends stay external processes (see the PAN repository's `dev:cluster`); this package holds no PAN state of its own.

## Use this package

Load the plugin through the web-app manifest. It registers the `pan` main panel (sidebar order 40) and polls the agents named by its synced Config (`aliceBaseUrl`, `bobBaseUrl`, `carolBaseUrl`, `pollIntervalMs`). Sending uses each agent's async chat intake (`POST /api/chat` with `async: true`), so the full-duplex Router replies through the agent's own event stream; this panel only shows acceptance and refreshed topology.

## Understand the implementation

The Host entry (`src/index.ts`) only declares the volatile Config. The browser half (`src/client/index.ts`) owns the poll loop and the snapshot store; `PanPanel.tsx` is a pure presentation component over the injected `pan` hook, agent refs, and callbacks. Poll results replace the snapshot only when the serialized views change, keeping snapshot identity stable between polls.

## Model Experience

None, as this package renders host-observed PAN state for a human and touches no prompt, message, schema, stream, or tool result.

#### KV Cache effect

None; the package never assembles or sends provider requests.

## Known Limitations and Deferred Work

<a id="known-limitations-and-deferred-work"></a>

These limits define current package constraints, not a task backlog.

- **External backends required** — topology and memory data come from separately running PAN agent servers; an unreachable agent renders as offline with no retry queue.
- **Read-mostly panel** — chat intake is supported, but memory approval, topic management, and grant revocation stay in the PAN workbench.

<a id="dev-note"></a>
### Dev Note

<details>
<summary>Working context for maintainers — click to expand</summary>

None.

</details>
