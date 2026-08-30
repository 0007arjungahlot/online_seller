# Orchestrator Core Architecture Specification

## 1. Executive Summary & Core Mission

The **Orchestrator** is the central operating system and host runtime for the entire
multi-tenant web platform. It is the single, authoritative entry point (App Shell)
through which all users interact. It coordinates authentication, multi-tenant state,
dynamic routing, UI extension slots, and cross-plugin event messaging while maintaining
strict security isolation.

Plugins (Theme, Razorpay, WhatsApp, Orders, Catalog) are fully modular. They plug into
the Orchestrator via a typed Manifest contract. The Orchestrator decides what each user
is allowed to see and use, based entirely on what the 00_auth backend has granted to
their tenant and role.

```mermaid
graph TD
    subgraph CLIENT["Client Runtime (Browser)"]
        SHELL["Orchestrator Host Shell (Single Entry Point)"]

        subgraph CORE["Orchestrator Core (setup/orchestrator)"]
            S1["1. Tenant & Session Engine"]
            S2["2. Plugin Registry & Dependency Manager"]
            S3["3. Dynamic Navigation & Router"]
            S4["4. UI Slot & Extension Socket Engine"]
            S5["5. Event Channels (UI Bus + Backend Triggers)"]
            S6["6. Crash Containment Shield"]
        end

        subgraph PLUGINS["Pluggable Modules (Lazy-Loaded)"]
            THEME["Theme & Layout Plugin (Foundation)"]
            RZP["Razorpay Integration Plugin"]
            WA["WhatsApp Integration Plugin"]
            APPS["App Modules (Orders, Catalog, Analytics)"]
        end
    end

    subgraph BACKEND["Backend (Supabase / PostgreSQL)"]
        DB_AUTH["00_auth Schema (RLS, Roles, Permissions)"]
        RT["Realtime Channel (Permission Invalidation)"]
        EF["Edge Functions (Backend Workflow Triggers)"]
        DB_PLUGINS["Plugin Schemas (00_razorpay, 00_whatsapp)"]
    end

    SHELL --> CORE
    S1 --> DB_AUTH
    S1 --> RT
    S2 --> PLUGINS
    S5 --> EF
    PLUGINS --> DB_PLUGINS
```

---

## 2. The 7 Subsystems of the Orchestrator

The document identifies 7 subsystems (the original 6 plus the explicit Tenant Switcher
State Machine, which is critical in a multi-tenant system and cannot be folded into the
Session Engine without its own specification).

```mermaid
flowchart TD
    S1["1. Session Engine<br/>(Identity, Tenant Resolution, Permission Fetch)"]
    S2["2. Tenant Switcher State Machine<br/>(Mid-session Tenant Change, State Flush)"]
    S3["3. Plugin Registry & Dependency Resolver<br/>(Manifest Validation, Topo Sort, Lazy Load)"]
    S4["4. Dynamic Navigation & Router<br/>(Permission-Gated Route Mounting)"]
    S5["5. UI Slot Engine<br/>(Extension Sockets & Prioritized Widget Injection)"]
    S6["6. Dual Event Channel System<br/>(Client-Side UI Bus + Backend Trigger Bridge)"]
    S7["7. Crash Containment Shield<br/>(Error Boundaries & Fault Isolation)"]

    S1 --> S2
    S1 --> S3
    S3 --> S4
    S3 --> S5
    S4 --> S6
    S5 --> S6
    S3 --> S7
```

---

### Subsystem 1: Tenant & Session State Engine

**Purpose**: Manages user identity, tenant resolution, permission fetching, and
real-time permission invalidation.

**Steps**:
1. Bootstraps session from the Supabase auth client.
2. Resolves active `tenant_id` in order of priority:
   - URL subdomain (e.g., `acme.yourapp.com`)
   - Route path param (e.g., `/t/acme/dashboard`)
   - Last used tenant from local storage
   - First tenant from the user's memberships (fallback)
3. Fetches `"00_auth".main_auth_get_my_permissions(tenant_id)` in a single RPC call.
4. Exposes an **immutable, read-only** `TenantContext` object to all plugin contexts.
   Plugins may only read context; they cannot mutate it.
5. Subscribes to a **Supabase Realtime channel** on the `00_auth.members` and
   `00_auth.role_permissions` tables for the current user. If any change is detected
   (role changed, permission revoked), the Orchestrator:
   - Refetches permissions.
   - Triggers a Registry re-evaluation.
   - Deactivates any plugin that is no longer permitted.
   - Redirects the user away from any now-forbidden route.

**Permission Invalidation Strategy** (critical for security):
Without this, a user whose permissions were revoked mid-session would continue
operating with stale permissions until their next page refresh. The Realtime
subscription ensures revocation propagates within seconds.

---

### Subsystem 2: Tenant Switcher State Machine

**Purpose**: Allows a user who belongs to multiple tenants to switch between them
cleanly without stale state corruption.

**Why This Needs Its Own Subsystem**:
The `00_auth.members` table allows one user to belong to many tenants, each with
different role_ids and permission sets. Switching from Tenant A (where the user is an
Owner with all permissions) to Tenant B (where the user is a basic Staff member) must
completely re-evaluate the entire Orchestrator state.

**State Transition on Tenant Switch**:
1. User selects a different tenant from the Tenant Selector UI.
2. The Orchestrator enters a **`SWITCHING`** state (blocks all user interactions).
3. **Full state flush**: Permission cache cleared, Event Bus flushed, active plugin
   states cleared, router history cleared.
4. New `tenant_id` is persisted.
5. Session Engine re-executes from Step 3 (permission fetch) for the new tenant.
6. Plugin Registry re-evaluates against new permissions.
7. Navigation tree is rebuilt.
8. User is routed to the new tenant's default home.
9. Orchestrator exits `SWITCHING` state.

Failing to flush state between tenants is a critical data isolation bug — Tenant A's
cached data (orders, roles, configs) would become visible in Tenant B's session.

---

### Subsystem 3: Plugin Registry & Dependency Resolver

**Purpose**: Validates, orders, and conditionally activates plugins based on the
current tenant's permission set. Enforces dependency integrity between plugins.

**How It Works**:
1. At build time, all plugins are registered into a central plugin catalog. This is a
   static list of every available plugin — not loaded, just declared.
2. At runtime (after Step 1's permission fetch), the Registry filters the catalog:
   - A plugin with `requiredPermission: 'razorpay.manage'` is only activated if that
     permission exists in the current tenant's fetched permission list.
   - A plugin with no `requiredPermission` (like Theme) is always activated.
3. **Dependency Resolution (Topological Sort)**:
   - Each plugin manifest declares `dependsOn: string[]` (other plugin IDs it requires).
   - The Registry performs a topological sort on the activation list to determine
     initialization order. A plugin is never initialized before its dependencies.
   - Example: The Razorpay plugin `dependsOn: ['theme']` — so Theme always initializes
     first, guaranteeing Razorpay's payment modal components can use Theme's `<Button>`
     and `<Modal>` primitives.
   - If a dependency is missing (not installed, not permitted), the dependent plugin
     is deactivated with a clear developer error.
4. **Lazy Loading (Code Splitting)**:
   - Plugins that are NOT permitted for a tenant are never bundled into the JS loaded
     by that user's session. They are separate async code chunks.
   - Permitted plugins are lazy-loaded on first navigation to their route.
   - Only the Theme plugin (always active) and the Orchestrator core are in the
     main JavaScript bundle.

---

### Subsystem 4: Dynamic Navigation & Routing Controller

**Purpose**: Assembles the sidebar navigation and page routes purely from active plugin
manifests. Nothing is hardcoded.

**How It Works**:
1. After Registry activation, the Router collects all `navItem` entries from active
   plugin manifests.
2. Groups navigation items by `section` (e.g., `'main'`, `'integrations'`, `'settings'`).
3. Sorts items within sections by `order` priority.
4. Renders the Sidebar Navigation tree.
5. Registers page routes for all `routes[]` entries from active plugins.
6. Every mounted route is wrapped in a **`<PermissionGate>`** component that:
   - Re-checks `requiredPermission` at render time (not just at Registry time).
   - Renders a `<NoAccessFallback>` if the permission check fails.
   - Redirects to the default route if the user manually navigates to a forbidden URL.

**This is why navigation is never hardcoded**: If the Razorpay plugin is disabled for
a tenant, not only does the "Payments" sidebar item disappear, but the `/payments/*`
route simply does not exist in that session's router.

---

### Subsystem 5: UI Slot & Extension Socket Engine

**Purpose**: Lets plugins inject UI components (widgets, buttons, tabs, metric cards)
into predefined locations of the application without modifying any host view code.

**How It Works**:
1. A host view (or any App module page) declares extension sockets at specific points
   using a `<PluginSlot name="..." />` component.
2. Plugin manifests declare slot contributions:
   - `slotName`: which socket to inject into.
   - `component`: the React component to render.
   - `order`: priority among multiple contributors to the same slot.
   - `requiredPermission` (optional): additional fine-grained check before rendering.
3. The Slot Engine collects all contributions to a slot, filters by permission,
   sorts by order, and renders them inside the socket.

**Standard Slot Names (extensible)**:

| Slot Name | Where It Renders |
| :--- | :--- |
| `dashboard.metric_cards` | Row of KPI cards on the home dashboard |
| `settings.tabs` | Tab panels in the Tenant Settings page |
| `checkout.payment_methods` | Payment options in any checkout flow |
| `order.action_buttons` | Action buttons on an Order detail page |
| `member.profile_fields` | Extra fields on a Member profile view |
| `nav.footer_links` | Bottom of the sidebar navigation |

---

### Subsystem 6: Dual Event Channel System

**Purpose**: Coordinates plugin communication. Critically, this is **two distinct
channels** with different scopes, not one in-memory event bus.

**Why Two Channels (This is the key design decision)**:

| Channel | Scope | Examples |
| :--- | :--- | :--- |
| **UI Event Bus** (client-side) | In-memory, same browser session, synchronous/reactive | `payment.modal.opened`, `navigation.item.clicked`, `theme.changed`, `tenant.switched` |
| **Backend Trigger Bridge** (server-side) | Supabase Edge Functions, durable, async, survives browser close | `order.created → WhatsApp message`, `payment.captured → receipt PDF`, `member.invited → email sent` |

The original document incorrectly described both as a single in-memory event bus.
Backend workflows (e.g., sending a WhatsApp message when an order is created) must be
triggered server-side, not from the client browser.

**UI Event Bus**:
- Operates as an in-memory typed pub/sub within the browser session.
- Used for cross-plugin UI coordination (e.g., a payment success event updates both the
  Orders module UI and a Notifications widget).
- When the tenant switches (Subsystem 2), the Event Bus is flushed entirely.

**Backend Trigger Bridge**:
- When the frontend wants to trigger a durable workflow (e.g., `order.created`), it
  calls a Supabase Edge Function or a database RPC via the Supabase client.
- The Edge Function handles the backend work (WhatsApp API, PDF generation, email).
- The frontend receives a confirmation and optionally emits a UI Bus event to update
  the interface.

---

### Subsystem 7: Crash Containment & Error Boundary Shield

**Purpose**: Prevents a bug or unhandled exception in one plugin from crashing the
entire application shell.

**How It Works**:
1. Every plugin route, every slot widget contribution, and every event handler is
   wrapped in an isolated Error Boundary component.
2. If a plugin throws a JavaScript rendering exception:
   - The Error Boundary catches it.
   - A clean fallback UI (plugin name + retry button) is rendered inside that plugin's
     bounded area.
   - The crash is logged (to console in development, to a monitoring service in
     production).
   - The Orchestrator shell, navigation, and all other plugins continue operating
     unaffected.
3. Async event handler errors (e.g., a plugin's event listener throws) are caught by
   the Event Bus and surfaced without crashing the emitter plugin.

---

## 3. Runtime Boot Sequence

The complete ordered sequence from user landing to first usable UI:

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Shell as Orchestrator Shell
    participant Session as Session Engine
    participant Auth as 00_auth Backend
    participant RT as Realtime Subscription
    participant Registry as Plugin Registry
    participant Router as Navigation Router

    User->>Shell: Accesses App URL
    Shell->>Session: Bootstrap — check Supabase session
    Session->>Auth: Verify JWT (supabase.auth.getUser)
    Auth-->>Session: User identity confirmed

    Session->>Auth: main_auth_get_my_permissions(tenant_id)
    Auth-->>Session: Permission list returned

    Session->>RT: Subscribe to members + role_permissions changes
    Note over RT: Any change triggers full re-evaluation

    Session->>Registry: Activate plugins against permission list

    Registry->>Registry: Topological sort (dependency order)
    Registry->>Registry: Lazy-load permitted plugin chunks
    Registry-->>Shell: Active plugins ready

    Shell->>Router: Build navigation tree + register routes
    Router-->>Shell: Layout rendered (Sidebar + Content Mount)

    Shell->>User: First usable UI displayed
    Note over Shell,User: Unauthorized plugins: never loaded, never rendered
```

---

## 4. Plugin Manifest Specification (Complete)

Every plugin exports exactly one `PluginManifest` object:

| Field | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `id` | `string` | Yes | Unique slug (e.g., `'razorpay'`, `'whatsapp'`). |
| `name` | `string` | Yes | Human-readable display name. |
| `version` | `string` | Yes | Semantic version string. |
| `dependsOn` | `string[]` | No | IDs of other plugins that must be activated first. |
| `requiredPermission` | `string` | No | Permission key required to activate (from `00_auth.permissions`). |
| `navItem` | `NavigationItem` | No | Label, icon, path, section, and order for sidebar inclusion. |
| `routes` | `PluginRoute[]` | No | Path-to-component mappings mounted by the Router. |
| `slots` | `PluginSlotContribution[]` | No | Components to inject into UI extension sockets. |
| `events.emits` | `string[]` | No | Event names this plugin publishes (UI Bus). |
| `events.listens` | `EventListenerRegistration[]` | No | UI Bus event subscriptions. |
| `backendTriggers` | `BackendTriggerDeclaration[]` | No | Backend Edge Function calls this plugin initiates. |
| `onInit` | `(ctx) => Promise<void>` | No | Async setup hook run after dependency resolution. |
| `onTenantSwitch` | `(ctx) => Promise<void>` | No | Hook called when the user switches tenant, for plugin-local state flush. |
| `onDeactivate` | `() => void` | No | Cleanup hook when a plugin is deactivated. |

---

## 5. Security & Isolation Model

### Client-Side (Orchestrator)
- Unauthorized plugins are never loaded, initialized, or mounted. Their code does not
  exist in the user's browser memory.
- All user actions flow through validated UI components. Raw plugin internals are never
  directly accessible.
- The `TenantContext` provided to plugins is a read-only frozen object. Plugins cannot
  mutate session state.
- Realtime subscriptions ensure permissions revoked server-side propagate to the client
  within seconds.

### Server-Side (00_auth — The Iron Vault)
Even if a sophisticated user forces a plugin to render client-side (via developer tools):
- Every Supabase query enforces PostgreSQL RLS (cannot read another tenant's data).
- Every RPC executes `main_auth_authorize()` — returns forbidden for unauthorized callers.
- Every Edge Function validates the caller's JWT and permission before executing.
- No database operation can succeed without passing both RLS and explicit permission checks.

The security model has two completely independent layers. Bypassing the client layer
does not help an attacker because the server layer enforces the same rules independently.

---

## 6. Repository Location

Everything — both this specification and the actual Orchestrator implementation —
lives inside `setup/orchestrator/`. There is no separate `packages/` folder for the
Orchestrator; it is a self-contained workspace package rooted here.

```
online_seller/
└── setup/orchestrator/
    ├── ARCHITECTURE_ORCHESTRATOR.md    # This specification document
    ├── package.json                    # Package manifest (name: @platform/orchestrator)
    ├── tsconfig.json
    ├── src/
    │   ├── index.ts                    # Public SDK exports
    │   ├── types/
    │   │   ├── manifest.ts             # PluginManifest & all contribution interfaces
    │   │   ├── context.ts              # TenantContext, UserContext, PermissionContext
    │   │   └── events.ts               # Global typed event name registry
    │   ├── core/
    │   │   ├── session/                # Session Engine & Realtime invalidation
    │   │   ├── switcher/               # Tenant Switcher State Machine
    │   │   ├── registry/               # Plugin Registry, dep sort, lazy load
    │   │   ├── router/                 # Dynamic route builder, PermissionGate
    │   │   ├── slots/                  # Slot registry, <PluginSlot /> component
    │   │   ├── events/                 # UI Event Bus + Backend Trigger Bridge
    │   │   └── errors/                 # Error Boundary, crash shield wrappers
    │   └── shell/
    │       ├── OrchestratorProvider.tsx # Root context provider (wraps all shells)
    │       ├── PluginGate.tsx           # Combined permission + error boundary wrapper
    │       └── TenantSelector.tsx       # Multi-tenant switcher UI component
```

Plugin implementations (e.g. `setup/plugins/auth`, `setup/plugins/razorpay`,
`setup/plugins/whatsapp`) live alongside this folder in `setup/plugins/` and import
from `@platform/orchestrator` to consume the Manifest types and SDK hooks.

---

## 7. Implementation Milestones

| Milestone | Deliverable | Depends On |
| :--- | :--- | :--- |
| **M1** | Core type contracts (`PluginManifest`, `TenantContext`, slot & event types) | Nothing — pure TypeScript |
| **M2** | Session Engine + Realtime permission invalidation (wired to `00_auth`) | M1, `00_auth` plugin deployed |
| **M3** | Tenant Switcher State Machine | M2 |
| **M4** | Plugin Registry + dependency topological sort + lazy loading | M1, M2 |
| **M5** | Dynamic Navigation builder + Router + `<PermissionGate>` | M4 |
| **M6** | UI Slot Engine + `<PluginSlot />` component | M4 |
| **M7** | Dual Event Channel System (UI Bus + Backend Trigger Bridge) | M4 |
| **M8** | Crash Containment Shield (Error Boundaries) | M4 |
| **M9** | `OrchestratorProvider`, `PluginGate`, `TenantSelector` shell components | M2-M8 |
