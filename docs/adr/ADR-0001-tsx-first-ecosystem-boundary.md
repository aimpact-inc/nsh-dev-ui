---
schemaVersion: archcontext.adr/v1
title: "Keep nsh-dev-ui TSX-first as the L4 developer component library"
decidedAt: 2026-12-14
appliesTo:
  - dev-ui
  - dev-ui/catalog
---

# ADR-0001: Keep `nsh-dev-ui` TSX-First as the L4 Developer Component Library

Tracking issues: [aimpact-inc/nsh-dev-ui#10](https://github.com/aimpact-inc/nsh-dev-ui/issues/10) (`#11`, `#12`) · Ecosystem foundations: [aimpact-inc/nsh-design#11](https://github.com/aimpact-inc/nsh-design/issues/11), [aimpact-inc/gen-ui#61](https://github.com/aimpact-inc/gen-ui/issues/61).

## Context

Within the NSH component ecosystem, `nsh-core`/`nsh-base` (L1), `nsh-design` (L2 visual foundation), `fin-ui` (L2 finance calculations/charts), and `gen-ui` (A2UI protocol + native renderer) adopt Rust-first architectures because they serve Zero-QuickJS Rust apps (`excelrs`), enforce cross-runtime protocol invariants, or run compute/render-heavy numeric layouts.

`nsh-dev-ui` covers 111 high-composition developer and business component directories (~8,100 lines of TSX: workflows, diff inspection, kanban, calendars, team controls, conversation modules, and templates) plus `dev-ui/catalog` (`CodeSample`). It has no cross-runtime server Host authority and no pure-Rust consumer requiring those 111 business components.

## Decisions

### D1. Stay TSX-First at Layer 4

- `nsh-dev-ui` remains a **TSX-first** component and template library. It does **not** rewrite its 111 business/developer components into Rust.
- Generic visual primitives, typography, Lucide vectors, motion, and theme presets belong exclusively to `nsh-design` (`aimpact-inc/nsh-design#11`). Building on PR `#2`, `nsh-dev-ui` consumes the Rust-first `nsh-design` TSX API and deletes any remaining duplicate basic controls.

### D2. Integrate with `gen-ui-nsh` via Hybrid TSX Leaf Catalog

- `dev-ui/catalog` (`CodeSample`, `src/catalog.tsx`) integrates with Rust `gen-ui-nsh` through the hybrid TSX leaf catalog (`Renderer<T>`) boundary (`aimpact-inc/gen-ui#64`) and serves as an early third-party verification case for that API.
- `gen-ui-nsh` never depends on `nsh-dev-ui`.

### D3. Evidence-Gated Canvas Optimization for `src/board.tsx`

- `Workflow`, `Diagram`, and `Whiteboard` (`src/board.tsx`) remain TSX unless measured frame-budget telemetry (`nsh trace` / target device frames) demonstrates a bottleneck that cannot be resolved by TSX-side optimizations (cached patterns/`Path2D`, viewport culling), or a verified pure-Rust NSH consumer requires an embedded canvas widget.
- If extraction is ever triggered by measurements, only the isolated canvas/routing widget extracts to Rust while preserving the TSX API.

### D4. Share Composer interaction rules only where a Rust consumer exists

The Boki Rust application implements the same controlled send/stop/attachment
interaction as the TSX Composer but has its own policy for attachment-only
input and sending while running (see [#28](https://github.com/aimpact-inc/nsh-dev-ui/issues/28)).
Use a dependency-free Rust interaction core with an NSH native bridge for the
existing TSX Composer. Do not move transport, draft/voice storage or execution
into the library, or port unrelated TSX components. TSX-only work remains
eligible for static updates against an unchanged native shell; the native
bridge/core needs a rebuilt shell when changed.

## Restrictions Placed on Downstream Consumers

| Restriction | Invariant Protected | How a Downstream Does the Same Job Within It |
|---|---|---|
| Pure-Rust Zero-QuickJS applications cannot import `nsh-dev-ui` TSX components | Keeps `nsh-dev-ui` iteration fast and avoids maintaining 111 duplicate Rust business components | Consume L1/L2/L3 Rust crates (`nsh-base`, `nsh-design`, `gen-ui-nsh`, `fin-ui`) directly, use the shared Composer interaction API when appropriate, or trigger a scoped Rust widget extraction if a single canvas primitive has verified pure-Rust demand |
| `dev-ui/catalog` registers leaf components only over `gen-ui-nsh` | Respects NSH `Renderer<T>` post-commit interop bounds without cross-FFI recursive container trees | Use `gen-ui` standard catalog containers for layout and `dev-ui/catalog` for specialized leaf code/developer views |

## Retired Options

- **Whole-repository Rust rewrite of `nsh-dev-ui`**: retired because rewriting 111 high-composition TSX components adds high compilation and maintenance overhead without a cross-runtime protocol invariant or pure-Rust consumer justifying it.
