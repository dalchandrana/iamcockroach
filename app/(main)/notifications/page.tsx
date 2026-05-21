import { createClient } from "@/lib/supabase/server";
import { timeAgo } from "@/lib/utils/format";
import Link from "next/link";
import { MarkAllReadButton } from "@/components/notifications/MarkAllReadButton";

export default async function NotificationsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: notifications } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  const unread = notifications?.filter((n) => !n.is_read) ?? [];
  const read = notifications?.filter((n) => n.is_read) ?? [];

  const getIcon = (type: string) => {
    switch (type) {
      case "reply": return "💬";
      case "mention": return "@";
      case "mod_action": return "🛡️";
      default: return "🔔";
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-4">
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-syne text-2xl font-bold">Notifications</h1>
        {unread.length > 0 && <MarkAllReadButton userId={user.id} />}
      </div>

      {unread.length > 0 && (
        <section className="mb-8">
          <h2 className="text-sm font-semibold text-muted uppercase mb-3">Unread</h2>
          <div className="space-y-2">
            {unread.map((n) => (
              <NotificationItem key={n.id} notification={n} icon={getIcon(n.type)} />
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="text-sm font-semibold text-muted uppercase mb-3">Earlier</h2>
        {read.length === 0 && unread.length === 0 ? (
          <p className="text-muted text-center py-12">All quiet. Your antennae detect nothing.</p>
        ) : (
          <div className="space-y-2">
            {read.map((n) => (
              <NotificationItem key={n.id} notification={n} icon={getIcon(n.type)} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function NotificationItem({
  notification,
  icon,
}: {
  notification: { id: string; message: string; created_at: string; reference_id: string | null; is_read: boolean };
  icon: string;
}) {
  const href = notification.reference_id ? `/post/${notification.reference_id}` : "#";

  return (
    <Link
      href={href}
      className={`flex items-start gap-3 p-4 rounded-lg border transition-colors ${
        notification.is_read
          ? "border-border bg-card"
          : "border-primary/30 bg-primary/5"
      }`}
    >
      <span className="text-xl">{icon}</span>
      <div>
        <p className="text-sm">{notification.message}</p>
        <p className="text-xs text-muted mt-1">{timeAgo(notification.created_at)}</p>
      </div>
    </Link>
  );
}
