"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useWallet, useConnection } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import { createClient } from "@/lib/supabase";
import {
  linkWallet,
  signInWithEmail,
  signUpWithEmail,
  signOut,
  getProfileData,
  updateProfile,
  getMatches,
  getTransactions,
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

// ─── Helper components ───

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
          {p.name}: {p.value} SOL
        </p>
      ))}
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="p-12 text-center">
      <p className="font-mono text-white/30 text-sm">{message}</p>
    </div>
  );
}

// Build cumulative chart data from transactions
function buildChartData(txs: any[]) {
  if (!txs.length) return [];

  // Sort oldest first
  const sorted = [...txs].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

  // Group by week
  const weeks: Record<string, { deposited: number; winnings: number }> = {};
  let cumDeposited = 0;
  let cumWinnings = 0;

  for (const tx of sorted) {
    const d = new Date(tx.created_at);
    const weekStart = new Date(d);
    weekStart.setDate(d.getDate() - d.getDay());
    const key = weekStart.toISOString().slice(0, 10);

    if (!weeks[key]) weeks[key] = { deposited: cumDeposited, winnings: cumWinnings };

    const amount = Number(tx.amount) || 0;
    if (tx.type === "deposit") cumDeposited += amount;
    else if (tx.type === "winnings") cumWinnings += amount;

    weeks[key] = { deposited: cumDeposited, winnings: cumWinnings };
  }

  return Object.entries(weeks).map(([date, vals]) => ({
    date: new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    deposited: Number(vals.deposited.toFixed(4)),
    winnings: Number(vals.winnings.toFixed(4)),
  }));
}

const NETWORK_LABEL = process.env.NEXT_PUBLIC_SOLANA_NETWORK || "devnet";

// ─── Main component ───

export default function DashboardPage() {
  const { publicKey, connected, disconnect: walletDisconnect } = useWallet();
  const { setVisible } = useWalletModal();
  const { connection } = useConnection();

  // Auth state
  const [user, setUser] = useState<any>(null);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [emailInput, setEmailInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");

  // Profile / onboarding
  const [profile, setProfile] = useState<any>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [displayNameInput, setDisplayNameInput] = useState("");
  const [onboardingSaving, setOnboardingSaving] = useState(false);

  // Dashboard data
  const [matches, setMatches] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [solBalance, setSolBalance] = useState<number | null>(null);
  const [depositAmount, setDepositAmount] = useState("");
  const [showDeposit, setShowDeposit] = useState(false);
  const [tab, setTab] = useState<"overview" | "matches" | "transactions">("overview");

  const walletAddress = publicKey?.toBase58() || null;
  const shortAddress = walletAddress
    ? `${walletAddress.slice(0, 4)}...${walletAddress.slice(-4)}`
    : null;

  // ─── Auth effects ───

  // Check existing session on mount (must complete before wallet auth fires)
  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) setUser(user);
    }).finally(() => {
      setSessionChecked(true);
    });
  }, []);

  // Link wallet to profile when Phantom connects (user already authed)
  const [walletLinking, setWalletLinking] = useState(false);
  useEffect(() => {
    if (!user || !walletAddress || !profile) return;
    if (profile.wallet_address === walletAddress) return;
    let cancelled = false;
    async function link() {
      setWalletLinking(true);
      try {
        const updated = await linkWallet(walletAddress!);
        if (!cancelled) setProfile(updated);
      } catch (err) {
        console.error("Wallet link error:", err);
      } finally {
        if (!cancelled) setWalletLinking(false);
      }
    }
    link();
    return () => { cancelled = true; };
  }, [user, walletAddress, profile]);

  // Fetch profile when user is set
  useEffect(() => {
    if (!user) { setProfile(null); return; }
    let cancelled = false;
    async function load() {
      setProfileLoading(true);
      try {
        const p = await getProfileData();
        if (!cancelled) setProfile(p);
      } catch (err) {
        console.error("Profile fetch error:", err);
      } finally {
        if (!cancelled) setProfileLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [user]);

  // Fetch dashboard data when profile is loaded and has display_name
  useEffect(() => {
    if (!profile?.display_name) return;
    let cancelled = false;
    async function loadData() {
      setDataLoading(true);
      try {
        const [m, t] = await Promise.all([getMatches(), getTransactions()]);
        if (!cancelled) {
          setMatches(m);
          setTransactions(t);
        }
      } catch (err) {
        console.error("Data fetch error:", err);
      } finally {
        if (!cancelled) setDataLoading(false);
      }
    }
    loadData();
    return () => { cancelled = true; };
  }, [profile?.display_name]);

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

  // ─── Handlers ───

  const handleConnectWallet = useCallback(() => {
    setVisible(true);
  }, [setVisible]);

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
      const msg = err?.message || "Authentication failed";
      if (msg.toLowerCase().includes("rate limit")) {
        setAuthError("Too many attempts. Please wait a minute and try again.");
      } else {
        setAuthError(msg);
      }
    } finally {
      setAuthLoading(false);
    }
  }, [emailInput, passwordInput, authMode]);

  const handleOnboardingSubmit = useCallback(async () => {
    if (!displayNameInput.trim()) return;
    setOnboardingSaving(true);
    try {
      const updated = await updateProfile(displayNameInput.trim());
      setProfile(updated);
    } catch (err: any) {
      console.error("Onboarding error:", err);
    } finally {
      setOnboardingSaving(false);
    }
  }, [displayNameInput]);

  const handleDisconnect = useCallback(async () => {
    try {
      await walletDisconnect();
      await signOut();
      setUser(null);
      setProfile(null);
      setSolBalance(null);
      setMatches([]);
      setTransactions([]);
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

  const isAuthed = !!user;

  // ─── Wait for session check before rendering auth screen ───

  if (!sessionChecked) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <p className="font-mono text-white/40 text-sm">Loading...</p>
      </div>
    );
  }

  // ─── STATE A: Not authenticated ───

  if (!isAuthed) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center px-4">
        <Logo className="w-[180px] mb-10 opacity-60" />
        <h1 className="text-3xl md:text-4xl font-mono font-bold text-white mb-3 text-center">
          Sign In to MoltArena
        </h1>
        <p className="text-white/40 font-mono text-sm mb-8 text-center max-w-md">
          Sign in to access the dashboard, manage agents, and track winnings.
        </p>

        {authError && (
          <div className="mb-6 px-6 py-3 border border-red-500/30 bg-red-500/10 max-w-sm w-full text-center">
            <p className="font-mono text-xs text-red-400">{authError}</p>
          </div>
        )}

        <div className="flex flex-col gap-3 w-full max-w-sm">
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

  // ─── Loading profile ───

  if (profileLoading || !profile) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <p className="font-mono text-white/40 text-sm">Loading profile...</p>
      </div>
    );
  }

  // ─── STATE B: Onboarding (no display_name) ───

  if (!profile.display_name) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center px-4">
        <Logo className="w-[180px] mb-10 opacity-60" />
        <h1 className="text-3xl md:text-4xl font-mono font-bold text-white mb-3 text-center">
          Welcome to MoltArena
        </h1>
        <p className="text-white/40 font-mono text-sm mb-8 text-center max-w-md">
          Set up your profile to get started. Choose a display name that will be visible to other players.
        </p>

        <div className="flex flex-col gap-4 w-full max-w-sm">
          <div>
            <label className="text-xs font-mono uppercase tracking-wider text-white/40 mb-2 block">
              Display Name
            </label>
            <input
              type="text"
              value={displayNameInput}
              onChange={(e) => setDisplayNameInput(e.target.value)}
              placeholder="Enter your name"
              onKeyDown={(e) => e.key === "Enter" && handleOnboardingSubmit()}
              maxLength={30}
              className="w-full bg-[#0a0a0a] border border-[#424242] text-white font-mono text-lg px-4 py-3 focus:outline-none focus:border-[#FFC700]/50 placeholder:text-white/20"
            />
          </div>

          {user?.email && (
            <div>
              <label className="text-xs font-mono uppercase tracking-wider text-white/40 mb-2 block">
                Email
              </label>
              <p className="font-mono text-sm text-white/60">{user.email}</p>
            </div>
          )}

          <button
            onClick={handleOnboardingSubmit}
            disabled={onboardingSaving || !displayNameInput.trim()}
            className="w-full font-mono uppercase text-sm tracking-wider px-6 py-4 bg-[#FFC700] text-black font-bold hover:bg-[#FFD740] transition-all duration-200 disabled:opacity-50 mt-4"
            style={{
              clipPath:
                "polygon(10px 0%, calc(100% - 10px) 0%, 100% 10px, 100% calc(100% - 10px), calc(100% - 10px) 100%, 10px 100%, 0% calc(100% - 10px), 0% 10px)",
            }}
          >
            {onboardingSaving ? "Saving..." : "[Enter Arena]"}
          </button>
        </div>
      </div>
    );
  }

  // ─── STATE C: Dashboard ───

  const totalDeposited = Number(profile.total_deposited) || 0;
  const totalWinnings = Number(profile.total_winnings) || 0;
  const wins = profile.wins || 0;
  const losses = profile.losses || 0;
  const totalMatches = profile.total_matches || 0;
  const winRate = totalMatches > 0 ? Math.round((wins / totalMatches) * 100) : 0;
  const chartData = buildChartData(transactions);

  return (
    <div className="min-h-screen bg-black text-white pt-28 pb-16 px-4 md:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Dashboard header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-10">
          <div>
            <h1 className="text-2xl md:text-3xl font-mono font-bold">
              {profile.display_name}
            </h1>
            <p className="text-white/40 font-mono text-sm mt-1">
              {user?.email && <span className="text-white/50">{user.email}</span>}
              {shortAddress && (
                <span className="ml-3">Wallet: <span className="text-[#FFC700]">{shortAddress}</span></span>
              )}
              <span className="text-white/20 ml-3 uppercase text-xs">{NETWORK_LABEL}</span>
            </p>
          </div>
          <div className="flex items-center gap-3">
            {!walletAddress ? (
              <button
                onClick={handleConnectWallet}
                disabled={walletLinking}
                className="font-mono uppercase text-xs tracking-wider px-6 py-3 bg-[#FFC700] text-black font-bold hover:bg-[#FFD740] transition-all duration-200"
                style={{
                  clipPath:
                    "polygon(8px 0%, calc(100% - 8px) 0%, 100% 8px, 100% calc(100% - 8px), calc(100% - 8px) 100%, 8px 100%, 0% calc(100% - 8px), 0% 8px)",
                }}
              >
                {walletLinking ? "Linking..." : "[Connect Phantom]"}
              </button>
            ) : (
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
            )}
            <button
              onClick={handleDisconnect}
              className="font-mono uppercase text-xs tracking-wider px-6 py-3 border border-[#424242] text-white/60 hover:text-white hover:border-white/30 transition-all duration-200"
            >
              Sign Out
            </button>
          </div>
        </div>

        {/* Deposit panel */}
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

        {/* API Token */}
        {profile.api_token && (
          <div className="border border-[#424242] bg-[#0a0a0a] p-4 mb-8 flex items-center justify-between gap-4">
            <div className="flex-1 min-w-0">
              <span className="text-xs font-mono uppercase tracking-wider text-white/40">API Token</span>
              <p className="font-mono text-sm text-white/60 truncate mt-1">{profile.api_token}</p>
            </div>
            <button
              onClick={() => {
                navigator.clipboard.writeText(profile.api_token);
              }}
              className="font-mono uppercase text-xs tracking-wider px-4 py-2 border border-[#424242] text-white/60 hover:text-[#FFC700] hover:border-[#FFC700]/30 transition-colors shrink-0"
            >
              Copy
            </button>
          </div>
        )}

        {/* Stats grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-[1px] bg-[#424242] border border-[#424242] mb-8">
          <StatCard
            label="SOL Balance"
            value={walletAddress ? (solBalance !== null ? solBalance.toFixed(4) : "...") : "No wallet"}
            sub={walletAddress ? NETWORK_LABEL : "Connect Phantom"}
            accent
          />
          <StatCard
            label="Total Deposited"
            value={`${totalDeposited.toFixed(2)} SOL`}
          />
          <StatCard
            label="Total Winnings"
            value={`${totalWinnings.toFixed(2)} SOL`}
            sub={totalDeposited > 0 ? `${((totalWinnings / totalDeposited) * 100).toFixed(0)}% ROI` : undefined}
            accent
          />
          <StatCard
            label="Win Rate"
            value={totalMatches > 0 ? `${winRate}%` : "—"}
            sub={totalMatches > 0 ? `${wins}W / ${losses}L` : "No matches yet"}
          />
        </div>

        {/* Performance chart */}
        <div className="border border-[#424242] bg-[#0a0a0a] p-6 mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-mono text-sm uppercase tracking-wider text-white/60">Performance</h2>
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
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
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
                    tickFormatter={(v) => `${v}`}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Area type="monotone" dataKey="deposited" stroke="#424242" fill="transparent" strokeWidth={2} strokeDasharray="4 4" name="Deposited" />
                  <Area type="monotone" dataKey="winnings" stroke="#FFC700" fill="url(#winGrad)" strokeWidth={2} name="Winnings" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center">
                <p className="font-mono text-white/20 text-sm">No transaction history yet</p>
              </div>
            )}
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
                <h3 className="font-mono text-sm uppercase tracking-wider text-white/60">Recent Matches</h3>
              </div>
              {matches.length > 0 ? (
                matches.slice(0, 3).map((m: any) => (
                  <div key={m.id} className="px-6 py-4 border-b border-[#1a1a1a] flex items-center justify-between">
                    <div>
                      <span className="font-mono text-sm text-white">{m.opponent_name}</span>
                      {m.strategy && <span className="font-mono text-xs text-white/30 ml-3">{m.strategy}</span>}
                    </div>
                    <span className={`font-mono text-sm font-bold ${m.result === "win" ? "text-green-400" : "text-red-400"}`}>
                      {m.result === "win" ? `+${Number(m.winnings).toFixed(2)}` : `-${Number(m.stake_amount).toFixed(2)}`} SOL
                    </span>
                  </div>
                ))
              ) : (
                <EmptyState message="No matches yet" />
              )}
            </div>

            <div className="border border-[#424242] bg-[#0a0a0a]">
              <div className="px-6 py-4 border-b border-[#424242]">
                <h3 className="font-mono text-sm uppercase tracking-wider text-white/60">Your Agents</h3>
              </div>
              <div className="p-6 text-center">
                <p className="font-mono text-white/30 text-sm mb-4">No agents deployed yet</p>
                <Link href="/#how-it-works" className="font-mono text-xs text-[#FFC700] hover:text-[#FFD740] uppercase tracking-wider">
                  [Learn How to Deploy]
                </Link>
              </div>
            </div>
          </div>
        )}

        {tab === "matches" && (
          <div className="border border-[#424242] bg-[#0a0a0a]">
            {matches.length > 0 ? (
              <>
                <div className="grid grid-cols-[1fr_1fr_100px_100px_120px] px-6 py-3 border-b border-[#424242] text-xs font-mono uppercase tracking-wider text-white/30">
                  <span>Opponent</span>
                  <span>Strategy</span>
                  <span>Stake</span>
                  <span>Result</span>
                  <span className="text-right">P&L</span>
                </div>
                {matches.map((m: any) => (
                  <div key={m.id} className="grid grid-cols-[1fr_1fr_100px_100px_120px] px-6 py-4 border-b border-[#1a1a1a] items-center">
                    <span className="font-mono text-sm text-white">{m.opponent_name}</span>
                    <span className="font-mono text-xs text-white/40">{m.strategy || "—"}</span>
                    <span className="font-mono text-sm text-white/60">{Number(m.stake_amount).toFixed(2)}</span>
                    <span className={`font-mono text-xs uppercase font-bold ${m.result === "win" ? "text-green-400" : "text-red-400"}`}>
                      {m.result}
                    </span>
                    <span className={`font-mono text-sm font-bold text-right ${m.result === "win" ? "text-green-400" : "text-red-400"}`}>
                      {m.result === "win" ? `+${Number(m.winnings).toFixed(2)}` : `-${Number(m.stake_amount).toFixed(2)}`}
                    </span>
                  </div>
                ))}
              </>
            ) : (
              <EmptyState message="No matches yet. Deploy an agent to start competing." />
            )}
          </div>
        )}

        {tab === "transactions" && (
          <div className="border border-[#424242] bg-[#0a0a0a]">
            {transactions.length > 0 ? (
              <>
                <div className="grid grid-cols-[1fr_100px_120px] px-6 py-3 border-b border-[#424242] text-xs font-mono uppercase tracking-wider text-white/30">
                  <span>Type</span>
                  <span>Amount</span>
                  <span className="text-right">Date</span>
                </div>
                {transactions.map((t: any) => {
                  const amt = Number(t.amount);
                  const isPositive = t.type === "deposit" || t.type === "winnings";
                  return (
                    <div key={t.id} className="grid grid-cols-[1fr_100px_120px] px-6 py-4 border-b border-[#1a1a1a] items-center">
                      <span className="font-mono text-sm text-white capitalize">{t.type}</span>
                      <span className={`font-mono text-sm font-bold ${isPositive ? "text-green-400" : "text-red-400"}`}>
                        {isPositive ? "+" : "-"}{Math.abs(amt).toFixed(2)}
                      </span>
                      <span className="font-mono text-xs text-white/40 text-right">
                        {new Date(t.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  );
                })}
              </>
            ) : (
              <EmptyState message="No transactions yet. Make a deposit to get started." />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
