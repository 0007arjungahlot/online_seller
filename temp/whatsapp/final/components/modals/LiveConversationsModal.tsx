'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getContacts, getMessages, sendMessage } from '@/lib/service';
import { useFlowStore } from '@/lib/store';
import {
  X,
  MessageSquare,
  Send,
  Search,
  User,
  Bot,
  Clock,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  RefreshCw,
  Sparkles,
  ShieldCheck,
  Check,
  CheckCheck,
} from 'lucide-react';
import { formatDate, cn } from '@/lib/utils';
import type { WaContact, WaMessage } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export function LiveConversationsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { activePhone, supabaseConfig } = useFlowStore();
  const [selectedContact, setSelectedContact] = useState<WaContact | null>(null);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const [search, setSearch] = useState('');

  const {
    data: contacts = [],
    isLoading: loadingContacts,
    refetch: refetchContacts,
    isFetching: isFetchingContacts,
  } = useQuery({
    queryKey: ['contacts', activePhone?.phone_number_id],
    queryFn: () => getContacts(supabaseConfig!, activePhone!.phone_number_id, 50),
    enabled: !!activePhone && !!supabaseConfig && open,
    refetchInterval: 8000,
  });

  const {
    data: messages = [],
    isLoading: loadingMessages,
    refetch: refetchMessages,
    isFetching: isFetchingMessages,
  } = useQuery({
    queryKey: ['messages', activePhone?.phone_number_id, selectedContact?.id],
    queryFn: () => getMessages(supabaseConfig!, activePhone!.phone_number_id, selectedContact!.id),
    enabled: !!activePhone && !!selectedContact && !!supabaseConfig && open,
    refetchInterval: 4000,
  });

  async function handleSend() {
    if (!activePhone || !selectedContact || !replyText.trim() || !supabaseConfig) return;
    setSending(true);
    try {
      await sendMessage(supabaseConfig, {
        phone_number_id: activePhone.phone_number_id,
        to_wa_id: selectedContact.wa_id,
        msg_type: 'text',
        message_payload: { body: replyText.trim() },
      });
      setReplyText('');
      refetchMessages();
    } catch (e) {
      alert(`Could not send message: ${(e as Error).message}`);
    } finally {
      setSending(false);
    }
  }

  const filteredContacts = contacts.filter((c) =>
    (c.name || c.wa_id).toLowerCase().includes(search.toLowerCase())
  );

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-xs" onClick={onClose} />
      <div className="relative w-full max-w-4xl h-[82vh] rounded-2xl border border-border bg-card shadow-2xl flex overflow-hidden animate-fade-in-up select-none">
        
        {/* Left Sidebar: Contact List */}
        <div className="w-80 flex-none border-r border-border flex flex-col bg-muted/20">
          <div className="p-3.5 border-b border-border space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <MessageSquare size={16} className="text-primary" />
                <span className="text-xs font-bold font-display text-foreground">Live Conversations</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => refetchContacts()}
                  className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                  title="Refresh contacts"
                >
                  <RefreshCw size={12} className={cn(isFetchingContacts && 'animate-spin text-primary')} />
                </button>
                <Badge variant="accent" className="text-[10px] px-1.5 py-0">
                  {contacts.length}
                </Badge>
              </div>
            </div>

            <div className="relative">
              <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search contact or phone..."
                className="w-full pl-7 pr-2.5 py-1.5 rounded-xl text-xs border border-border bg-card text-foreground outline-hidden placeholder:text-muted-foreground focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1 text-xs">
            {loadingContacts ? (
              <div className="p-4 space-y-2">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-14 rounded-xl bg-muted/50 animate-pulse" />
                ))}
              </div>
            ) : filteredContacts.length === 0 ? (
              <div className="text-center py-12 px-4 space-y-1 text-muted-foreground text-xs">
                <MessageSquare size={24} className="mx-auto opacity-30 mb-2" />
                <p className="font-semibold text-foreground">No inquiries yet</p>
                <p className="text-[11px]">When customers message your WhatsApp number, chats will appear here in real time.</p>
              </div>
            ) : (
              filteredContacts.map((c) => {
                const isSelected = selectedContact?.id === c.id;
                return (
                  <button
                    key={c.id}
                    onClick={() => setSelectedContact(c)}
                    className={cn(
                      'w-full p-2.5 rounded-xl text-left border transition-all cursor-pointer flex items-center gap-2.5',
                      isSelected
                        ? 'bg-primary/10 border-primary/40 text-foreground font-semibold shadow-xs'
                        : 'border-transparent hover:bg-muted/50 text-foreground'
                    )}
                  >
                    <div className="w-8 h-8 rounded-full bg-primary/15 text-primary flex items-center justify-center font-bold text-xs shrink-0">
                      {c.name ? c.name.charAt(0).toUpperCase() : 'U'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className="truncate text-xs text-foreground font-semibold">
                          {c.name || c.wa_id}
                        </p>
                        <span className="text-[9px] text-muted-foreground shrink-0 font-mono">
                          {formatDate(c.last_inbound_at)}
                        </span>
                      </div>
                      <p className="text-[10px] text-muted-foreground truncate font-mono">+{c.wa_id}</p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Area: Message Stream & Troubleshooter */}
        <div className="flex-1 flex flex-col min-w-0 bg-card">
          {/* Header Bar */}
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-border bg-muted/10 shrink-0">
            {selectedContact ? (
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-primary/15 text-primary flex items-center justify-center font-bold text-xs">
                  {selectedContact.name ? selectedContact.name.charAt(0).toUpperCase() : 'U'}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold font-display text-foreground">
                      {selectedContact.name || selectedContact.wa_id}
                    </span>
                    <Badge variant="outline" className="text-[9px] font-mono px-1.5 py-0 border-border">
                      +{selectedContact.wa_id}
                    </Badge>
                  </div>
                  <div className="text-[10px] text-muted-foreground flex items-center gap-1.5 mt-0.5">
                    <span>Active session</span>
                    <span>·</span>
                    <button
                      type="button"
                      onClick={() => refetchMessages()}
                      className="text-primary hover:underline cursor-pointer flex items-center gap-1"
                    >
                      <RefreshCw size={10} className={cn(isFetchingMessages && 'animate-spin')} />
                      <span>refresh chat</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <HelpCircle size={14} className="text-primary" />
                <span>Select a conversation to troubleshoot & view paired messages</span>
              </div>
            )}

            <button
              onClick={onClose}
              className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              <X size={14} />
            </button>
          </div>

          {/* Message Stream */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-muted/5 text-xs">
            {!selectedContact ? (
              <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground space-y-3 p-6">
                <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center text-muted-foreground">
                  <MessageSquare size={24} />
                </div>
                <div>
                  <p className="font-semibold text-foreground text-sm">WhatsApp Conversation Troubleshooter</p>
                  <p className="text-xs text-muted-foreground max-w-sm mt-1">
                    Select a customer from the left list to review incoming messages, automated flow responses, and failure diagnostics.
                  </p>
                </div>
              </div>
            ) : loadingMessages ? (
              <div className="p-4 space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-16 rounded-xl bg-muted/40 animate-pulse" />
                ))}
              </div>
            ) : messages.length === 0 ? (
              <div className="text-center py-16 text-muted-foreground space-y-1">
                <p className="text-xs font-semibold text-foreground">No message logs found for this customer</p>
                <p className="text-[11px]">Send a test message from WhatsApp to start a conversation.</p>
              </div>
            ) : (
              messages.map((m: WaMessage) => {
                const isOutbound = m.direction === 'outbound';
                const isFailed = m.status === 'failed' || !!m.failure_reason;

                const textBody =
                  (m.content as Record<string, string>)?.body ||
                  (m.content as Record<string, string>)?.text ||
                  (typeof m.content === 'string' ? m.content : JSON.stringify(m.content));

                const actionNeeded =
                  (m.error_details?.action_needed as string) ||
                  (m.error_details?.action as string);

                return (
                  <div
                    key={m.id}
                    className={cn('flex flex-col gap-1.5', isOutbound ? 'items-end' : 'items-start')}
                  >
                    {/* Direction label */}
                    <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground px-1 font-medium">
                      {isOutbound ? (
                        <>
                          <Bot size={11} className="text-primary" />
                          <span>WhatsApp Bot / Outbound</span>
                        </>
                      ) : (
                        <>
                          <User size={11} className="text-accent" />
                          <span>Customer (Inbound)</span>
                        </>
                      )}
                      <span>·</span>
                      <span className="font-mono">{formatDate(m.created_at)}</span>
                    </div>

                    {/* Message bubble */}
                    <div
                      className={cn(
                        'max-w-[80%] px-4 py-3 rounded-2xl text-xs leading-relaxed shadow-xs space-y-1',
                        isOutbound
                          ? isFailed
                            ? 'bg-destructive/10 border border-destructive/30 text-destructive rounded-tr-xs'
                            : 'bg-primary text-primary-foreground rounded-tr-xs'
                          : 'bg-card border border-border text-foreground rounded-tl-xs'
                      )}
                    >
                      <p className="whitespace-pre-line break-words font-sans">{textBody}</p>

                      {/* Status indicator row */}
                      <div
                        className={cn(
                          'flex items-center justify-end gap-1 pt-1 text-[9px]',
                          isOutbound ? 'opacity-80' : 'text-muted-foreground'
                        )}
                      >
                        {m.status === 'read' ? (
                          <span className="flex items-center gap-0.5 text-blue-400 font-semibold">
                            <CheckCheck size={11} /> Read
                          </span>
                        ) : m.status === 'delivered' ? (
                          <span className="flex items-center gap-0.5 font-medium">
                            <CheckCheck size={11} /> Delivered
                          </span>
                        ) : m.status === 'sent' ? (
                          <span className="flex items-center gap-0.5 font-medium">
                            <Check size={11} /> Sent
                          </span>
                        ) : isFailed ? (
                          <span className="flex items-center gap-0.5 text-destructive font-bold">
                            <AlertTriangle size={11} /> Auto-Reply Failed
                          </span>
                        ) : (
                          <span>{m.status}</span>
                        )}
                      </div>
                    </div>

                    {/* Plain-English Diagnostic Failure Card */}
                    {isFailed && m.failure_reason && (
                      <div className="max-w-[80%] p-3 rounded-xl border border-destructive/30 bg-destructive/5 text-destructive space-y-1.5 text-xs animate-fade-in">
                        <div className="flex items-start gap-1.5 font-bold">
                          <AlertTriangle size={14} className="shrink-0 mt-0.5" />
                          <span>Why this auto-reply failed:</span>
                        </div>
                        <p className="text-[11px] text-foreground/90 leading-relaxed font-sans pl-5">
                          {m.failure_reason}
                        </p>
                        {actionNeeded && (
                          <div className="mt-1.5 p-2 rounded-lg bg-black/20 text-[11px] text-primary flex items-start gap-1.5 font-medium">
                            <Sparkles size={13} className="shrink-0 mt-0.5" />
                            <span><strong>Recommended Fix:</strong> {actionNeeded}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Reply Box */}
          {selectedContact && (
            <div className="p-3.5 border-t border-border flex items-center gap-2 bg-card shrink-0">
              <input
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder="Type manual WhatsApp reply to this customer..."
                className="flex-1 px-3.5 py-2.5 rounded-xl text-xs border border-border bg-muted/20 text-foreground outline-hidden focus:ring-2 focus:ring-ring"
              />
              <Button size="sm" onClick={handleSend} disabled={sending || !replyText.trim()} className="gap-1 px-4">
                <Send size={13} />
                <span>Send</span>
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
