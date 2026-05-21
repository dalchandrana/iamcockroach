import type { Database } from "./database";

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type Burrow = Database["public"]["Tables"]["burrows"]["Row"];
export type Post = Database["public"]["Tables"]["posts"]["Row"];
export type Comment = Database["public"]["Tables"]["comments"]["Row"];
export type Notification = Database["public"]["Tables"]["notifications"]["Row"];

export type FeedSort = "hot" | "new" | "top" | "rising";

export type PostWithAuthor = Post & {
  author: Pick<Profile, "username" | "cockroach_type" | "cockroach_type_emoji" | "rank"> | null;
  burrow: Pick<Burrow, "name" | "display_name" | "icon_emoji"> | null;
  user_vote?: number | null;
  is_saved?: boolean;
};

export type CommentWithAuthor = Comment & {
  author: Pick<Profile, "username" | "cockroach_type_emoji"> | null;
  user_vote?: number | null;
  replies?: CommentWithAuthor[];
};

export const COCKROACH_TYPES = [
  { id: "developer", label: "Developer / Engineer", emoji: "💻" },
  { id: "designer", label: "Designer / Artist", emoji: "🎨" },
  { id: "creator", label: "Content Creator", emoji: "📱" },
  { id: "journalist", label: "Journalist / Writer", emoji: "📝" },
  { id: "rti", label: "RTI Activist", emoji: "📜" },
  { id: "student", label: "Student", emoji: "🎓" },
  { id: "doctor", label: "Doctor / Healthcare", emoji: "🩺" },
  { id: "lawyer", label: "Lawyer", emoji: "⚖️" },
  { id: "teacher", label: "Teacher / Educator", emoji: "📚" },
  { id: "dancer", label: "Dancer / Performer", emoji: "💃" },
  { id: "filmmaker", label: "Actor / Filmmaker", emoji: "🎬" },
  { id: "entrepreneur", label: "Entrepreneur", emoji: "🚀" },
  { id: "unemployed", label: "Unemployed & Proud", emoji: "🪳" },
  { id: "other", label: "Other (custom)", emoji: "✍️" },
] as const;

export const INTERESTS = [
  "Tech", "Politics", "Culture", "Art", "Music", "Sports",
  "Activism", "Mental Health", "Humor", "Career", "Filmmaking",
  "Food", "Gaming", "Finance",
] as const;

export const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
  "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka",
  "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram",
  "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu",
  "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
  "Andaman and Nicobar Islands", "Chandigarh", "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi", "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry",
] as const;

export const STATE_FLAGS: Record<string, string> = {
  "Delhi": "🏛️", "Maharashtra": "🌆", "Karnataka": "💻",
  "Tamil Nadu": "🛕", "West Bengal": "🎭", "Uttar Pradesh": "🏰",
};
