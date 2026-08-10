"use client";

import { useState } from "react";
import { HelpCircle, Send, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { TenantLayout } from "@/components/layout/TenantLayout";
import { toast } from "sonner";

export default function HelpPage() {
  const [type, setType] = useState("bug");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [preference, setPreference] = useState("whatsapp");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject || !description) { toast.error("Subject and description required"); return; }
    setSubmitted(true);
    toast.success("Support ticket created!");
  };

  return (
    <TenantLayout>
      <div className="mb-5">
        <h1 className="text-xl font-bold text-foreground">Get Help & Support</h1>
        <p className="text-sm text-muted-foreground">Report bugs or request new features from developer platform support.</p>
      </div>

      {submitted ? (
        <Card className="bg-card border-border p-8 rounded-xl text-center flex flex-col items-center justify-center space-y-3">
          <CheckCircle2 size={48} className="text-accent" />
          <h2 className="text-lg font-bold text-foreground">Ticket Received!</h2>
          <p className="text-sm text-muted-foreground max-w-xs">
            Our team will contact you via <strong className="text-foreground capitalize">{preference}</strong> shortly.
          </p>
          <Button variant="outline" onClick={() => { setSubmitted(false); setSubject(""); setDescription(""); }}>
            Submit Another Request
          </Button>
        </Card>
      ) : (
        <Card className="bg-card border-border p-5 rounded-xl">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label className="text-xs text-muted-foreground mb-1.5">Support Type</Label>
              <Select value={type} onValueChange={(val) => setType(val as string)}>
                <SelectTrigger className="bg-background border-border">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-card border-border">
                  <SelectItem value="bug">Report a Bug</SelectItem>
                  <SelectItem value="feature">Request a Feature</SelectItem>
                  <SelectItem value="account">Billing / Account Support</SelectItem>
                  <SelectItem value="other">Other Inquiry</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs text-muted-foreground mb-1.5">Subject</Label>
              <Input
                placeholder="Brief summary of the issue"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="bg-background border-border"
              />
            </div>

            <div>
              <Label className="text-xs text-muted-foreground mb-1.5">Description</Label>
              <Textarea
                placeholder="Describe your issue in detail…"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="bg-background border-border resize-none h-28"
              />
            </div>

            <div>
              <Label className="text-xs text-muted-foreground mb-1.5">Preferred Contact Method</Label>
              <Select value={preference} onValueChange={(val) => setPreference(val as string)}>
                <SelectTrigger className="bg-background border-border">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-card border-border">
                  <SelectItem value="whatsapp">WhatsApp Message</SelectItem>
                  <SelectItem value="email">Email</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button type="submit" className="w-full h-11 bg-primary font-semibold gap-2 mt-2">
              <Send size={16} />
              Submit Ticket
            </Button>
          </form>
        </Card>
      )}
    </TenantLayout>
  );
}
