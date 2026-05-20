"use client";

import { useEffect, useState } from "react";
import { MenuData, Page } from "@/src/components/admin/Cms";
import { DashboardSection } from "@/src/components/admin/dashboard-section";
import { initialMenus, initialPages } from "@/src/components/admin/data";
import { MenusSection } from "@/src/components/admin/menus-section";
import { PagesSection } from "@/src/components/admin/pages/pages-section";
import { CategoryTable } from "@/src/components/admin/category/category-table";
import { PostsSection } from "@/src/components/admin/posts/PostSection";
import { GlobalCssSection } from "@/src/components/admin/settings-section";
import { Sidebar } from "@/src/components/admin/AppSidebar";
import { TagTable } from "@/src/components/admin/tags/Tags";
import AdminSettings from "./setting/Page";
import { FooterSettingsSection } from "./FooterSettingSection";
import { MediaManager } from "../media-manager/MediaManager";
import CommentsSection from "./comments/CommentsSection";
import { UserForm } from "./user/UserForm";
import { PermissionsSection } from "./user/Permission";
import { FormsSection } from "./form/FormsSection";
import { ProfileSection } from "./user/ProfileSection";
import { SidebarProvider } from "@/src/ui/sidebar";
import { useSidebar } from "@/src/ui/sidebar";

// Separate component so it can use useSidebar inside the Provider
function AdminContent({
  activeSection,
  pages,
  setPages,
  menus,
  setMenus,
}: {
  activeSection: string;
  pages: Page[];
  setPages: React.Dispatch<React.SetStateAction<Page[]>>;
  menus: MenuData[];
  setMenus: React.Dispatch<React.SetStateAction<MenuData[]>>;
}) {
  const { state, isMobile } = useSidebar();
  const isCollapsed = state === "collapsed";

  
  return (
    <main
      className="dot-grid min-h-screen flex-1 overflow-y-auto p-2.5 transition-all duration-200 ease-linear "
       style={{
        marginLeft: isMobile
          ? 0
          : state === "collapsed"
          ? "4.5rem"   // matches SIDEBAR_WIDTH_ICON = "3rem"
          : "20rem"  // matches SIDEBAR_WIDTH = "16rem"
      }}
    >
      {activeSection === "dashboard" && <DashboardSection />}
      {activeSection === "all-posts" && <PostsSection />}
      {activeSection === "comments" && <CommentsSection />}
      {activeSection === "all-media" && <MediaManager />}
      {activeSection === "categories" && (
        <div className="p-8">
          <CategoryTable />
        </div>
      )}
      {activeSection === "tags" && (
        <div className="p-8">
          <TagTable />
        </div>
      )}
      {activeSection === "pages" && (
        <PagesSection pages={pages} setPages={setPages} />
      )}
      {activeSection === "menus" && (
        <MenusSection menus={menus} setMenus={setMenus} pages={pages} />
      )}
      {activeSection === "footer-settings" && <FooterSettingsSection />}
      {activeSection === "settings" && <AdminSettings />}
      {activeSection === "global-css" && <GlobalCssSection />}
      {activeSection === "user" && (
        <UserForm onSuccess={() => {}} onCancel={() => {}} actorRole="ADMIN" />
      )}
      {activeSection === "permissions" && <PermissionsSection />}
      {activeSection === "forms" && <FormsSection />}
      {activeSection === "profile" && <ProfileSection />}
    </main>
  );
}

export function CMSAdminPanel() {
  const [activeSection, setActiveSection] = useState("dashboard");
  const [pages, setPages] = useState<Page[]>(initialPages);
  const [menus, setMenus] = useState<MenuData[]>(initialMenus);

  useEffect(() => {
    localStorage.setItem("cms_pages", JSON.stringify(pages));
  }, [pages]);

  useEffect(() => {
    localStorage.setItem("cms_menus", JSON.stringify(menus));
  }, [menus]);

  return (
    <SidebarProvider>
      <Sidebar
        activeSection={activeSection}
        setActiveSection={setActiveSection}
      />
      <AdminContent
        activeSection={activeSection}
        pages={pages}
        setPages={setPages}
        menus={menus}
        setMenus={setMenus}
      />
    </SidebarProvider>
  );
}