import { useState } from "react";
import { Bell, CheckCircle, Loader2 } from "lucide-react";
import { useNotifications } from "@/hooks/use-notifications";
import { Button } from "@/components/ui/button";

export default function NotificationBell() {
  const { items, unreadCount, loading, markAsRead } = useNotifications({ pollMs: 30000, limit: 20 });
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <Button variant="outline" size="icon" onClick={() => setOpen((o) => !o)} className="relative" aria-label="Notifications">
        <Bell className="w-4 h-4" />
        {loading && <Loader2 className="w-3 h-3 ml-1 animate-spin" />}
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 bg-destructive text-destructive-foreground text-xs leading-none px-1.5 py-0.5 rounded-full tabular-nums">
            {unreadCount}
          </span>
        )}
      </Button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 bg-popover text-popover-foreground border border-border rounded-lg shadow-md z-50 overflow-hidden">
          <div className="px-3 py-2 border-b border-border text-sm font-medium">Notifications</div>
          <div className="max-h-80 overflow-auto">
            {items.length === 0 && (
              <div className="p-4 text-sm text-muted-foreground">No notifications</div>
            )}
            {items.map((n) => (
              <div key={n._id} className={`px-3 py-2.5 border-b border-border text-sm ${!n.read ? "bg-primary/5" : ""}`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-medium text-foreground">{n.title}</div>
                    <div className="text-muted-foreground text-xs mt-0.5">{n.message}</div>
                    <div className="text-xs text-muted-foreground mt-1 tabular-nums">{new Date(n.createdAt).toLocaleString()}</div>
                  </div>
                  {!n.read && (
                    <Button size="icon" variant="ghost" className="h-7 w-7 shrink-0" onClick={() => markAsRead(n._id)} aria-label="Mark as read">
                      <CheckCircle className="w-4 h-4 text-primary" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
