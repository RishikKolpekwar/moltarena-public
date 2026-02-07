import { createClient } from "./supabase";

export async function signInWithWallet(walletAddress: string) {
  const supabase = createClient();

  const email = `${walletAddress}@phantom.wallet`;
  const password = walletAddress; // In production, use proper signature verification

  // Try sign in first
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error && error.message.includes("Invalid login credentials")) {
    // User doesn't exist, sign up
    const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { wallet_address: walletAddress },
      },
    });

    if (signUpError) throw signUpError;

    if (signUpData.user) {
      await supabase
        .from("profiles")
        .update({ wallet_address: walletAddress })
        .eq("id", signUpData.user.id);
    }

    return signUpData;
  }

  if (error) throw error;
  return data;
}

export async function signInWithGoogle() {
  const supabase = createClient();

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${window.location.origin}/dashboard`,
    },
  });

  if (error) throw error;
  return data;
}

export async function signUpWithEmail(email: string, password: string) {
  const supabase = createClient();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${window.location.origin}/dashboard`,
    },
  });

  if (error) throw error;
  return data;
}

export async function signInWithEmail(email: string, password: string) {
  const supabase = createClient();

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) throw error;
  return data;
}

export async function signOut() {
  const supabase = createClient();
  await supabase.auth.signOut();
}

export async function getProfile() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  return data;
}

export async function getMatches() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data } = await supabase
    .from("matches")
    .select("*")
    .eq("player_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  return data || [];
}

export async function getTransactions() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data } = await supabase
    .from("transactions")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  return data || [];
}
