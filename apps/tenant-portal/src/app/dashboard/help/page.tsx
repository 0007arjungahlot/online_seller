"use client";

import { useState } from "react";
import { HelpCircle, Send, CheckCircle2, Bug, Lightbulb, CreditCard, MessageCircle, Mail, BookOpen, ExternalLink, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { TenantLayout } from "@/components/layout/TenantLayout";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const TYPE_OPTS = [
  { value: "bug",     label: "Report a Bug",          icon: Bug,         cls: "bg-destructive/10 text-destructive border-destructive/20" },
  { value: "feature", label: "Request a Feature",      icon: Lightbulb,   cls: "bg-warning/10 text-warning border-warning/20" },
  { value: "account", label: "Billing / Account",       icon: CreditCard,  cls: "bg-blue-500/10 text-blue-500 border-blue-500/20" },
  { value: "other",   label: "Other Inquiry",           icon: HelpCircle,  cls: "bg-muted text-muted-foreground border-border" },
];

const FAQ = [
  { q: "How do I add a new product?", a: "Go to My Products → Add Product. Upload a photo, enter name, price, and category." },
  { q: "How are orders received?", a: "Orders come in via WhatsApp. Customers click your store link and checkout through WhatsApp chat." },
  { q: "Can I apply discounts to specific products?", a: "Yes — go to Discounts and create a product-level discount. You can also set sale prices per product." },
  { q: "What is the difference between Promo Codes and Discounts?", a: "Promo codes are entered by customers at checkout. Discounts auto-apply to all matching products in your catalog." },
];

export default function HelpPage() {
  const [type, setType] = useState("bug");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [preference, setPreference] = useState("whatsapp");
  const [submitted, setSubmitted] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const handleRefresh = () => { setRefreshing(true); setTimeout(() => setRefreshing(false), 1200); };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject || !description) { toast.error("Subject and description required"); return; }
    setSubmitted(true);
    toast.success("Support ticket created!", { description: "We'll get back to you shortly." });
  };

  const selectedType = TYPE_OPTS.find(t => t.value === type)!;

  return (
    <TenantLayout>
      {/* Header */}
      <div className="mb-6 animate-fade-in-up flex items-start justify-between gap-4">
        <div>
          <h1 className="text-[1.25rem] font-bold text-foreground font-display flex items-center gap-2"><HelpCircle size={20} className="text-primary" />Help &amp; Support</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Report issues, request features, or browse common questions.</p>
        </div>
        <button onClick={handleRefresh} disabled={refreshing}
          className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground bg-card border border-border rounded-lg px-3 py-2 transition-all hover:border-primary/40 cursor-pointer disabled:opacity-50 shrink-0"
          aria-label="Refresh help">
          <RefreshCw size={13} className={refreshing ? "animate-spin" : ""} />
          {refreshing ? "Refreshing…" : "Refresh"}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* Ticket Form */}
        <div className="lg:col-span-3 space-y-4 animate-fade-in-up animate-delay-100">
          <h2 className="text-sm font-semibold text-foreground font-display">Submit a Ticket</h2>

          {submitted ? (
            <Card className="bg-card border-accent/30 border-2 p-10 rounded-xl text-center flex flex-col items-center space-y-3">
              <CheckCircle2 size={48} className="text-accent" />
              <h2 className="text-lg font-bold text-foreground font-display">Ticket Received!</h2>
              <p className="text-sm text-muted-foreground max-w-xs">
                We'll contact you via <strong className="text-foreground capitalize">{preference === "whatsapp" ? "WhatsApp" : "Email"}</strong> shortly.
              </p>
              <Button variant="outline" className="mt-2" onClick={() => { setSubmitted(false); setSubject(""); setDescription(""); }}>
                Submit Another Request
              </Button>
            </Card>
          ) : (
            <Card className="bg-card border-border p-5 rounded-xl">
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Type selector as pills */}
                <div>
                  <Label className="text-xs text-muted-foreground mb-2 block">Support Type</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {TYPE_OPTS.map(t => {
                      const Icon = t.icon;
                      return (
                        <button key={t.value} type="button" onClick={() => setType(t.value)}
                          className={cn("flex items-center gap-2 rounded-xl border p-2.5 text-xs font-medium transition-all cursor-pointer",
                            type === t.value ? t.cls : "border-border text-muted-foreground hover:border-primary/30 hover:text-foreground bg-background")}>
                          <Icon size={14} className="shrink-0" />{t.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <Label className="text-xs text-muted-foreground mb-1.5 block">Subject</Label>
                  <Input placeholder="Brief summary of your request" value={subject} onChange={e => setSubject(e.target.value)} className="bg-background border-border" />
                </div>

                <div>
                  <Label className="text-xs text-muted-foreground mb-1.5 block">Description</Label>
                  <Textarea placeholder="Describe in detail — steps to reproduce (for bugs), or what you'd like to see (for features)…"
                    value={description} onChange={e => setDescription(e.target.value)}
                    className="bg-background border-border resize-none h-28" />
                </div>

                <div>
                  <Label className="text-xs text-muted-foreground mb-2 block">Preferred Contact Method</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {[{ v: "whatsapp", label: "WhatsApp", icon: MessageCircle }, { v: "email", label: "Email", icon: Mail }].map(opt => {
                      const Icon = opt.icon;
                      return (
                        <button key={opt.v} type="button" onClick={() => setPreference(opt.v)}
                          className={cn("flex items-center gap-2 rounded-xl border p-2.5 text-xs font-medium transition-all cursor-pointer",
                            preference === opt.v ? "bg-primary/10 border-primary/20 text-primary" : "border-border text-muted-foreground hover:border-primary/30 bg-background")}>
                          <Icon size={14} />{opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <Button type="submit" className="w-full h-11 bg-primary font-semibold gap-2 mt-2">
                  <Send size={15} />Submit Ticket
                </Button>
              </form>
            </Card>
          )}
        </div>

        {/* FAQ sidebar */}
        <div className="lg:col-span-2 space-y-3 animate-fade-in-up animate-delay-150">
          <h2 className="text-sm font-semibold text-foreground font-display flex items-center gap-2"><BookOpen size={14} />Frequently Asked</h2>
          {FAQ.map((item, i) => (
            <div key={i} className="bg-card border border-border rounded-xl overflow-hidden">
              <button type="button" onClick={() => setOpenFaq(openFaq === i ? null : i)}
                className="w-full flex items-start justify-between gap-2 p-4 text-left cursor-pointer hover:bg-muted/30 transition-colors">
                <span className="text-xs font-semibold text-foreground">{item.q}</span>
                <span className={cn("shrink-0 text-muted-foreground transition-transform duration-200", openFaq === i && "rotate-180")}>▾</span>
              </button>
              {openFaq === i && (
                <div className="px-4 pb-4">
                  <p className="text-xs text-muted-foreground leading-relaxed">{item.a}</p>
                </div>
              )}
            </div>
          ))}
          <a href="#" className="flex items-center gap-1.5 text-xs text-primary hover:underline font-medium mt-2">
            <ExternalLink size={11} />View full documentation
          </a>
        </div>
      </div>
    </TenantLayout>
  );
}
