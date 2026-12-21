import * as React from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { UserRole } from "@/lab types/user";
import { CurrentView } from "@/lab pages/Index";
import { cn } from "@/lib/utils";
import { useNotifications } from "@/lab hooks/use-notifications";
import {
  TestTube2,
  FileText,
  Package,
  Settings,
  Bell,
  LogOut,
  User,
  Activity,
  BarChart3,
  UserCheck,
  DollarSign,
} from "lucide-react";

interface MenuItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface NavigationProps {
  currentRole: UserRole;
  onLogout: () => void;
  onViewChange: (view: CurrentView) => void;
  currentView: CurrentView;
  className?: string;
}

const Navigation: React.FC<NavigationProps> = ({
  currentRole,
  onLogout,
  onViewChange,
  currentView,
  className,
}) => {
  const { unreadCount } = useNotifications({ pollMs: 30000, limit: 20 });

  const getMenuItems = (): MenuItem[] => {
    const allItems: MenuItem[] = [
      { id: "dashboard", label: "Dashboard", icon: Activity },
      { id: "test-catalog", label: "Test Catalog", icon: TestTube2 },
      { id: "sample-intake", label: "Sample Intake", icon: Package },
      { id: "sample-tracking", label: "Sample Tracking", icon: Activity },
      { id: "result-entry", label: "Result Entry", icon: FileText },
      { id: "report-generator", label: "Report Generator", icon: FileText },
      { id: "inventory", label: "Inventory", icon: Package },
      { id: "suppliers", label: "Suppliers", icon: Package },
      { id: "staff-attendance", label: "Staff Attendance", icon: UserCheck },
      { id: "user-management", label: "User Management", icon: User },
      { id: "audit-logs", label: "Audit Logs", icon: BarChart3 },
      { id: "notifications", label: "Notifications", icon: Bell },
      { id: "settings", label: "Settings", icon: Settings },
      { id: "finance", label: "Finance", icon: DollarSign },
      { id: "expenses", label: "Expenses", icon: DollarSign },
    ];

    if (currentRole === "receptionist") {
      const receptionistIds: CurrentView[] = [
        "sample-intake",
        "sample-tracking",
        "report-generator",
      ];
      return allItems.filter((i) => receptionistIds.includes(i.id as CurrentView));
    }

    if (currentRole === "researcher") {
      const excluded: CurrentView[] = [
        "user-management",
        "audit-logs",
        "settings",
        "finance",
      ];
      return allItems.filter((i) => !excluded.includes(i.id as CurrentView));
    }

    return allItems;
  };

  const menuItems = getMenuItems();

  const getRoleDisplayName = (role: UserRole) => {
    switch (role) {
      case "receptionist":
        return "Receptionist";
      case "researcher":
        return "Researcher";
      default:
        return "Lab Technician";
    }
  };

  const getRoleBadgeColor = (role: UserRole) => {
    switch (role) {
      case "receptionist":
        return "bg-secondary text-secondary-foreground";
      case "researcher":
      default:
        return "bg-primary/10 text-primary border border-primary/20";
    }
  };

  return (
    <nav className={cn("flex flex-col w-full px-2 py-3", className)}>
      {/* Logo and Title */}
      <div className="flex flex-col items-start gap-2 mb-4 px-1">
        <div className="flex items-center gap-2">
          <TestTube2 className="w-6 h-6 text-primary shrink-0" />
          <span className="text-base font-semibold text-foreground tracking-tight">
 Diagnostic Lab
          </span>
        </div>
        <Badge variant="outline" className={getRoleBadgeColor(currentRole)}>
          {getRoleDisplayName(currentRole)}
        </Badge>
      </div>

      {/* Sidebar Vertical Menu */}
      <div className="flex flex-col space-y-1 w-full">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const active = currentView === item.id;
          return (
            <Button
              key={item.id}
              variant={active ? "default" : "ghost"}
              size="sm"
              onClick={() => onViewChange(item.id as CurrentView)}
              className="flex items-center gap-2.5 w-full justify-start"
              aria-current={active ? "page" : undefined}
            >
              <Icon
                className={cn(
                  "w-4 h-4 shrink-0",
                  item.id === "notifications" && unreadCount > 0 && !active && "text-destructive"
                )}
              />
              <span className="truncate flex-1 text-left">{item.label}</span>
              {item.id === "notifications" && unreadCount > 0 && (
                <span className="inline-flex items-center justify-center rounded-full bg-destructive text-destructive-foreground text-xs px-1.5 py-0.5 leading-none tabular-nums">
                  {unreadCount}
                </span>
              )}
            </Button>
          );
        })}

        <Button
          variant="outline"
          size="sm"
          onClick={onLogout}
          className="mt-3 flex items-center gap-2 border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive w-full justify-start"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Logout</span>
        </Button>
      </div>
    </nav>
  );
};

export default Navigation;
