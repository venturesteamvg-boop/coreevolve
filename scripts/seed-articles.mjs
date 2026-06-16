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

const articles = [
  {
    title: "A Quiet Morning Plan for Anxious Days",
    slug: "quiet-morning-plan-anxious-days",
    excerpt:
      "A practical routine for starting difficult mornings with less pressure and more steadiness.",
    cover_image_url:
      "https://miro.medium.com/v2/resize:fit:1400/format:webp/1*I23vhXSHaAB8mVhZFK8iAQ.jpeg",
    paragraphs: [
      "Some mornings arrive before the mind is ready for them. The phone lights up, the room feels too bright, and even small choices can seem strangely expensive. A quiet morning plan is not a cure for anxiety, but it can reduce the number of decisions your nervous system has to negotiate before breakfast. The goal is not to become perfectly calm. The goal is to create enough steadiness that the day feels enterable.",
      "Start with a body cue before a productivity cue. Drink water, open a window, or put both feet flat on the floor for one full minute. Then choose one sentence that names the day without judging it: this is a heavy morning, and I can move slowly. That sentence matters because anxiety often tries to turn discomfort into evidence of failure. Naming the feeling gives it a place to stand without letting it drive.",
      "After that, pick only three anchors. One anchor for care, one for responsibility, and one for connection. Care might be a shower or a real meal. Responsibility might be answering one message. Connection might be texting a friend that you are moving gently today. When the list is small, finishing it builds trust. Over time, these ordinary anchors teach the mind that a hard morning can still become a livable day.",
    ],
  },
  {
    title: "How to Rest Without Feeling Like You Are Falling Behind",
    slug: "rest-without-falling-behind",
    excerpt:
      "Rest becomes easier when it is treated as maintenance, not as a reward you must earn.",
    cover_image_url:
      "https://miro.medium.com/v2/resize:fit:1400/format:webp/0*RxNnXPrrE4FtHOWs",
    paragraphs: [
      "Rest is difficult when the mind has learned to measure safety through output. You sit down, but the unfinished task keeps speaking. You close the laptop, but a part of you keeps refreshing an invisible checklist. For many people, rest does not feel peaceful at first. It feels suspicious. It feels like stepping away from control. That does not mean rest is wrong. It means your system may need practice recognizing rest as protection rather than danger.",
      "A useful shift is to stop asking whether you deserve rest. Deserving is a slippery question, and anxious productivity will almost always answer no. Ask a simpler question instead: what kind of maintenance does this body need to keep going honestly? A phone needs charging before it reaches zero. A plant needs water before it collapses. People are not machines or plants, but the principle is still kind. Care works better when it arrives early.",
      "Try placing rest on the calendar as a real appointment. Give it a beginning and an end so it does not feel like disappearing. During that time, choose activities that lower stimulation instead of activities that only numb you. A walk, a slow meal, a nap, music, prayer, stretching, or sitting outside can all count. Rest is not the opposite of ambition. It is one of the conditions that lets ambition remain humane.",
    ],
  },
  {
    title: "The Small Courage of Asking for Help",
    slug: "small-courage-asking-for-help",
    excerpt:
      "Asking for help can feel vulnerable, but it is often the first honest step toward support.",
    cover_image_url:
      "https://miro.medium.com/v2/resize:fit:1400/format:webp/0*PvVxGAjfX1kkqRHC",
    paragraphs: [
      "Asking for help can feel like admitting something you wanted to keep hidden. Many of us wait until the problem is polished into a sentence that sounds reasonable, controlled, and easy for someone else to receive. But pain rarely arrives in a polished form. It arrives as confusion, irritability, silence, exhaustion, or a sudden inability to do the things that normally feel simple. Help often begins before you can explain yourself perfectly.",
      "The first ask does not have to be dramatic. It can be plain. I am having a hard week and could use company. I do not need advice yet, but I need someone to know. Can you sit with me for twenty minutes? Specific requests are generous because they give the other person a door they can actually walk through. They also protect you from the disappointment of hoping someone will guess exactly what you need.",
      "There is courage in asking because it interrupts isolation. It lets another person witness the truth before the truth becomes unmanageable. Not everyone will respond well, and that can hurt. Still, one imperfect attempt at connection can create more possibility than another week of pretending. Support is not proof that you failed to carry life alone. It is part of how people were meant to carry life together.",
    ],
  },
  {
    title: "Making a Gentle Boundary That You Can Actually Keep",
    slug: "gentle-boundary-you-can-keep",
    excerpt:
      "Boundaries work best when they are clear, kind, and realistic enough to survive real life.",
    cover_image_url:
      "https://miro.medium.com/v2/resize:fit:2000/format:webp/1*C8RVDKs_uZrVUdgpsF6Fmw.png",
    paragraphs: [
      "A boundary does not have to sound harsh to be real. Sometimes the strongest boundary is quiet, specific, and repeatable. I do not answer work messages after dinner. I can talk about this for ten minutes, but then I need to rest. I am not available for that commitment this month. These sentences can feel uncomfortable because they disappoint an expectation, but discomfort is not the same as harm. A boundary simply tells the truth about capacity.",
      "The mistake many people make is designing a boundary for the person they wish they were. They choose something dramatic, announce it with intensity, and then feel ashamed when ordinary life makes it hard to keep. A better boundary begins smaller. Look for the place where resentment is already collecting. Resentment is often a signal that you have been saying yes while some honest part of you has been saying no.",
      "Once you find that place, choose one behavior you can repeat. Repetition matters more than volume. You do not need to explain the entire history of your exhaustion every time. You can be warm and brief. Thanks for understanding. That will not work for me. I hope it goes well. A gentle boundary is not a wall against love. It is a way to keep love from becoming self-erasure.",
    ],
  },
];

function contentFromParagraphs(paragraphs) {
  return {
    type: "doc",
    content: paragraphs.map((paragraph) => ({
      type: "paragraph",
      content: [{ type: "text", text: paragraph }],
    })),
  };
}

function readingTime(paragraphs) {
  const words = paragraphs.join(" ").trim().split(/\s+/).length;
  return Math.max(1, Math.ceil(words / 200));
}

loadEnv();

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  throw new Error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local.",
  );
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const email = "coreevolve.seed.writer@gmail.com";
const password = "CoreEvolveSeedWriter123!";

const createdUser = await supabase.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
  user_metadata: {
    username: "coreevolve_editorial",
    full_name: "CoreEvolve Editorial",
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
  throw new Error("Seed author user/profile was not found.");
}

const profile = await supabase.from("profiles").upsert(
  {
    id: userId,
    username: "coreevolve_editorial",
    full_name: "CoreEvolve Editorial",
    bio: "Editorial notes on mental health, recovery, and gentler daily rhythms.",
    role: "author",
  },
  { onConflict: "id" },
);

if (profile.error) throw profile.error;

const now = new Date().toISOString();
const posts = articles.map((article) => ({
  author_id: userId,
  title: article.title,
  slug: article.slug,
  excerpt: article.excerpt,
  cover_image_url: article.cover_image_url,
  status: "published",
  visibility: "public",
  reading_time: readingTime(article.paragraphs),
  published_at: now,
  content: contentFromParagraphs(article.paragraphs),
}));

const { data, error } = await supabase
  .from("posts")
  .upsert(posts, { onConflict: "slug" })
  .select("id,title,slug,reading_time,published_at");

if (error) throw error;

const visible = await supabase
  .from("posts")
  .select("id,title,slug", { count: "exact" })
  .eq("status", "published")
  .eq("visibility", "public")
  .order("published_at", { ascending: false });

if (visible.error) throw visible.error;

console.log(
  JSON.stringify(
    {
      ok: true,
      inserted: data,
      visiblePublishedPosts: visible.count,
    },
    null,
    2,
  ),
);
