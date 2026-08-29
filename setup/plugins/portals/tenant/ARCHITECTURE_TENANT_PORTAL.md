# Tenant Portal Shell Architecture (Store Owner & Staff)

## 1. Role & Purpose

The **Tenant Portal Shell** (`tenant-portal`) is the host application for merchants, store owners, and staff members. It serves as the daily operating dashboard for a specific tenant organization.

At this stage, the Tenant Portal contains **zero hardcoded feature screens**. It is a pure, modular **Orchestrator Host Harness** that relies entirely on `@platform/orchestrator` to provide the dynamic sidebar, tenant switcher, role-based permission gating, and plugin route mounting.

```mermaid
graph TD
    TENANT_SHELL["Tenant Portal Shell (App Shell)"]
    
    subgraph ORCH["@platform/orchestrator Engine"]
        PROV["<OrchestratorProvider>"]
        SWITCHER["<TenantSelector> (Multi-Tenant Switcher)"]
        LAYOUT["<AppShellLayout> (Dynamic Sidebar + Header + Content Slot)"]
        ROUTER["<DynamicRouter>"]
    end
    
    subgraph PLUGINS["Tenant-Scoped Plugins (Dynamic Mounting)"]
        AUTH_PLUG["Auth / Team & Roles Settings (00_auth)"]
        RZP_PLUG["Razorpay Plugin (Payments & Checkout)"]
        WA_PLUG["WhatsApp Plugin (Messaging & Notifications)"]
        APPS["Future Domain Apps (Orders, Catalog, Analytics)"]
    end
    
    TENANT_SHELL --> PROV
    PROV --> SWITCHER
    PROV --> LAYOUT
    LAYOUT --> ROUTER
    ROUTER --> AUTH_PLUG
    ROUTER --> RZP_PLUG
    ROUTER --> WA_PLUG
    ROUTER --> APPS
```

---

## 2. Core Architectural Characteristics

| Characteristic | Specification |
| :--- | :--- |
| **Persona** | Tenant Owner & Staff (Verified via `00_auth.members` + `00_auth.role_permissions`) |
| **Scope** | Tenant-Isolated (keyed by active `tenant_id`) |
| **Shell Type** | Skeletal Host Harness (Driven by `@platform/orchestrator`) |
| **Tenant Switching** | Integrated with `<TenantSelector>` (clears cache/state on switch) |
| **Navigation** | 100% Dynamic — generated from tenant-unlocked plugin manifests |
| **Routes** | 100% Dynamic — mounted via `<DynamicRouter>` behind `<PermissionGate>` |

---

## 3. How the Skeletal Harness Works (Testing Integrations)

Both the Tenant Portal and Developer Portal share the exact same skeletal shell architecture:

1. **Bootstrapping**: `<OrchestratorProvider>` reads active session and resolves `tenant_id`.
2. **Permission Fetching**: Calls `00_auth.main_auth_get_my_permissions(tenant_id)`.
3. **Filtering & Activation**: Activates only the plugins unlocked for this tenant (e.g. Razorpay, WhatsApp).
4. **Dynamic Navigation & Routes**: 
   * When you build **Razorpay**, it declares `navItem: { label: 'Payments', path: '/payments' }` and its settings route. The Tenant Portal's sidebar automatically displays the "Payments" tab and mounts the page without touching the portal codebase!
   * When you build **WhatsApp**, its template editor and chat tabs appear automatically.
5. **Realtime Updates**: If an admin revokes a permission, the tab vanishes from the sidebar in real time.

---

## 4. Directory Structure

```
tenant/
├── ARCHITECTURE_TENANT_PORTAL.md       # This specification
├── package.json                        # @platform/tenant-portal
├── tsconfig.json
└── src/
    ├── main.tsx                        # Entry point: renders <TenantPortalApp />
    ├── App.tsx                         # Root component wrapping <OrchestratorProvider>
    └── config/
        └── tenantPluginCatalog.ts      # List of tenant-scoped plugin factories (Razorpay, WhatsApp, Auth)
```
