"use client";

import { Coins, TrendingUp, ChevronRight } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { StoreLayout } from "@/components/layout/StoreLayout";
import { mockCreditTransactions, CREDITS_PER_DISCOUNT, DISCOUNT_VALUE_PER_MILESTONE, creditsToRupees, creditsUntilNextMilestone } from "@open-seller/shared";

const MOCK_BALANCE = 320;
const rupeesValue = creditsToRupees(MOCK_BALANCE);
const creditsLeft = creditsUntilNextMilestone(MOCK_BALANCE);
const progressPct = ((MOCK_BALANCE % CREDITS_PER_DISCOUNT) / CREDITS_PER_DISCOUNT) * 100;

export default function WalletPage() {
  return (
    <StoreLayout>
      <div className="px-4 pt-4 pb-6 space-y-5">
        <h1 className="text-xl font-bold text-foreground">My Wallet</h1>

        {/* Balance card */}
        <div className="bg-gradient-to-br from-primary to-primary/80 rounded-2xl p-5 text-primary-foreground shadow-[0_8px_30px_rgba(0,0,0,0.15)]">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest opacity-80">Credits Balance</p>
              <div className="flex items-baseline gap-2 mt-1">
                <Coins size={20} className="opacity-80 self-center" />
                <span className="text-4xl font-bold">{MOCK_BALANCE}</span>
                <span className="text-sm opacity-70">credits</span>
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs opacity-70">Worth</p>
              <p className="text-2xl font-bold">₹{rupeesValue}</p>
              <p className="text-xs opacity-70">discount</p>
            </div>
          </div>

          {/* Progress to next milestone */}
          <div className="mt-4">
            <div className="flex justify-between text-xs opacity-80 mb-1.5">
              <span>Progress to next ₹{DISCOUNT_VALUE_PER_MILESTONE} reward</span>
              <span>{creditsLeft} credits to go</span>
            </div>
            <div className="w-full h-2 bg-white/20 rounded-full overflow-hidden">
              <div
                className="h-full bg-white rounded-full transition-all duration-500"
                style={{ width: `${progressPct}%` }}
                role="progressbar"
                aria-valuenow={progressPct}
                aria-valuemin={0}
                aria-valuemax={100}
              />
            </div>
          </div>
        </div>

        {/* How credits work */}
        <div className="bg-card rounded-xl border border-border p-4">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp size={16} className="text-primary" />
            <h2 className="text-sm font-semibold text-foreground">How Credits Work</h2>
          </div>
          <ul className="space-y-2 text-xs text-muted-foreground">
            <li className="flex items-start gap-2">
              <span className="text-primary mt-0.5">●</span>
              Earn credits on every purchase (amount varies by product)
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary mt-0.5">●</span>
              Every <strong className="text-foreground">160 credits = ₹10 off</strong> your next order
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary mt-0.5">●</span>
              Redeem credits at checkout with the toggle switch
            </li>
          </ul>
        </div>

        {/* Transaction ledger */}
        <div>
          <h2 className="text-sm font-semibold text-foreground mb-3">Recent Transactions</h2>
          <div className="space-y-2">
            {mockCreditTransactions.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No transactions yet.</p>
            ) : (
              mockCreditTransactions.map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between bg-card rounded-xl border border-border px-4 py-3"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center ${
                        tx.event === "earned" ? "bg-accent/10" : "bg-warning/10"
                      }`}
                    >
                      <Coins size={16} className={tx.event === "earned" ? "text-accent" : "text-warning"} />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground capitalize">{tx.event}</p>
                      {tx.referenceOrderId && (
                        <p className="text-xs text-muted-foreground">#{tx.referenceOrderId}</p>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <p
                      className={`text-sm font-bold ${
                        tx.event === "earned" ? "text-accent" : "text-warning"
                      }`}
                    >
                      {tx.event === "earned" ? "+" : "-"}
                      {tx.amount}
                    </p>
                    <p className="text-xs text-muted-foreground">{tx.date}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </StoreLayout>
  );
}
