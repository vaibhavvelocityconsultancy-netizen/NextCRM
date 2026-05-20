"use client";

import {
  ChevronDown,
  Code,
  ExternalLink,
  FileText,
  FolderOpen,
  Form,
  Globe,
  Hash,
  Layout,
  LayoutDashboard,
  LogOut,
  Menu,
  Newspaper,
  PanelBottom,
  Settings,
  Sparkles,
  User,
  type LucideIcon,
} from "lucide-react";
import { signOut, useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { ThemeToggle } from "@/src/components/theme-toggle";
import {
  Sidebar as UISidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from "@/src/ui/sidebar";

interface NavItem {
  id: string;
  label: string;
  icon: LucideIcon;
  description?: string;
  children?: NavItem[];
  modulePermission?: string;
  badge?: number;
}

interface SidebarProps {
  activeSection: string;
  setActiveSection: (section: string) => void;
}

const navItems: NavItem[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    description: "Overview & analytics",
  },
  {
    id: "posts",
    label: "Posts",
    icon: Newspaper,
    description: "Manage blog posts",
    modulePermission: "posts_view",
    children: [
      {
        id: "all-posts",
        label: "All Posts",
        icon: FileText,
        description: "View all posts",
      },
      {
        id: "comments",
        label: "Comments",
        icon: FileText,
        description: "View all comments",
      },
      {
        id: "categories",
        label: "Categories",
        icon: FolderOpen,
        description: "Manage categories",
      },
      {
        id: "tags",
        label: "Tags",
        icon: Hash,
        description: "Manage tags",
      },
    ],
  },
  {
    id: "media",
    label: "Media Library",
    icon: FileText,
    description: "Manage Media Library",
    modulePermission: "media_upload",
    children: [
      {
        id: "all-media",
        label: "Media Library",
        icon: FileText,
        description: "View all media",
      },
    ],
  },
  {
    id: "pages",
    label: "Pages",
    icon: Globe,
    description: "Manage content",
    modulePermission: "pages_view",
  },
  {
    id: "forms",
    label: "Forms",
    icon: Form,
    description: "Manage forms",
    modulePermission: "forms_access",
  },
  {
    id: "menus",
    label: "Menus",
    icon: Menu,
    description: "Navigation structure",
    modulePermission: "menus_manage",
  },
  {
    id: "global-css",
    label: "Global CSS",
    icon: Code,
    description: "Styling & themes",
    modulePermission: "global_css_manage",
  },
  {
    id: "user-management",
    label: "Users Management",
    icon: User,
    description: "Access control",
    children: [
      {
        id: "user",
        label: "Users",
        icon: User,
        description: "Manage users",
        modulePermission: "users_view",
      },
      {
        id: "permissions",
        label: "Permissions",
        icon: Settings,
        description: "Roles & permissions",
        modulePermission: "settings_manage",
      },
      {
        id: "profile",
        label: "Profile",
        icon: User,
        description: "Your account",
      },
    ],
  },
  {
    id: "settings",
    label: "Settings",
    icon: Settings,
    description: "System configuration",
    modulePermission: "settings_manage",
    children: [
      {
        id: "settings",
        label: "General Settings",
        icon: Layout,
        description: "Site configuration",
      },
      {
        id: "footer-settings",
        label: "Footer Settings",
        icon: PanelBottom,
        description: "Footer content",
      },
    ],
  },
];

export function Sidebar({ activeSection, setActiveSection }: SidebarProps) {
  const { data: session } = useSession();
  const { state, isMobile, setOpenMobile } = useSidebar();
  const collapsed = state === "collapsed" && !isMobile;
  const [hoveredItem, setHoveredItem] = useState<string | null>(null);
  const [expandedMenus, setExpandedMenus] = useState<string[]>([]);
  const [visibleModules, setVisibleModules] = useState<Record<string, boolean>>(
    {},
  );
  const [unreadSubmissions, setUnreadSubmissions] = useState(0);

  const userEmail = session?.user?.email || "Logged in user";
  const userName = userEmail.includes("@")
    ? userEmail.split("@")[0]
    : userEmail;

  useEffect(() => {
    const fetchUnread = async () => {
      try {
        const res = await fetch("/api/form/unread-count");
        const data = await res.json();
        setUnreadSubmissions(data.data?.count || 0);
      } catch {}
    };

    fetchUnread();
    const interval = setInterval(fetchUnread, 60000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const fetchModuleVisibility = async () => {
      try {
        const res = await fetch("/api/permissions");
        const data = await res.json();
        if (data.data) {
          const modules: Record<string, boolean> = {};
          const currentRole = (session?.user as any)?.role;

          if (currentRole === "SUPER_ADMIN" || currentRole === "ADMIN") {
            data.data.forEach((perm: any) => {
              modules[perm.name] = true;
            });
          } else {
            data.data.forEach((perm: any) => {
              const hasRole = perm.roles?.some(
                (role: any) => role.role === currentRole,
              );
              modules[perm.name] = hasRole;
            });
          }

          setVisibleModules(modules);
        }
      } catch (err) {
        console.error("Failed to fetch module visibility:", err);
      }
    };

    if (session?.user) fetchModuleVisibility();
  }, [session]);

  useEffect(() => {
    const style = document.createElement("style");
    style.textContent = `
      .hide-scrollbar {
        -ms-overflow-style: none;
        scrollbar-width: none;
      }
      .hide-scrollbar::-webkit-scrollbar {
        display: none;
      }
    `;
    document.head.appendChild(style);

    return () => {
      document.head.removeChild(style);
    };
  }, []);

  const navItemsWithBadge = navItems.map((item) =>
    item.id === "forms" ? { ...item, badge: unreadSubmissions } : item,
  );

  const toggleMenu = (menuId: string) => {
    setExpandedMenus((prev) =>
      prev.includes(menuId)
        ? prev.filter((id) => id !== menuId)
        : [...prev, menuId],
    );
  };

  const selectSection = (section: string) => {
    setActiveSection(section);
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  const handleLogout = () => {
    signOut({ callbackUrl: "/login" });
  };

  const shouldRenderItem = (item: NavItem) => {
    const currentRole = (session?.user as any)?.role;
    if (!currentRole) return false;

    if (
      item.modulePermission &&
      currentRole !== "SUPER_ADMIN" &&
      currentRole !== "ADMIN" &&
      Object.keys(visibleModules).length === 0
    ) {
      return false;
    }

    if (currentRole === "SUPER_ADMIN" || currentRole === "ADMIN") {
      return true;
    }

    return item.modulePermission
      ? visibleModules[item.modulePermission] === true
      : true;
  };

  const renderNavItem = (item: NavItem, depth = 0) => {
    if (!shouldRenderItem(item)) return null;

    const Icon = item.icon;
    const isActive = activeSection === item.id;
    const isHovered = hoveredItem === item.id;
    const hasChildren = Boolean(item.children?.length);
    const isExpanded = expandedMenus.includes(item.id);

    if (depth > 0) {
      return (
        <SidebarMenuSubItem key={item.id}>
          <SidebarMenuSubButton
            isActive={isActive}
            onClick={() => selectSection(item.id)}
            className="h-auto py-2"
          >
            <Icon size={16} strokeWidth={isActive ? 2 : 1.5} />
            <span>{item.label}</span>
          </SidebarMenuSubButton>
        </SidebarMenuSubItem>
      );
    }

    return (
      <SidebarMenuItem key={item.id}>
        <SidebarMenuButton
          tooltip={item.label}
          isActive={isActive && !hasChildren}
          onClick={() => {
            if (hasChildren && !collapsed) {
              toggleMenu(item.id);
            } else if (!hasChildren) {
              selectSection(item.id);
            }
          }}
          onMouseEnter={() => setHoveredItem(item.id)}
          onMouseLeave={() => setHoveredItem(null)}
          className="h-auto min-h-11 rounded-xl py-2.5"
        >
          <Icon
            size={20}
            strokeWidth={isActive ? 2 : 1.5}
            className={
              isHovered && !collapsed ? "scale-110 transition-transform" : ""
            }
          />
          <span className="flex-1 overflow-hidden text-left">
            <span className="block truncate text-sm font-medium">
              {item.label}
            </span>
            {item.description && (
              <span className="block truncate text-[11px] text-sidebar-foreground/45">
                {item.description}
              </span>
            )}
          </span>
          {!collapsed && hasChildren && (
            <ChevronDown
              size={16}
              className={`transition-transform duration-200 ${
                isExpanded ? "rotate-180" : ""
              }`}
            />
          )}
        </SidebarMenuButton>

        {item.badge && item.badge > 0 ? (
          <SidebarMenuBadge className="bg-red-500 text-white">
            {item.badge > 99 ? "99+" : item.badge}
          </SidebarMenuBadge>
        ) : null}

        {!collapsed && hasChildren && isExpanded && (
          <SidebarMenuSub>
            {item.children?.map((child) => renderNavItem(child, depth + 1))}
          </SidebarMenuSub>
        )}
      </SidebarMenuItem>
    );
  };

  return (
    <UISidebar
      // variant="inset"
      collapsible="icon"
      className="bg-linear-to-b from-sidebar to-sidebar/95 q"
    >
      <SidebarHeader className="h-16 justify-center border-b border-sidebar-border/50 bg-linear-to-r from-sidebar/50 to-transparent px-4">
        <div className="flex w-full items-center gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-sidebar-primary to-sidebar-primary/60 shadow-lg">
            <Sparkles size={18} className="text-white" />
          </div>
          {!collapsed && (
            <div className="flex-1 overflow-hidden">
              <span className="block bg-linear-to-r from-sidebar-foreground to-sidebar-foreground/80 bg-clip-text font-sans text-xl font-bold text-transparent">
                CMS Admin
              </span>
              <span className="block text-[10px] text-sidebar-foreground/40 font-mono">
                v2.0.0
              </span>
            </div>
          )}
          <SidebarTrigger className="ml-auto shrink-0" />
        </div>
      </SidebarHeader>

      <SidebarContent className="hide-scrollbar px-2 py-4">
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItemsWithBadge.map((item) => renderNavItem(item))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border/50 bg-linear-to-b from-transparent to-sidebar/95 p-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              tooltip="Visit Site"
              className="h-auto rounded-xl py-2"
            >
              <a href="/" target="_blank" rel="noreferrer">
                <ExternalLink size={18} strokeWidth={1.5} />
                <span className="flex-1 overflow-hidden text-left">
                  <span className="block truncate text-sm font-medium">
                    Visit Site
                  </span>
                  <span className="block truncate text-[11px] text-sidebar-foreground/45">
                    View public site
                  </span>
                </span>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>

        <ThemeToggle collapsed={collapsed} />

        <div className="group relative flex items-center gap-3 rounded-xl p-2 transition-all duration-200 hover:bg-sidebar-accent/30 group-data-[collapsible=icon]:justify-center">
          <div className="relative shrink-0">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-linear-to-br from-sidebar-primary/30 to-sidebar-primary/10 ring-2 ring-sidebar-primary/20 transition-all group-hover:ring-sidebar-primary/40">
              <User size={18} className="text-sidebar-primary" />
            </div>
            <div className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-green-500 ring-2 ring-sidebar" />
          </div>

          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-sidebar-foreground">
                {userName}
              </p>
              <p className="truncate text-xs text-sidebar-foreground/50">
                {userEmail}
              </p>
            </div>
          )}

          <button
            onClick={handleLogout}
            className={`rounded-lg text-sidebar-foreground/40 transition-all duration-200 hover:bg-red-500/10 hover:text-red-500 ${
              collapsed ? "absolute -right-1 -top-1 bg-sidebar p-1" : "p-1.5"
            }`}
            aria-label="Log out"
            title="Log out"
          >
            <LogOut size={16} />
          </button>
        </div>

        {!collapsed && (
          <div className="text-center">
            <p className="text-[10px] text-sidebar-foreground/30 font-mono">
              © 2024 CMS Platform
            </p>
          </div>
        )}
      </SidebarFooter>
      <SidebarRail />
    </UISidebar>
  );
}