// ============================================================
// Types for all DB shapes in the "00_Whatsapp" schema
// ============================================================

export type PhoneStatus = 'connected' | 'disconnected' | 'flagged' | 'banned';
export type QualityRating = 'GREEN' | 'YELLOW' | 'RED' | 'UNKNOWN';
export type TemplateStatus = 'DRAFT' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'PAUSED';
export type TemplateCategory = 'MARKETING' | 'UTILITY' | 'AUTHENTICATION';
export type MessageDirection = 'inbound' | 'outbound';
export type MsgType = 'text' | 'image' | 'document' | 'audio' | 'interactive' | 'template' | 'flow' | 'button' | 'reaction';
export type RunStatus = 'active' | 'completed' | 'failed' | 'paused';

export interface PhoneNumber {
  phone_number_id: string;
  waba_id: string;
  business_id?: string;
  display_phone_number: string;
  verified_name: string;
  status: PhoneStatus;
  quality_rating: QualityRating;
  messaging_limit_tier?: string;
  templates_cache: Record<string, WaTemplate>;
  role: string;
  created_at: string;
}

export interface WaFlow {
  id: string;
  phone_number_id: string;
  name: string;
  description?: string;
  flow_data: FlowData;
  is_active: boolean;
  version: string;
  updated_at: string;
}

export interface FlowData {
  nodes: FlowNode[];
  connections: FlowConnection[];
  settings?: FlowSettings;
  variables?: string[];
}

export interface FlowSettings {
  maxButtons: number;
  maxListItems: number;
  category: string;
  language: string;
}

export interface FlowNode {
  id: string;
  type: 'trigger' | 'text' | 'buttons' | 'list' | 'form' | 'condition' | 'condition_multi' | 'db_lookup' | 'sticky_note' | 'language';
  x: number;
  y: number;
  width?: number;
  height?: number;
  style?: Record<string, unknown>;
  name?: string;
  data: Record<string, unknown>;
}

export interface LanguageOption {
  id: string;
  code: string;
  label: string;
  nativeLabel: string;
  flag: string;
}

export interface LanguageNodeData {
  header?: string;
  body: string;
  footer?: string;
  buttonText: string;
  languages: LanguageOption[];
  enableMoreOption?: boolean;
  moreOptionLabel?: string;
}

export interface FlowConnection {
  id: string;
  sourceId: string;
  sourcePort: string;
  targetId: string;
  targetPort: string;
}

export interface WaTemplate {
  id: string;
  phone_number_id: string;
  name: string;
  category: TemplateCategory;
  language: string;
  components: TemplateComponent[];
  status: TemplateStatus;
  meta_template_id?: string;
  rejected_reason?: string;
  updated_at: string;
}

export interface TemplateComponent {
  type: 'HEADER' | 'BODY' | 'FOOTER' | 'BUTTONS';
  format?: 'TEXT' | 'IMAGE' | 'VIDEO' | 'DOCUMENT';
  text?: string;
  buttons?: TemplateButton[];
  example?: { header_text?: string[]; body_text?: string[][] };
}

export interface TemplateButton {
  type: 'QUICK_REPLY' | 'URL' | 'PHONE_NUMBER';
  text: string;
  url?: string;
  phone_number?: string;
}

export interface WaContact {
  id: string;
  phone_number_id: string;
  wa_id: string;
  name?: string;
  variables: Record<string, string>;
  last_inbound_at: string;
}

export interface WaMessage {
  id: string;
  direction: MessageDirection;
  wa_message_id?: string;
  msg_type: MsgType;
  content: Record<string, unknown>;
  status: string;
  failure_reason?: string;
  error_details?: Record<string, unknown>;
  created_at: string;
}

export interface WaFlowRun {
  id: string;
  phone_number_id: string;
  contact_id: string;
  flow_id: string;
  current_node_id?: string;
  state: Record<string, unknown>;
  run_status: RunStatus;
  created_at: string;
  updated_at: string;
}

// Analytics types
export interface MetaCostAnalytics {
  is_meta_source: boolean;
  waba_id?: string;
  phone_number_id?: string;
  total_cost_usd: number;
  currency: string;
  free_tier_conversations: number;
  categories: {
    marketing: { conversations: number; cost_usd: number; cost_per_conv?: number; templates_count?: number };
    utility: { conversations: number; cost_usd: number; cost_per_conv?: number; templates_count?: number };
    service: { conversations: number; cost_usd: number; cost_per_conv?: number; templates_count?: number };
    authentication: { conversations: number; cost_usd: number; cost_per_conv?: number; templates_count?: number };
  };
  time_series?: Array<{
    date: string;
    cost: number;
    conversations: number;
    marketing: number;
    utility: number;
    service: number;
  }>;
  notice?: string;
}

export interface AnalyticsSummary {
  total_messages_sent: number;
  total_messages_received: number;
  active_conversations: number;
  completed_conversations: number;
  templates_approved: number;
  templates_pending: number;
  templates_rejected: number;
  cost_estimate_usd: number;
}

export interface MessageTimeSeries {
  date: string;
  sent: number;
  received: number;
}

export interface TenantRow {
  tenant_id: string;
  phone_numbers: PhoneNumber[];
  active_flows: number;
  templates: number;
  messages_7d: number;
  messages_30d: number;
  quality: QualityRating;
  est_spend_usd: number;
}

export interface WaTranslation {
  id: string;
  phone_number_id: string;
  flow_id: string;
  node_id: string;
  message_title?: string;
  english: string;
  spanish?: string | null;
  hindi?: string | null;
  french?: string | null;
  portuguese?: string | null;
  german?: string | null;
  arabic?: string | null;
  [language: string]: unknown;
  created_at?: string;
  updated_at?: string;
}
