'use client';

import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { useFlowStore } from '@/lib/store';
import {
  RotateCcw,
  Play,
  Send,
  Activity,
  Paperclip,
  Smile,
  Mic,
  CheckCheck,
  List,
  MessageSquare,
  Sparkles,
  ChevronDown,
  ChevronRight,
  Database,
  Terminal,
  Zap,
  ExternalLink,
  Phone,
  MessageCircle,
} from 'lucide-react';
import type { FlowNode, FlowConnection } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface ChatMessage {
  id: string;
  from: 'bot' | 'user' | 'system';
  content?: string;
  headerText?: string;
  quotedText?: string;
  quotedSender?: string;
  footer?: string;
  timestamp: string;
  buttons?: Array<{ id: string; title: string; port: string; actionType?: string; url?: string; phone?: string }>;
  listButtonText?: string;
  listRows?: Array<{ id: string; title: string; description?: string; port: string; actionType?: string }>;
  nodeId?: string;
  nodeType?: string;
}

interface SimState {
  nodeId: string | null;
  history: string[];
  formStep: number;
  formAnswers: Record<string, string>;
  pendingInput: boolean;
  inputPrompt: string;
  variables: Record<string, string>;
}

function findNextNode(nodeId: string, portId: string, connections: FlowConnection[]) {
  return connections.find((c) => c.sourceId === nodeId && c.sourcePort === portId)?.targetId || null;
}

function getNode(id: string, nodes: FlowNode[]): FlowNode | undefined {
  return nodes.find((n) => n.id === id);
}

function getFormattedTime() {
  const now = new Date();
  return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function TestFlowPage() {
  const { nodes, connections, currentFlowName, activePhone } = useFlowStore();
  const [chatLog, setChatLog] = useState<ChatMessage[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [activeListDrawer, setActiveListDrawer] = useState<string | null>(null);
  const [sim, setSim] = useState<SimState>({
    nodeId: null,
    history: [],
    formStep: 0,
    formAnswers: {},
    pendingInput: false,
    inputPrompt: '',
    variables: {
      customer_name: 'Alex Johnson',
      order_id: '98421',
      order_status: 'Out for Delivery',
      phone_number: activePhone?.display_phone_number || '+1 (555) 154-7992',
    },
  });
  const [userInput, setUserInput] = useState('');
  const [started, setStarted] = useState(false);
  const [selectedTraceNodeId, setSelectedTraceNodeId] = useState<string | null>(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll on new messages
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatLog, isTyping]);

  const handleScroll = () => {
    if (!chatContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = chatContainerRef.current;
    setShowScrollBottom(scrollHeight - scrollTop - clientHeight > 100);
  };

  const scrollToBottom = () => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Extract all trigger keywords across the flow for instant test chips
  const triggerKeywords = useMemo(() => {
    const keywords: Array<{ text: string; nodeId: string }> = [];
    nodes
      .filter((n) => n.type === 'trigger')
      .forEach((n) => {
        const d = n.data as Record<string, unknown>;
        const list = (d.keywords as Array<{ text: string }>) || [];
        list.forEach((kw) => {
          if (kw.text) keywords.push({ text: kw.text, nodeId: n.id });
        });
      });
    return keywords;
  }, [nodes]);

  // Process a node in the simulator
  const processNode = useCallback(
    (nodeId: string) => {
      const node = getNode(nodeId, nodes);
      if (!node) {
        setIsTyping(false);
        setChatLog((prev) => [
          ...prev,
          {
            id: `sys_${Date.now()}`,
            from: 'system',
            content: 'End of conversation branch reached ✓',
            timestamp: getFormattedTime(),
          },
        ]);
        return;
      }

      const d = node.data as Record<string, unknown>;
      setIsTyping(true);

      setTimeout(() => {
        setIsTyping(false);

        if (node.type === 'trigger') {
          const kwList = (d.keywords as Array<{ text: string }>) || [];
          const kw = kwList[0]?.text || 'Trigger';
          setChatLog((prev) => [
            ...prev,
            {
              id: `sys_${Date.now()}`,
              from: 'system',
              content: `Trigger matched: "${kw}"`,
              timestamp: getFormattedTime(),
              nodeId,
              nodeType: 'trigger',
            },
          ]);
          const next = findNextNode(nodeId, 'out', connections);
          if (next) {
            setIsTyping(true);
            setTimeout(() => processNode(next), 500);
          }
        } else if (node.type === 'text') {
          setChatLog((prev) => [
            ...prev,
            {
              id: `msg_${Date.now()}`,
              from: 'bot',
              headerText: (d.header as string) || undefined,
              content: (d.body as string) || '(empty message)',
              footer: (d.footer as string) || undefined,
              timestamp: getFormattedTime(),
              nodeId,
              nodeType: 'text',
            },
          ]);
          const next = findNextNode(nodeId, 'out', connections);
          if (next) {
            setIsTyping(true);
            setTimeout(() => processNode(next), 600);
          }
        } else if (node.type === 'buttons') {
          const btns = (d.buttons as Array<{ id: string; title: string; actionType?: string; url?: string; phone?: string }>) || [];
          setChatLog((prev) => [
            ...prev,
            {
              id: `msg_${Date.now()}`,
              from: 'bot',
              headerText: (d.header as string) || undefined,
              content: (d.body as string) || 'Please select an option below:',
              footer: (d.footer as string) || undefined,
              timestamp: getFormattedTime(),
              buttons: btns.map((b) => ({
                id: b.id,
                title: b.title,
                port: `btn_${b.id}`,
                actionType: b.actionType || 'reply',
                url: b.url,
                phone: b.phone,
              })),
              nodeId,
              nodeType: 'buttons',
            },
          ]);
          setSim((s) => ({ ...s, nodeId, pendingInput: false }));
        } else if (node.type === 'list') {
          const rows = (d.rows as Array<{ id: string; title: string; description?: string; actionType?: string }>) || [];
          setChatLog((prev) => [
            ...prev,
            {
              id: `msg_${Date.now()}`,
              from: 'bot',
              headerText: (d.header as string) || undefined,
              content: (d.body as string) || 'Choose a service category.',
              footer: (d.footer as string) || undefined,
              timestamp: getFormattedTime(),
              listButtonText: (d.buttonText as string) || 'Select Category',
              listRows: rows.map((r) => ({
                id: r.id,
                title: r.title,
                description: r.description,
                port: `row_${r.id}`,
                actionType: r.actionType || 'reply',
              })),
              nodeId,
              nodeType: 'list',
            },
          ]);
          setSim((s) => ({ ...s, nodeId, pendingInput: false }));
        } else if (node.type === 'form') {
          const fields = (d.fields as Array<{ id: string; label: string; type: string }>) || [];
          if (fields.length === 0) {
            const next = findNextNode(nodeId, 'out', connections);
            if (next) processNode(next);
            return;
          }
          setChatLog((prev) => [
            ...prev,
            {
              id: `msg_${Date.now()}`,
              from: 'bot',
              content: (d.body as string) || 'Please provide the requested information:',
              timestamp: getFormattedTime(),
              nodeId,
              nodeType: 'form',
            },
          ]);
          setTimeout(() => {
            setChatLog((prev) => [
              ...prev,
              {
                id: `msg_${Date.now()}`,
                from: 'bot',
                content: `Step 1/${fields.length}: ${fields[0].label}${fields[0].type === 'date_picker' ? ' (YYYY-MM-DD)' : ''}`,
                timestamp: getFormattedTime(),
                nodeId,
                nodeType: 'form',
              },
            ]);
            setSim((s) => ({ ...s, nodeId, pendingInput: true, formStep: 0, inputPrompt: fields[0].label }));
          }, 400);
        } else if (node.type === 'condition' || (node.type as string) === 'condition_multi') {
          const isSwitch = (node.type as string) === 'condition_multi';
          setChatLog((prev) => [
            ...prev,
            {
              id: `sys_${Date.now()}`,
              from: 'system',
              content: isSwitch ? 'Condition Switch evaluated → matched Branch 1' : 'Condition Rule evaluated → True Path',
              timestamp: getFormattedTime(),
              nodeId,
              nodeType: 'condition',
            },
          ]);
          const port = isSwitch ? 'case_0' : 'yes';
          const next =
            findNextNode(nodeId, port, connections) ||
            (isSwitch ? findNextNode(nodeId, 'else', connections) : null);
          if (next) {
            setIsTyping(true);
            setTimeout(() => processNode(next), 500);
          }
        } else if (node.type === 'db_lookup') {
          const variable = (d.saveAsVariable as string) || 'lookup_result';
          const val = 'Active Customer #49281';
          setChatLog((prev) => [
            ...prev,
            {
              id: `sys_${Date.now()}`,
              from: 'system',
              content: `Database Query: SELECT ${d.selectColumn || '*'} FROM ${d.table || 'users'} → saved as {${variable}}`,
              timestamp: getFormattedTime(),
              nodeId,
              nodeType: 'db_lookup',
            },
          ]);
          setSim((s) => ({
            ...s,
            variables: { ...s.variables, [variable]: val },
          }));
          const next = findNextNode(nodeId, 'out', connections);
          if (next) {
            setIsTyping(true);
            setTimeout(() => processNode(next), 500);
          }
        } else if (node.type === 'language') {
          setChatLog((prev) => [
            ...prev,
            {
              id: `msg_${Date.now()}`,
              from: 'bot',
              content: 'Please select your preferred language:',
              timestamp: getFormattedTime(),
              buttons: [
                { id: 'en', title: 'English', port: 'lang_en', actionType: 'reply' },
                { id: 'es', title: 'Español', port: 'lang_es', actionType: 'reply' },
                { id: 'hi', title: 'Hindi', port: 'lang_hi', actionType: 'reply' },
              ],
              nodeId,
              nodeType: 'language',
            },
          ]);
          setSim((s) => ({ ...s, nodeId, pendingInput: false }));
        }

        setSim((s) => ({ ...s, nodeId, history: [...s.history, nodeId] }));
        setSelectedTraceNodeId(nodeId);
      }, 400);
    },
    [nodes, connections]
  );

  function start(triggerNodeId?: string) {
    setChatLog([]);
    const targetTrigger = triggerNodeId
      ? getNode(triggerNodeId, nodes)
      : nodes.find((n) => n.type === 'trigger') || nodes[0];

    if (!targetTrigger) {
      setChatLog([
        {
          id: 'sys_err',
          from: 'system',
          content: 'No nodes found in current flow! Please open Flow Builder to create your dialogue flow.',
          timestamp: getFormattedTime(),
        },
      ]);
      setStarted(true);
      return;
    }

    setStarted(true);
    setSim((s) => ({
      ...s,
      nodeId: targetTrigger.id,
      history: [targetTrigger.id],
      formStep: 0,
      formAnswers: {},
      pendingInput: false,
      inputPrompt: '',
    }));

    // If trigger keyword, start with user saying the keyword
    const kw = (targetTrigger.data as Record<string, unknown>)?.keywords as Array<{ text: string }> | undefined;
    const initialText = kw?.[0]?.text;
    if (initialText) {
      setChatLog([
        {
          id: `usr_${Date.now()}`,
          from: 'user',
          content: initialText,
          timestamp: getFormattedTime(),
        },
      ]);
    }

    processNode(targetTrigger.id);
  }

  function handleButtonClick(
    btn: { port: string; title: string; actionType?: string; url?: string; phone?: string },
    parentMsg?: ChatMessage
  ) {
    if (btn.actionType === 'url') {
      window.open(btn.url || 'https://example.com', '_blank');
      return;
    }
    if (btn.actionType === 'phone') {
      window.open(`tel:${btn.phone || '+15551969802'}`);
      return;
    }

    // Quick Reply Action with quoted context (like authentic WhatsApp)
    setChatLog((prev) => [
      ...prev,
      {
        id: `usr_${Date.now()}`,
        from: 'user',
        content: btn.title,
        quotedSender: activePhone?.display_phone_number || '+1 (555) 154-7992',
        quotedText: parentMsg?.content || parentMsg?.headerText,
        timestamp: getFormattedTime(),
      },
    ]);

    if (!sim.nodeId) return;
    const next = findNextNode(sim.nodeId, btn.port, connections);
    if (next) {
      setIsTyping(true);
      setTimeout(() => processNode(next), 600);
    } else {
      setTimeout(() => {
        setChatLog((prev) => [
          ...prev,
          {
            id: `sys_${Date.now()}`,
            from: 'system',
            content: `No connected branch for option: "${btn.title}". Connect this port in Flow Builder.`,
            timestamp: getFormattedTime(),
          },
        ]);
      }, 300);
    }
  }

  function handleListRowClick(row: { port: string; title: string; actionType?: string }, parentMsg?: ChatMessage) {
    setActiveListDrawer(null);
    setChatLog((prev) => [
      ...prev,
      {
        id: `usr_${Date.now()}`,
        from: 'user',
        content: row.title,
        quotedSender: activePhone?.display_phone_number || '+1 (555) 154-7992',
        quotedText: parentMsg?.content || parentMsg?.headerText,
        timestamp: getFormattedTime(),
      },
    ]);

    if (!sim.nodeId) return;
    const next = findNextNode(sim.nodeId, row.port, connections);
    if (next) {
      setIsTyping(true);
      setTimeout(() => processNode(next), 600);
    } else {
      setTimeout(() => {
        setChatLog((prev) => [
          ...prev,
          {
            id: `sys_${Date.now()}`,
            from: 'system',
            content: `No connected branch for menu row: "${row.title}". Connect this port in Flow Builder.`,
            timestamp: getFormattedTime(),
          },
        ]);
      }, 300);
    }
  }

  function handleSendInput() {
    if (!userInput.trim()) return;
    const text = userInput.trim();
    setUserInput('');

    setChatLog((prev) => [
      ...prev,
      {
        id: `usr_${Date.now()}`,
        from: 'user',
        content: text,
        timestamp: getFormattedTime(),
      },
    ]);

    const currentNode = getNode(sim.nodeId || '', nodes);

    // If currently handling form step
    if (currentNode?.type === 'form') {
      const fields = ((currentNode.data as Record<string, unknown>).fields as Array<{ id: string; label: string }>) || [];
      const currentField = fields[sim.formStep];
      const updatedAnswers = { ...sim.formAnswers, [currentField?.label || `field_${sim.formStep}`]: text };
      const nextStep = sim.formStep + 1;

      if (nextStep < fields.length) {
        setIsTyping(true);
        setTimeout(() => {
          setIsTyping(false);
          setChatLog((prev) => [
            ...prev,
            {
              id: `msg_${Date.now()}`,
              from: 'bot',
              content: `Step ${nextStep + 1}/${fields.length}: ${fields[nextStep].label}`,
              timestamp: getFormattedTime(),
              nodeId: currentNode.id,
              nodeType: 'form',
            },
          ]);
          setSim((s) => ({
            ...s,
            formStep: nextStep,
            formAnswers: updatedAnswers,
            inputPrompt: fields[nextStep].label,
          }));
        }, 500);
      } else {
        setIsTyping(true);
        setTimeout(() => {
          setIsTyping(false);
          setChatLog((prev) => [
            ...prev,
            {
              id: `sys_${Date.now()}`,
              from: 'system',
              content: 'Form submitted successfully ✓',
              timestamp: getFormattedTime(),
            },
          ]);
          setSim((s) => ({ ...s, pendingInput: false, formAnswers: updatedAnswers }));
          const next = findNextNode(currentNode.id, 'out', connections);
          if (next) {
            setIsTyping(true);
            setTimeout(() => processNode(next), 600);
          }
        }, 400);
      }
      return;
    }

    // Match any trigger node with this keyword
    const matchedTrigger = nodes.find((n) => {
      if (n.type !== 'trigger') return false;
      const kwList = (n.data as Record<string, unknown>)?.keywords as Array<{ text: string }> | undefined;
      return kwList?.some((k) => k.text.toLowerCase() === text.toLowerCase());
    });

    if (matchedTrigger) {
      setIsTyping(true);
      setTimeout(() => processNode(matchedTrigger.id), 500);
    } else if (sim.nodeId) {
      const next = findNextNode(sim.nodeId, 'out', connections);
      if (next) {
        setIsTyping(true);
        setTimeout(() => processNode(next), 500);
      } else {
        setIsTyping(true);
        setTimeout(() => {
          setIsTyping(false);
          setChatLog((prev) => [
            ...prev,
            {
              id: `msg_${Date.now()}`,
              from: 'bot',
              content: 'Thank you for your message. How else may I assist you today?',
              timestamp: getFormattedTime(),
            },
          ]);
        }, 600);
      }
    } else {
      const defaultTrigger = nodes.find((n) => n.type === 'trigger') || nodes[0];
      if (defaultTrigger) {
        setIsTyping(true);
        setTimeout(() => processNode(defaultTrigger.id), 500);
      }
    }
  }

  function reset() {
    setChatLog([]);
    setStarted(false);
    setIsTyping(false);
    setActiveListDrawer(null);
    setSim({
      nodeId: null,
      history: [],
      formStep: 0,
      formAnswers: {},
      pendingInput: false,
      inputPrompt: '',
      variables: {
        customer_name: 'Alex Johnson',
        order_id: '98421',
        order_status: 'Out for Delivery',
        phone_number: activePhone?.display_phone_number || '+1 (555) 154-7992',
      },
    });
  }

  return (
    <div className="space-y-3 animate-fade-in flex flex-col h-[calc(100vh-5.5rem)]">
      {/* Top Controls Bar */}
      <div className="flex items-center justify-between gap-4 shrink-0 px-1">
        <div>
          <h1 className="text-lg font-bold font-display tracking-tight text-foreground flex items-center gap-2">
            <MessageCircle size={20} className="text-[#25d366]" />
            <span>WhatsApp Flow Simulator</span>
          </h1>
          <div className="text-xs text-muted-foreground mt-0.5 flex items-center gap-2">
            <span>Flow:</span>
            <span className="font-semibold text-foreground font-display">{currentFlowName}</span>
            <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 font-mono">
              {nodes.length} nodes
            </Badge>
          </div>
        </div>

        {/* Quick Trigger Chips & Reset */}
        <div className="flex items-center gap-2">
          {triggerKeywords.length > 0 && (
            <div className="hidden md:flex items-center gap-1.5 bg-card/80 border border-border/70 rounded-xl px-2.5 py-1 shadow-2xs">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                <Zap size={11} className="text-amber-500" /> Quick Trigger:
              </span>
              <div className="flex items-center gap-1">
                {triggerKeywords.slice(0, 4).map((kw, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      if (!started) start(kw.nodeId);
                      else {
                        setUserInput(kw.text);
                        setTimeout(() => handleSendInput(), 50);
                      }
                    }}
                    className="px-2 py-0.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-mono font-semibold transition-all cursor-pointer"
                  >
                    "{kw.text}"
                  </button>
                ))}
              </div>
            </div>
          )}

          <Button variant="outline" size="sm" onClick={reset} className="rounded-xl h-8 text-xs gap-1.5 cursor-pointer">
            <RotateCcw size={12} />
            <span>Restart Chat</span>
          </Button>

          {!started && (
            <Button
              size="sm"
              onClick={() => start()}
              disabled={nodes.length === 0}
              className="rounded-xl h-8 text-xs bg-[#00a884] hover:bg-[#02906f] text-white gap-1.5 shadow-sm cursor-pointer"
            >
              <Play size={12} />
              <span>Start Bot</span>
            </Button>
          )}
        </div>
      </div>

      {/* Main Workspace Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1 min-h-0">
        {/* Left / Center: WhatsApp Web Full Chat Interface */}
        <div className="lg:col-span-8 flex flex-col min-h-0 h-full rounded-2xl border border-border/80 shadow-xl overflow-hidden relative bg-[#0b141a]">
          {/* Chat Stream with Authentic WhatsApp Doodle Wallpaper Pattern */}
          <div
            ref={chatContainerRef}
            onScroll={handleScroll}
            className="flex-1 overflow-y-auto p-4 space-y-3 relative"
            style={{
              backgroundColor: '#0b141a',
              backgroundImage:
                'radial-gradient(#1e2b33 0.75px, transparent 0.75px), radial-gradient(#1e2b33 0.75px, #0b141a 0.75px)',
              backgroundSize: '30px 30px',
              backgroundPosition: '0 0, 15px 15px',
            }}
          >
            {/* WhatsApp Date System Pill */}
            <div className="flex justify-center my-1 select-none">
              <span className="px-3 py-0.5 rounded-lg bg-[#182229] border border-slate-800/80 text-slate-400 text-[10px] font-semibold tracking-wider uppercase shadow-xs">
                TODAY
              </span>
            </div>

            {!started && chatLog.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full gap-3 text-center p-6 text-slate-300">
                <div className="w-12 h-12 rounded-2xl bg-[#00a884]/15 border border-[#00a884]/30 flex items-center justify-center text-[#25d366] shadow-sm">
                  <MessageSquare size={22} />
                </div>
                <div className="max-w-xs">
                  <p className="text-sm font-bold text-slate-100 font-display">WhatsApp Chat Simulator</p>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                    Click Start Bot or click any quick trigger keyword to begin live testing.
                  </p>
                </div>
                <Button
                  size="sm"
                  onClick={() => start()}
                  className="bg-[#00a884] hover:bg-[#02906f] text-white text-xs rounded-xl mt-1 cursor-pointer"
                >
                  <Play size={12} className="mr-1" /> Start Simulation
                </Button>
              </div>
            )}

            {/* Chat Messages */}
            {chatLog.map((msg) => {
              if (msg.from === 'system') {
                return (
                  <div key={msg.id} className="flex justify-center my-1.5 select-none">
                    <div className="px-2.5 py-1 rounded-md bg-[#182229]/95 border border-slate-700/40 text-amber-300/90 text-[10px] font-mono flex items-center gap-1.5 shadow-2xs max-w-[85%] text-center">
                      <Sparkles size={11} className="shrink-0 text-amber-400" />
                      <span>{msg.content}</span>
                    </div>
                  </div>
                );
              }

              if (msg.from === 'user') {
                return (
                  <div key={msg.id} className="flex justify-end animate-in fade-in slide-in-from-bottom-1 duration-150">
                    <div className="max-w-[75%] min-w-[140px] bg-[#005c4b] text-slate-100 rounded-xl rounded-tr-none px-3 py-2 shadow-md border border-emerald-600/30 text-xs leading-relaxed space-y-1">
                      {/* Quoted Message (if user clicked an option) */}
                      {msg.quotedText && (
                        <div className="p-1.5 rounded-lg bg-[#025142] border-l-3 border-[#25d366] text-[10px] text-slate-300/90 mb-1">
                          <div className="font-semibold text-[#25d366] text-[9px]">
                            {msg.quotedSender || '+1 (555) 154-7992'}
                          </div>
                          <div className="truncate text-slate-200">{msg.quotedText}</div>
                        </div>
                      )}

                      <p className="whitespace-pre-wrap break-words text-[13px] font-normal">{msg.content}</p>
                      <div className="flex items-center justify-end gap-1 text-[9px] text-emerald-200/70 font-mono select-none pt-0.5">
                        <span>{msg.timestamp}</span>
                        <CheckCheck size={13} className="text-[#53bdeb]" />
                      </div>
                    </div>
                  </div>
                );
              }

              // Incoming Bot Message Bubble (Exact match to WhatsApp Web in screenshot 2)
              return (
                <div key={msg.id} className="flex justify-start animate-in fade-in slide-in-from-bottom-1 duration-150">
                  <div className="max-w-[78%] min-w-[200px] bg-[#202c33] text-slate-100 rounded-xl rounded-tl-none shadow-md border border-slate-700/40 overflow-hidden text-xs leading-relaxed">
                    {/* Header */}
                    {msg.headerText && (
                      <div className="px-3 pt-2.5 pb-0.5 font-bold text-[13px] text-slate-100 font-display">
                        {msg.headerText}
                      </div>
                    )}

                    {/* Message Body */}
                    <div className="px-3 py-2 whitespace-pre-wrap break-words text-[13px] text-slate-200">
                      {msg.content}
                    </div>

                    {/* Footer & Timestamp */}
                    <div className="px-3 pb-2 flex items-center justify-between text-[10px] text-slate-400 select-none">
                      <span>{msg.footer || ''}</span>
                      <span className="text-[9px] text-slate-400 font-mono ml-auto">
                        {msg.timestamp}
                      </span>
                    </div>

                    {/* Interactive Buttons (Stacked below speech bubble like screenshot 2) */}
                    {msg.buttons && msg.buttons.length > 0 && (
                      <div className="border-t border-slate-700/60 divide-y divide-slate-700/60 bg-[#202c33]">
                        {msg.buttons.map((btn, idx) => {
                          const isLast = idx === msg.buttons!.length - 1;
                          return (
                            <button
                              key={btn.id}
                              type="button"
                              onClick={() => handleButtonClick(btn, msg)}
                              className={cn(
                                'w-full py-2.5 px-3 text-center font-semibold text-[12px] hover:bg-slate-700/40 active:bg-slate-700/70 transition-colors flex items-center justify-center gap-1.5 cursor-pointer',
                                isLast ? 'text-[#25d366]' : 'text-slate-200'
                              )}
                            >
                              {btn.actionType === 'url' && <ExternalLink size={12} className="text-slate-400" />}
                              {btn.actionType === 'phone' && <Phone size={12} className="text-slate-400" />}
                              <span className="truncate">{btn.title}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Interactive List Action Button (Exact match to screenshot 2: List icon + green text) */}
                    {msg.listRows && msg.listRows.length > 0 && (
                      <div className="border-t border-slate-700/60">
                        <button
                          type="button"
                          onClick={() =>
                            setActiveListDrawer(activeListDrawer === msg.id ? null : msg.id)
                          }
                          className="w-full py-2.5 px-3 text-center text-[#25d366] font-bold text-[12px] hover:bg-slate-700/40 active:bg-slate-700/70 transition-colors flex items-center justify-center gap-2 cursor-pointer bg-[#202c33]"
                        >
                          <List size={14} className="text-[#25d366]" />
                          <span className="truncate">{msg.listButtonText || 'Select Category'}</span>
                        </button>

                        {/* List Options Drawer */}
                        {activeListDrawer === msg.id && (
                          <div className="p-2 bg-[#111b21] border-t border-slate-700/50 space-y-1.5 animate-in slide-in-from-top-2 duration-150">
                            <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400 px-1">
                              Select an option:
                            </div>
                            {msg.listRows.map((row, idx) => (
                              <button
                                key={row.id}
                                type="button"
                                onClick={() => handleListRowClick(row, msg)}
                                className="w-full p-2 rounded-xl bg-[#202c33] hover:bg-slate-700/60 text-slate-200 text-left transition-all border border-slate-700/40 flex items-center justify-between gap-2 cursor-pointer group"
                              >
                                <div className="min-w-0">
                                  <div className="font-semibold text-slate-100 text-[12px] truncate flex items-center gap-1.5">
                                    <span className="text-[10px] text-[#25d366] font-mono">
                                      {idx + 1}.
                                    </span>
                                    <span className="group-hover:text-[#25d366] transition-colors">
                                      {row.title}
                                    </span>
                                  </div>
                                  {row.description && (
                                    <div className="text-[10px] text-slate-400 truncate pl-3 mt-0.5">
                                      {row.description}
                                    </div>
                                  )}
                                </div>
                                <ChevronRight size={12} className="text-slate-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {/* WhatsApp Typing Bubble Indicator */}
            {isTyping && (
              <div className="flex justify-start animate-in fade-in duration-150">
                <div className="bg-[#202c33] rounded-xl rounded-tl-none px-3.5 py-2.5 shadow-md border border-slate-700/50 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#25d366] animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#25d366] animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#25d366] animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            )}

            <div ref={chatBottomRef} />
          </div>

          {/* Floating Scroll to Bottom Button */}
          {showScrollBottom && (
            <button
              type="button"
              onClick={scrollToBottom}
              className="absolute bottom-16 right-5 w-8 h-8 rounded-full bg-[#202c33] hover:bg-[#2a3942] text-slate-300 flex items-center justify-center shadow-lg border border-slate-700/60 transition-all cursor-pointer"
            >
              <ChevronDown size={16} />
            </button>
          )}

          {/* Clean WhatsApp Web Input Bar (Matching screenshot 2) */}
          <div className="bg-[#202c33] px-3 py-2.5 flex items-center gap-2 border-t border-slate-700/60 shrink-0">
            <div className="flex items-center text-slate-400">
              <button type="button" className="p-1.5 hover:text-slate-200 transition-colors cursor-pointer">
                <Smile size={20} />
              </button>
              <button type="button" className="p-1.5 hover:text-slate-200 transition-colors cursor-pointer">
                <Paperclip size={19} />
              </button>
            </div>

            <input
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSendInput()}
              placeholder={sim.pendingInput ? sim.inputPrompt : 'Type a message'}
              className="flex-1 px-4 py-2.5 rounded-lg text-xs bg-[#2a3942] text-slate-100 placeholder:text-slate-400 outline-none focus:ring-1 focus:ring-[#00a884]"
            />

            {userInput.trim() ? (
              <button
                type="button"
                onClick={handleSendInput}
                className="w-9 h-9 rounded-full bg-[#00a884] hover:bg-[#02906f] text-white flex items-center justify-center shadow-md transition-all cursor-pointer shrink-0"
              >
                <Send size={15} className="ml-0.5" />
              </button>
            ) : (
              <button
                type="button"
                className="w-9 h-9 rounded-full bg-[#2a3942] text-slate-400 hover:text-slate-200 flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <Mic size={18} />
              </button>
            )}
          </div>
        </div>

        {/* Right: Flow Execution Inspector & Variable State */}
        <div className="lg:col-span-4 flex flex-col gap-3 min-h-0 h-full overflow-y-auto pr-1">
          {/* Active Flow Trace Card */}
          <div className="p-4 rounded-2xl border border-border bg-card/80 backdrop-blur-md shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-border/50 pb-2">
              <div className="flex items-center gap-1.5 font-bold font-display text-xs text-foreground">
                <Activity size={14} className="text-emerald-500" />
                <span>Execution Trace</span>
              </div>
              <Badge variant="outline" className="text-[9px] px-1.5 py-0 h-4 font-mono">
                {sim.history.length} step{sim.history.length === 1 ? '' : 's'}
              </Badge>
            </div>

            <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
              {sim.history.length === 0 ? (
                <p className="text-[11px] text-muted-foreground italic text-center py-4">
                  Run a simulation to trace active execution paths.
                </p>
              ) : (
                sim.history.map((nid, i) => {
                  const n = getNode(nid, nodes);
                  if (!n) return null;
                  const isCurrent = i === sim.history.length - 1;
                  const d = n.data as Record<string, unknown>;
                  const label = (d.label as string) || (d.name as string) || `${n.type} node`;

                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setSelectedTraceNodeId(n.id)}
                      className={cn(
                        'w-full flex items-center justify-between gap-2 p-2 rounded-xl border text-xs text-left transition-all cursor-pointer',
                        isCurrent
                          ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-400 font-semibold shadow-xs'
                          : selectedTraceNodeId === n.id
                          ? 'border-primary/50 bg-primary/10 text-foreground'
                          : 'border-border/50 bg-muted/20 text-muted-foreground hover:bg-muted/40'
                      )}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={cn(
                            'w-2 h-2 rounded-full shrink-0',
                            isCurrent ? 'bg-emerald-400 animate-pulse' : 'bg-muted-foreground/50'
                          )}
                        />
                        <span className="truncate">{label}</span>
                      </div>
                      <span className="text-[9px] font-mono opacity-60 shrink-0">#{i + 1}</span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Simulated Flow Variables */}
          <div className="p-4 rounded-2xl border border-border bg-card/80 backdrop-blur-md shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-border/50 pb-2">
              <div className="flex items-center gap-1.5 font-bold font-display text-xs text-foreground">
                <Database size={14} className="text-sky-500" />
                <span>Simulated Variables</span>
              </div>
              <Badge variant="outline" className="text-[9px] px-1.5 py-0 h-4 font-mono">
                {Object.keys(sim.variables).length}
              </Badge>
            </div>

            <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
              {Object.entries(sim.variables).map(([k, v]) => (
                <div
                  key={k}
                  className="p-2 rounded-xl bg-muted/30 border border-border/40 text-[11px] flex items-center justify-between gap-2"
                >
                  <span className="font-mono text-primary font-semibold">{`{{${k}}}`}</span>
                  <span className="text-muted-foreground truncate font-mono text-[10px]">{v}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Form Step Answers (if any) */}
          {Object.keys(sim.formAnswers).length > 0 && (
            <div className="p-4 rounded-2xl border border-border bg-card/80 backdrop-blur-md shadow-xs space-y-2">
              <div className="font-bold font-display text-xs text-foreground flex items-center gap-1.5">
                <Terminal size={14} className="text-amber-500" />
                <span>Form Submission Payload</span>
              </div>
              <div className="space-y-1 text-[11px]">
                {Object.entries(sim.formAnswers).map(([field, ans]) => (
                  <div key={field} className="flex justify-between gap-2 p-1.5 rounded-lg bg-muted/20">
                    <span className="text-muted-foreground font-semibold">{field}:</span>
                    <span className="text-foreground font-mono">{ans}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
