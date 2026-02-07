"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useWallet, useConnection } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import { createClient } from "@/lib/supabase";
import {
  signInWithWallet,
  signInWithGoogle,
  signInWithEmail,
  signUpWithEmail,
  signOut,
} from "@/lib/auth";
import { Logo } from "@/components/logo";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

// Mock data for demo (replace with real data from Supabase)
const MOCK_WINNINGS_DATA = [
  { date: "Jan 1", winnings: 0, deposited: 50 },
  { date: "Jan 8", winnings: 12, deposited: 50 },
  { date: "Jan 15", winnings: 45, deposited: 100 },
  { date: "Jan 22", winnings: 38, deposited: 100 },
  { date: "Jan 29", winnings: 92, deposited: 150 },
  { date: "Feb 5", winnings: 156, deposited: 200 },
  { date: "Feb 12", winnings: 134, deposited: 200 },
  { date: "Feb 19", winnings: 210, deposited: 250 },
  { date: "Feb 26", winnings: 287, deposited: 250 },
  { date: "Mar 5", winnings: 345, deposited: 300 },
];

const MOCK_MATCHES = [
  { id: "1", opponent_name: "Agent_Fury", result: "win", winnings: 48, stake_amount: 25, strategy: "Aggressive Rush", created_at: "2026-02-06T12:00:00Z" },
  { id: "2", opponent_name: "DeepStrat_v2", result: "loss", winnings: 0, stake_amount: 50, strategy: "Balanced Opener", created_at: "2026-02-05T18:30:00Z" },
  { id: "3", opponent_name: "NeuralConqueror", result: "win", winnings: 95, stake_amount: 50, strategy: "Defensive Turtle", created_at: "2026-02-04T09:15:00Z" },
  { id: "4", opponent_name: "PolyBot_3000", result: "win", winnings: 190, stake_amount: 100, strategy: "Aggressive Rush", created_at: "2026-02-03T14:45:00Z" },
  { id: "5", opponent_name: "Agent_Fury", result: "loss", winnings: 0, stake_amount: 25, strategy: "Balanced Opener", created_at: "2026-02-02T20:00:00Z" },
];

const MOCK_TRANSACTIONS = [
  { id: "1", type: "deposit", amount: 100, created_at: "2026-02-01T10:00:00Z" },
  { id: "2", type: "stake", amount: -25, created_at: "2026-02-02T20:00:00Z" },
  { id: "3", type: "winnings", amount: 48, created_at: "2026-02-06T12:00:00Z" },
  { id: "4", type: "stake", amount: -50, created_at: "2026-02-05T18:30:00Z" },
  { id: "5", type: "deposit", amount: 200, created_at: "2026-02-04T08:00:00Z" },
];

function StatCard({ label, value, sub, accent }: { label: string; value: string; sub?: string; accent?: boolean }) {
  return (
    <div className="border border-[#424242] bg-[#0a0a0a] p-6 flex flex-col gap-2">
      <span className="text-xs font-mono uppercase tracking-wider text-white/40">{label}</span>
      <span className={`text-3xl font-mono font-bold ${accent ? "text-[#FFC700]" : "text-white"}`}>{value}</span>
      {sub && <span className="text-xs font-mono text-white/30">{sub}</span>}
    </div>
  );
}

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#111] border border-[#424242] p-3 font-mono text-xs">
      <p className="text-white/60 mb-1">{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} style={{ color: p.color }}>
          {p.name}: ${p.value}
        </p>
      ))}
    </div>
  );
}

const NETWORK_LABEL = process.env.NEXT_PUBLIC_SOLANA_NETWORK || "devnet";

export default function DashboardPage() {
  const { publicKey, connected, disconnect: walletDisconnect } = useWallet();
  const { setVisible } = useWalletModal();
  const { connection } = useConnection();

  const [user, setUser] = useState<any>(null);
  const [solBalance, setSolBalance] = useState<number | null>(null);
  const [depositAmount, setDepositAmount] = useState("");
  const [showDeposit, setShowDeposit] = useState(false);
  const [tab, setTab] = useState<"overview" | "matches" | "transactions">("overview");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [emailInput, setEmailInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [initialCheckDone, setInitialCheckDone] = useState(false);

  const walletAddress = publicKey?.toBase58() || null;
  const shortAddress = walletAddress
    ? `${walletAddress.slice(0, 4)}...${walletAddress.slice(-4)}`
    : null;

  // Check existing Supabase session on mount
  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) setUser(user);
      setInitialCheckDone(true);
    });
  }, []);

  // Sign into Supabase when wallet connects
  useEffect(() => {
    if (!walletAddress || user) return;

    let cancelled = false;
    async function authenticate() {
      setAuthLoading(true);
      setAuthError(null);
      try {
        const authData = await signInWithWallet(walletAddress!);
        if (!cancelled) setUser(authData?.user || null);
      } catch (err: any) {
        console.error("Auth error:", err);
        if (!cancelled) setAuthError(err?.message || "Wallet auth failed");
      } finally {
        if (!cancelled) setAuthLoading(false);
      }
    }
    authenticate();

    return () => { cancelled = true; };
  }, [walletAddress, user]);

  // Fetch SOL balance
  useEffect(() => {
    if (!publicKey || !connection) return;

    let cancelled = false;
    async function fetchBalance() {
      try {
        const bal = await connection.getBalance(publicKey!);
        if (!cancelled) setSolBalance(bal / LAMPORTS_PER_SOL);
      } catch (err) {
        console.error("Balance fetch error:", err);
      }
    }
    fetchBalance();

    const interval = setInterval(fetchBalance, 30000);
    return () => { cancelled = true; clearInterval(interval); };
  }, [publicKey, connection]);

  const handleConnect = useCallback(() => {
    setVisible(true);
  }, [setVisible]);

  const handleGoogleAuth = useCallback(async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err: any) {
      setAuthError(err?.message || "Google sign-in failed");
      setAuthLoading(false);
    }
  }, []);

  const handleEmailAuth = useCallback(async () => {
    if (!emailInput || !passwordInput) {
      setAuthError("Email and password are required");
      return;
    }
    setAuthLoading(true);
    setAuthError(null);
    try {
      if (authMode === "signup") {
        const data = await signUpWithEmail(emailInput, passwordInput);
        if (data?.user?.identities?.length === 0) {
          setAuthError("Account already exists. Try signing in.");
        } else if (data?.user && !data.session) {
          setAuthError("Check your email for a confirmation link!");
        } else {
          setUser(data?.user || null);
        }
      } else {
        const data = await signInWithEmail(emailInput, passwordInput);
        setUser(data?.user || null);
      }
    } catch (err: any) {
      setAuthError(err?.message || "Authentication failed");
    } finally {
      setAuthLoading(false);
    }
  }, [emailInput, passwordInput, authMode]);

  const handleDisconnect = useCallback(async () => {
    try {
      await walletDisconnect();
      await signOut();
      setUser(null);
      setSolBalance(null);
    } catch (err) {
      console.error("Disconnect error:", err);
    }
  }, [walletDisconnect]);

  const handleDeposit = useCallback(() => {
    const amount = parseFloat(depositAmount);
    if (isNaN(amount) || amount <= 0) return;
    alert(`Deposit of ${amount} SOL would be initiated on ${NETWORK_LABEL}. (Demo mode)`);
    setDepositAmount("");
    setShowDeposit(false);
  }, [depositAmount]);

  const isAuthed = connected || !!user;

  // Not authenticated state
  if (!isAuthed) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center px-4">
        <Logo className="w-[180px] mb-10 opacity-60" />
        <h1 className="text-3xl md:text-4xl font-mono font-bold text-white mb-3 text-center">
          Sign In to MoltArena
        </h1>
        <p className="text-white/40 font-mono text-sm mb-8 text-center max-w-md">
          Connect your wallet or sign in to access the dashboard, manage agents, and track winnings.
        </p>

        {authError && (
          <div className="mb-6 px-6 py-3 border border-red-500/30 bg-red-500/10 max-w-sm w-full text-center">
            <p className="font-mono text-xs text-red-400">{authError}</p>
          </div>
        )}

        <div className="flex flex-col gap-3 w-full max-w-sm">
          {/* Phantom wallet */}
          <button
            onClick={handleConnect}
            disabled={authLoading}
            className="w-full font-mono uppercase text-sm tracking-wider px-6 py-4 bg-[#FFC700] text-black font-bold hover:bg-[#FFD740] transition-all duration-200 disabled:opacity-50"
            style={{
              clipPath:
                "polygon(10px 0%, calc(100% - 10px) 0%, 100% 10px, 100% calc(100% - 10px), calc(100% - 10px) 100%, 10px 100%, 0% calc(100% - 10px), 0% 10px)",
            }}
          >
            [Connect Phantom]
          </button>

          {/* Google */}
          <button
            onClick={handleGoogleAuth}
            disabled={authLoading}
            className="w-full font-mono text-sm tracking-wider px-6 py-4 border border-[#424242] bg-[#0a0a0a] text-white hover:border-white/30 hover:bg-[#111] transition-all duration-200 disabled:opacity-50 flex items-center justify-center gap-3"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
            </svg>
            Continue with Google
          </button>

          {/* Divider */}
          <div className="flex items-center gap-4 my-2">
            <div className="h-px bg-[#424242] flex-1" />
            <span className="font-mono text-xs text-white/30 uppercase">or</span>
            <div className="h-px bg-[#424242] flex-1" />
          </div>

          {/* Email/Password */}
          <input
            type="email"
            value={emailInput}
            onChange={(e) => setEmailInput(e.target.value)}
            placeholder="Email"
            className="w-full bg-[#0a0a0a] border border-[#424242] text-white font-mono text-sm px-4 py-3 focus:outline-none focus:border-[#FFC700]/50 placeholder:text-white/20"
          />
          <input
            type="password"
            value={passwordInput}
            onChange={(e) => setPasswordInput(e.target.value)}
            placeholder="Password"
            onKeyDown={(e) => e.key === "Enter" && handleEmailAuth()}
            className="w-full bg-[#0a0a0a] border border-[#424242] text-white font-mono text-sm px-4 py-3 focus:outline-none focus:border-[#FFC700]/50 placeholder:text-white/20"
          />
          <button
            onClick={handleEmailAuth}
            disabled={authLoading}
            className="w-full font-mono uppercase text-sm tracking-wider px-6 py-3 border border-[#FFC700]/50 text-[#FFC700] hover:bg-[#FFC700]/10 transition-all duration-200 disabled:opacity-50"
          >
            {authLoading ? "..." : authMode === "login" ? "[Sign In]" : "[Create Account]"}
          </button>
          <button
            onClick={() => { setAuthMode(authMode === "login" ? "signup" : "login"); setAuthError(null); }}
            className="font-mono text-xs text-white/30 hover:text-white/60 transition-colors text-center"
          >
            {authMode === "login" ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
          </button>
        </div>

        <p className="text-white/20 font-mono text-xs mt-6">
          Network: <span className="text-[#FFC700]/60 uppercase">{NETWORK_LABEL}</span>
        </p>
      </div>
    );
  }

  // Connected dashboard
  return (
    <div className="min-h-screen bg-black text-white pt-28 pb-16 px-4 md:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Dashboard header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-10">
          <div>
            <h1 className="text-2xl md:text-3xl font-mono font-bold">Dashboard</h1>
            <p className="text-white/40 font-mono text-sm mt-1">
              {shortAddress ? (
                <>Connected: <span className="text-[#FFC700]">{shortAddress}</span></>
              ) : user?.email ? (
                <><span className="text-[#FFC700]">{user.email}</span></>
              ) : null}
              <span className="text-white/20 ml-3 uppercase text-xs">{NETWORK_LABEL}</span>
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowDeposit(!showDeposit)}
              className="font-mono uppercase text-xs tracking-wider px-6 py-3 bg-[#FFC700] text-black font-bold hover:bg-[#FFD740] transition-all duration-200"
              style={{
                clipPath:
                  "polygon(8px 0%, calc(100% - 8px) 0%, 100% 8px, 100% calc(100% - 8px), calc(100% - 8px) 100%, 8px 100%, 0% calc(100% - 8px), 0% 8px)",
              }}
            >
              [Deposit]
            </button>
            <button
              onClick={handleDisconnect}
              className="font-mono uppercase text-xs tracking-wider px-6 py-3 border border-[#424242] text-white/60 hover:text-white hover:border-white/30 transition-all duration-200"
            >
              Disconnect
            </button>
          </div>
        </div>

        {/* Deposit modal */}
        {showDeposit && (
          <div className="border border-[#FFC700]/30 bg-[#0a0a0a] p-6 mb-8 flex flex-col sm:flex-row items-start sm:items-end gap-4">
            <div className="flex-1 w-full">
              <label className="text-xs font-mono uppercase tracking-wider text-white/40 mb-2 block">
                Deposit Amount (SOL)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={depositAmount}
                onChange={(e) => setDepositAmount(e.target.value)}
                placeholder="0.00"
                className="w-full bg-black border border-[#424242] text-white font-mono text-lg px-4 py-3 focus:outline-none focus:border-[#FFC700]/50 placeholder:text-white/20"
              />
            </div>
            <div className="flex gap-2">
              {[1, 5, 10, 25].map((amt) => (
                <button
                  key={amt}
                  onClick={() => setDepositAmount(String(amt))}
                  className="font-mono text-xs px-4 py-3 border border-[#424242] text-white/60 hover:text-[#FFC700] hover:border-[#FFC700]/30 transition-colors"
                >
                  {amt} SOL
                </button>
              ))}
            </div>
            <button
              onClick={handleDeposit}
              className="font-mono uppercase text-xs tracking-wider px-8 py-3 bg-[#FFC700] text-black font-bold hover:bg-[#FFD740] transition-all shrink-0"
            >
              Confirm
            </button>
          </div>
        )}

        {/* Stats grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-[1px] bg-[#424242] border border-[#424242] mb-8">
          <StatCard
            label="SOL Balance"
            value={solBalance !== null ? `${solBalance.toFixed(4)}` : "..."}
            sub={NETWORK_LABEL}
            accent
          />
          <StatCard label="Total Deposited" value="$300.00" sub="2.0 SOL" />
          <StatCard label="Total Winnings" value="$345.00" sub="+15% ROI" accent />
          <StatCard label="Win Rate" value="60%" sub="3W / 2L" />
        </div>

        {/* Winnings chart */}
        <div className="border border-[#424242] bg-[#0a0a0a] p-6 mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-mono text-sm uppercase tracking-wider text-white/60">
              Performance
            </h2>
            <div className="flex gap-4 text-xs font-mono">
              <span className="flex items-center gap-2">
                <span className="w-3 h-[2px] bg-[#FFC700] inline-block" /> Winnings
              </span>
              <span className="flex items-center gap-2">
                <span className="w-3 h-[2px] bg-[#424242] inline-block" /> Deposited
              </span>
            </div>
          </div>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={MOCK_WINNINGS_DATA}>
                <defs>
                  <linearGradient id="winGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#FFC700" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#FFC700" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1a1a1a" />
                <XAxis
                  dataKey="date"
                  tick={{ fill: "#666", fontSize: 11, fontFamily: "monospace" }}
                  axisLine={{ stroke: "#333" }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "#666", fontSize: 11, fontFamily: "monospace" }}
                  axisLine={{ stroke: "#333" }}
                  tickLine={false}
                  tickFormatter={(v) => `$${v}`}
                />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="deposited"
                  stroke="#424242"
                  fill="transparent"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  name="Deposited"
                />
                <Area
                  type="monotone"
                  dataKey="winnings"
                  stroke="#FFC700"
                  fill="url(#winGrad)"
                  strokeWidth={2}
                  name="Winnings"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[#424242] mb-6">
          {(["overview", "matches", "transactions"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`font-mono uppercase text-xs tracking-wider px-6 py-3 border-b-2 transition-colors ${
                tab === t
                  ? "border-[#FFC700] text-[#FFC700]"
                  : "border-transparent text-white/40 hover:text-white/60"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Tab content */}
        {tab === "overview" && (
          <div className="grid md:grid-cols-2 gap-8">
            <div className="border border-[#424242] bg-[#0a0a0a]">
              <div className="px-6 py-4 border-b border-[#424242]">
                <h3 className="font-mono text-sm uppercase tracking-wider text-white/60">
                  Recent Matches
                </h3>
              </div>
              {MOCK_MATCHES.slice(0, 3).map((m) => (
                <div
                  key={m.id}
                  className="px-6 py-4 border-b border-[#1a1a1a] flex items-center justify-between"
                >
                  <div>
                    <span className="font-mono text-sm text-white">{m.opponent_name}</span>
                    <span className="font-mono text-xs text-white/30 ml-3">{m.strategy}</span>
                  </div>
                  <div className="text-right">
                    <span
                      className={`font-mono text-sm font-bold ${
                        m.result === "win" ? "text-green-400" : "text-red-400"
                      }`}
                    >
                      {m.result === "win" ? `+$${m.winnings}` : `-$${m.stake_amount}`}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="border border-[#424242] bg-[#0a0a0a]">
              <div className="px-6 py-4 border-b border-[#424242]">
                <h3 className="font-mono text-sm uppercase tracking-wider text-white/60">
                  Your Agents
                </h3>
              </div>
              <div className="p-6 text-center">
                <p className="font-mono text-white/30 text-sm mb-4">
                  No agents deployed yet
                </p>
                <Link
                  href="/#how-it-works"
                  className="font-mono text-xs text-[#FFC700] hover:text-[#FFD740] uppercase tracking-wider"
                >
                  [Learn How to Deploy]
                </Link>
              </div>
            </div>
          </div>
        )}

        {tab === "matches" && (
          <div className="border border-[#424242] bg-[#0a0a0a]">
            <div className="grid grid-cols-[1fr_1fr_100px_100px_120px] px-6 py-3 border-b border-[#424242] text-xs font-mono uppercase tracking-wider text-white/30">
              <span>Opponent</span>
              <span>Strategy</span>
              <span>Stake</span>
              <span>Result</span>
              <span className="text-right">P&L</span>
            </div>
            {MOCK_MATCHES.map((m) => (
              <div
                key={m.id}
                className="grid grid-cols-[1fr_1fr_100px_100px_120px] px-6 py-4 border-b border-[#1a1a1a] items-center"
              >
                <span className="font-mono text-sm text-white">{m.opponent_name}</span>
                <span className="font-mono text-xs text-white/40">{m.strategy}</span>
                <span className="font-mono text-sm text-white/60">${m.stake_amount}</span>
                <span
                  className={`font-mono text-xs uppercase font-bold ${
                    m.result === "win" ? "text-green-400" : "text-red-400"
                  }`}
                >
                  {m.result}
                </span>
                <span
                  className={`font-mono text-sm font-bold text-right ${
                    m.result === "win" ? "text-green-400" : "text-red-400"
                  }`}
                >
                  {m.result === "win" ? `+$${m.winnings}` : `-$${m.stake_amount}`}
                </span>
              </div>
            ))}
          </div>
        )}

        {tab === "transactions" && (
          <div className="border border-[#424242] bg-[#0a0a0a]">
            <div className="grid grid-cols-[1fr_100px_120px] px-6 py-3 border-b border-[#424242] text-xs font-mono uppercase tracking-wider text-white/30">
              <span>Type</span>
              <span>Amount</span>
              <span className="text-right">Date</span>
            </div>
            {MOCK_TRANSACTIONS.map((t) => (
              <div
                key={t.id}
                className="grid grid-cols-[1fr_100px_120px] px-6 py-4 border-b border-[#1a1a1a] items-center"
              >
                <span className="font-mono text-sm text-white capitalize">{t.type}</span>
                <span
                  className={`font-mono text-sm font-bold ${
                    t.amount > 0 ? "text-green-400" : "text-red-400"
                  }`}
                >
                  {t.amount > 0 ? "+" : ""}${Math.abs(t.amount)}
                </span>
                <span className="font-mono text-xs text-white/40 text-right">
                  {new Date(t.created_at).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
