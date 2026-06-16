import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnv() {
  const envPath = path.join(process.cwd(), ".env.local");
  const raw = fs.readFileSync(envPath, "utf8");

  for (const line of raw.split(/\r?\n/)) {
    if (!line || line.trim().startsWith("#")) continue;
    const index = line.indexOf("=");
    if (index === -1) continue;
    const key = line.slice(0, index).trim();
    const value = line.slice(index + 1).trim().replace(/^['"]|['"]$/g, "");
    process.env[key] ??= value;
  }
}

loadEnv();

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local.");
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const email = "coreevolve.publisher@gmail.com";
const password = "CoreEvolvePublisher123!";
const slugs = [
  "quiet-morning-plan-anxious-days",
  "rest-without-falling-behind",
  "small-courage-asking-for-help",
  "gentle-boundary-you-can-keep",
];

const createdUser = await supabase.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
  user_metadata: {
    username: "coreevolve",
    full_name: "CoreEvolve",
  },
});

if (createdUser.error && !createdUser.error.message.includes("already")) {
  throw createdUser.error;
}

let userId = createdUser.data.user?.id;

if (!userId) {
  const { data, error } = await supabase.auth.admin.listUsers();
  if (error) throw error;
  userId = data.users.find((user) => user.email === email)?.id;
}

if (!userId) {
  throw new Error("CoreEvolve publisher user was not found.");
}

const profilePayload = {
  id: userId,
  username: "coreevolve",
  full_name: "CoreEvolve",
  bio: "CoreEvolve publishes grounded mental wellbeing essays on anxiety, recovery, boundaries, and gentler daily rhythms.",
  role: "author",
  is_verified_author: true,
  verification_label: "Verified Author",
};

let profile = await supabase.from("profiles").upsert(profilePayload, { onConflict: "id" });

if (profile.error?.message.includes("is_verified_author")) {
  const fallbackPayload = {
    id: profilePayload.id,
    username: profilePayload.username,
    full_name: profilePayload.full_name,
    bio: profilePayload.bio,
    role: profilePayload.role,
  };
  profile = await supabase.from("profiles").upsert(fallbackPayload, { onConflict: "id" });
}

if (profile.error) throw profile.error;

const { data: posts, error: postsError } = await supabase
  .from("posts")
  .update({ author_id: userId })
  .in("slug", slugs)
  .select("id,title,slug,author_id");

if (postsError) throw postsError;

console.log(JSON.stringify({ ok: true, publisherUserId: userId, updatedPosts: posts }, null, 2));
