import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { PhoneNumber, WaFlow, FlowData, FlowNode, FlowConnection } from '@/lib/types';

// ── Supabase Connection ────────────────────────────────────────
export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

export interface FlowMetaInfo {
  name?: string;
  description?: string;
  color?: string;
}

// ── Flow Canvas State ─────────────────────────────────────────
interface FlowStore {
  // Supabase connection (from onboard form)
  supabaseConfig: SupabaseConfig | null;
  setSupabaseConfig: (cfg: SupabaseConfig | null) => void;

  // Current phone number context
  activePhone: PhoneNumber | null;
  setActivePhone: (p: PhoneNumber | null) => void;

  // Flow being edited
  currentFlowId: string | null;
  currentFlowName: string;
  setCurrentFlow: (id: string | null, name: string) => void;

  // Flow group / container customizations (name, description, color)
  flowMeta: Record<string, FlowMetaInfo>;
  setFlowMeta: (flowId: string, meta: Partial<FlowMetaInfo>) => void;

  // Saved flows list
  savedFlows: WaFlow[];
  setSavedFlows: (flows: WaFlow[]) => void;

  // Canvas state (passed to ReactFlow)
  nodes: FlowNode[];
  connections: FlowConnection[];
  setNodes: (nodes: FlowNode[]) => void;
  setConnections: (connections: FlowConnection[]) => void;

  // Canvas viewport persistence (pan coordinates & zoom level)
  viewport: { x: number; y: number; zoom: number } | null;
  setViewport: (vp: { x: number; y: number; zoom: number } | null) => void;

  // Fullscreen mode (workspace covers 100% of browser window)
  isFullscreen: boolean;
  setIsFullscreen: (v: boolean) => void;
  toggleFullscreen: () => void;

  // Selected node for edit panel
  selectedNodeId: string | null;
  setSelectedNodeId: (id: string | null) => void;

  // Flow settings & variables
  settings: { maxButtons: number; maxListItems: number; category: string; language: string };
  variables: string[];
  updateSettings: (s: Partial<FlowStore['settings']>) => void;
  setVariables: (vars: string[]) => void;

  // Dirty flag
  isDirty: boolean;
  setDirty: (v: boolean) => void;

  // Load flow data onto canvas
  loadFlowData: (data: FlowData) => void;

  // Serialize current canvas to FlowData
  getFlowData: () => FlowData;

  // Clear canvas
  clearCanvas: () => void;

  // Snippets
  snippets: WaFlow[];
  setSnippets: (s: WaFlow[]) => void;

  // Node Name / ID Inspection overlay mode
  showNodeNames: boolean;
  setShowNodeNames: (v: boolean) => void;
  toggleShowNodeNames: () => void;

  // Global shortcuts (stored in localStorage externally)
  shortcuts: Record<string, string>;
  setShortcuts: (s: Record<string, string>) => void;
}

export const useFlowStore = create<FlowStore>()(
  persist(
    (set, get) => ({
      // Node Name / ID Inspection
      showNodeNames: false,
      setShowNodeNames: (v) => set({ showNodeNames: v }),
      toggleShowNodeNames: () => set((state) => ({ showNodeNames: !state.showNodeNames })),
      // Supabase config — persisted so it survives page reload
      supabaseConfig: null,
      setSupabaseConfig: (cfg) => set({ supabaseConfig: cfg }),

      activePhone: null,
      setActivePhone: (p) => set({ activePhone: p }),

      currentFlowId: null,
      currentFlowName: 'New Flow',
      setCurrentFlow: (id, name) => set({ currentFlowId: id, currentFlowName: name }),

      flowMeta: {},
      setFlowMeta: (flowId, meta) =>
        set((state) => ({
          flowMeta: {
            ...state.flowMeta,
            [flowId]: { ...state.flowMeta[flowId], ...meta },
          },
          isDirty: true,
        })),

      savedFlows: [],
      setSavedFlows: (flows) => set({ savedFlows: flows }),

      nodes: [],
      connections: [],
      setNodes: (nodes) => set({ nodes, isDirty: true }),
      setConnections: (connections) => set({ connections, isDirty: true }),

      viewport: null,
      setViewport: (vp) => set({ viewport: vp }),

      isFullscreen: false,
      setIsFullscreen: (v) => set({ isFullscreen: v }),
      toggleFullscreen: () => set((state) => ({ isFullscreen: !state.isFullscreen })),

      selectedNodeId: null,
      setSelectedNodeId: (id) => set({ selectedNodeId: id }),

      settings: { maxButtons: 3, maxListItems: 10, category: 'utility', language: 'en_US' },
      variables: ['name', 'order_id'],
      updateSettings: (s) => set((state) => ({ settings: { ...state.settings, ...s } })),
      setVariables: (vars) => set({ variables: vars }),

      isDirty: false,
      setDirty: (v) => set({ isDirty: v }),

      loadFlowData: (data) => {
        const nodes = data.nodes || [];
        const connections = data.connections || [];
        set({
          nodes,
          connections,
          settings: data.settings || get().settings,
          variables: data.variables || get().variables,
          isDirty: false,
        });
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('wafb_canvas_sync', {
              detail: { nodes, connections },
            })
          );
        }
      },

      getFlowData: (): FlowData => {
        const s = get();
        return {
          nodes: s.nodes,
          connections: s.connections,
          settings: s.settings,
          variables: s.variables,
        };
      },

      clearCanvas: () => {
        set({
          nodes: [],
          connections: [],
          currentFlowId: null,
          currentFlowName: 'New Flow',
          flowMeta: {},
          selectedNodeId: null,
          isDirty: false,
        });
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('wafb_canvas_sync', {
              detail: { nodes: [], connections: [] },
            })
          );
        }
      },

      snippets: [],
      setSnippets: (s) => set({ snippets: s }),

      shortcuts: {},
      setShortcuts: (s) => set({ shortcuts: s }),
    }),
    {
      name: 'wafb-store',
      // Persist full canvas state, metadata, and configs so no data is lost on refresh
      partialize: (state) => ({
        supabaseConfig: state.supabaseConfig,
        activePhone: state.activePhone,
        currentFlowId: state.currentFlowId,
        currentFlowName: state.currentFlowName,
        flowMeta: state.flowMeta,
        viewport: state.viewport,
        nodes: state.nodes,
        connections: state.connections,
        variables: state.variables,
        settings: state.settings,
        shortcuts: state.shortcuts,
      }),
    }
  )
);
