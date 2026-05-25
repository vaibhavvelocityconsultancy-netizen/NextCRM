"use client";

import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useEffect, useMemo, useState } from "react";
import { useMenusPreview } from "@/src/hooks/useMenusPreview";
import { buildAdminToolbarHtml } from "@/src/lib/admin-toolbar";

interface Post {
  id: string;
  title: string;
  slug: string;
  excerpt?: string;
  featuredImage?: string | null;
  publishedAt?: string | null;
  categories?: { id: string; name: string; slug: string }[];
  tags?: { id: string; name: string; slug: string }[];
}

const DEFAULT_FOOTER_SETTINGS = {
  footerLogo: "",
  footerBrandTitle: "",
  footerDescription: "",
  footerAddress: "",
  footerEmail: "",
  footerCopyright: "",
  socialLinks: [],
};

export default function PostsListPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const { menus, loading: menusLoading } = useMenusPreview();
  const [settings, setSettings] = useState<any>(null);
  const [footerSettings, setFooterSettings] = useState<any>(
    DEFAULT_FOOTER_SETTINGS,
  );
  const [footerMenus, setFooterMenus] = useState<any[]>([]);
  const [latestPosts, setLatestPosts] = useState<Post[]>([]);
  const [page, setPage] = useState<any>(null);
  const [globalCss, setGlobalCss] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const fetchMenus = async () => {
      const res = await fetch("/api/menus");
      const data = await res.json();
      const cols = (data.data ?? []).filter(
        (m: any) => m.location === "footer",
      );
      setFooterMenus(cols);
    };
    fetchMenus();
  }, []);

  useEffect(() => {
    const fetchHome = async () => {
      try {
        const [settingsRes, footerRes] = await Promise.all([
          fetch("/api/setting"),
          fetch("/api/footer-setting"),
        ]);
        const settingsData = await settingsRes.json();
        const footerData = await footerRes.json();
        const siteSettings = settingsData.data;

        setSettings(siteSettings);
        if (footerData.success) {
          setFooterSettings({
            ...DEFAULT_FOOTER_SETTINGS,
            ...(footerData.data?.footer ?? {}),
          });
        }

        if (
          siteSettings?.homepageType === "page" &&
          siteSettings?.homepagePageId
        ) {
          const res = await fetch(`/api/pages/${siteSettings.homepagePageId}`);
          const data = await res.json();
          if (data.success && data.data) {
            setPage(data.data);
          }
        } else {
          const postsRes = await fetch("/api/posts");
          const postsData = await postsRes.json();
          const published = (postsData.data ?? []).filter(
            (p: any) => p.status === "PUBLISHED",
          );
          setLatestPosts(published);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchHome();
  }, []);

  // ── Fetch global CSS ──
  useEffect(() => {
    const fetchGlobalCss = async () => {
      try {
        const res = await fetch("/api/setting/global-css");
        const data = await res.json();
        if (data.success) setGlobalCss(data.data?.css || "");
      } catch (err) {
        console.error("Failed to load global CSS:", err);
      }
    };
    fetchGlobalCss();
  }, []);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (
        event.data?.type === "NAVIGATE" &&
        typeof event.data.url === "string"
      ) {
        router.push(event.data.url);
      }
    };
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [router]);

  const headerMenu = useMemo(
    () => menus.find((m) => m.location === "header"),
    [menus],
  );
  const footerMenu = useMemo(
    () => menus.find((m) => m.location === "footer"),
    [menus],
  );

  if (loading || menusLoading || !settings) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white text-gray-600">
        Loading...
      </div>
    );
  }

  const buildTree = (items: any[]) => {
    const map = new Map();
    items.forEach((item) => map.set(item.id, { ...item, children: [] }));
    const roots: any[] = [];
    items.forEach((item) => {
      if (item.parentId)
        map.get(item.parentId)?.children.push(map.get(item.id));
      else roots.push(map.get(item.id));
    });
    return roots;
  };

  const mapItems = (items: any[], className: string, isMobile = false): string =>
    items
      .map((item) => {
        const href =
          item.type === "page" && item.slug ? `/${item.slug}` : item.url || "#";
        const children =
          item.children?.length > 0
            ? `<ul class="cms-submenu ${isMobile ? 'cms-submenu-mobile' : ''}">${mapItems(item.children, className, isMobile)}</ul>`
            : "";
        return `<li>
          <a href="${href}" class="${className}" onclick="handleNav(event,'${href}')">${item.label}</a>
          ${children}
        </li>`;
      })
      .join("");

  const renderFooterColumns = (menus: any[]): string =>
    menus
      .flatMap((menu) => buildTree(menu.items))
      .map((section: any) => {
        const links = (section.children || [])
          .map((child: any) => {
            const href =
              child.type === "page" && child.slug
                ? `/${child.slug}`
                : child.url || "#";

            return `<li><a href="${href}" class="footer-col-link" onclick="handleNav(event,'${href}')">${child.label}</a></li>`;
          })
          .join("");

        if (!links) return "";

        return `
          <div class="footer-col">
            <h4 class="footer-col-title">${section.label}</h4>
            <ul class="footer-col-links">${links}</ul>
          </div>`;
      })
      .join("");

  const footer = {
    ...DEFAULT_FOOTER_SETTINGS,
    ...footerSettings,
    footerBrandTitle:
      footerSettings.footerBrandTitle || settings.siteName || "My Website",
    footerCopyright:
      footerSettings.footerCopyright ||
      `© ${new Date().getFullYear()} ${settings.siteName}. All rights reserved.`,
  };
  
  const isAdmin = (session?.user as any)?.role === "ADMIN";
  const buildToolbar = (pageId?: string | number | null) =>
    settings?.showAdminToolbar && isAdmin
      ? buildAdminToolbarHtml({
          pageId,
          siteName: settings.siteName,
          editUrl: pageId ? undefined : "/admin",
        })
      : "";
      
  const renderFooterBrand = (): string => `
    <div class="footer-brand">
      ${
        footer.footerLogo
          ? `<a href="/" onclick="handleNav(event,'/')"><img src="${footer.footerLogo}" alt="${footer.footerBrandTitle}" class="footer-logo" /></a>`
          : ""
      }
      ${
        footer.footerBrandTitle
          ? `<a href="/" class="footer-brand-name" onclick="handleNav(event,'/')">${footer.footerBrandTitle}</a>`
          : ""
      }
      ${
        footer.footerDescription
          ? `<p class="footer-brand-desc">${footer.footerDescription}</p>`
          : ""
      }
    </div>`;

  const renderFooterContact = (): string => `
    <div class="footer-contact">
      <h4 class="footer-col-title">Contact Us</h4>
      ${footer.footerAddress ? `<p class="footer-contact-text">${footer.footerAddress.replace(/\n/g, "<br>")}</p>` : ""}
      ${footer.footerEmail ? `<a href="mailto:${footer.footerEmail}" class="footer-contact-link">${footer.footerEmail}</a>` : ""}
      ${
        footer.socialLinks?.length
          ? `<div class="footer-social">
              ${footer.socialLinks
                .filter((link: any) => link.url)
                .map(
                  (link: any) => `
                    <a href="${link.url}" target="_blank" rel="noopener noreferrer" class="footer-social-link" aria-label="${link.platform}">
                      ${link.icon ? `<img src="${link.icon}" class="footer-social-icon" alt="${link.platform}" />` : `<span>${link.platform}</span>`}
                    </a>`,
                )
                .join("")}
            </div>`
          : ""
      }
    </div>`;

  const postsHtml =
    latestPosts.length === 0
      ? `<div class="empty"><p>No posts published yet.</p></div>`
      : latestPosts
          .map(
            (post) => `
        <article class="post-card">
          ${
            post.featuredImage
              ? `<a href="/posts/${post.slug}" onclick="handleNav(event,'/posts/${post.slug}')">
                <img src="${post.featuredImage}" alt="${post.title}" class="post-image" loading="lazy" />
               </a>`
              : ""
          }
          <div class="post-body">
            ${
              post.categories?.length
                ? `<div class="post-cats">${post.categories.map((c) => `<span class="post-cat">${c.name}</span>`).join("")}</div>`
                : ""
            }
            <h2 class="post-title">
              <a href="/posts/${post.slug}" onclick="handleNav(event,'/posts/${post.slug}')">${post.title}</a>
            </h2>
            ${post.excerpt ? `<p class="post-excerpt">${post.excerpt}</p>` : ""}
            <div class="post-footer">
              ${
                post.publishedAt
                  ? `<span class="post-date">${new Date(post.publishedAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</span>`
                  : ""
              }
              <a href="/posts/${post.slug}" onclick="handleNav(event,'/posts/${post.slug}')" class="read-more">Read more →</a>
            </div>
            ${
              post.tags?.length
                ? `<div class="post-tags">${post.tags.map((t) => `<span class="post-tag">#${t.name}</span>`).join("")}</div>`
                : ""
            }
          </div>
        </article>`,
          )
          .join("");

  // Responsive CSS
  const responsiveCss = `
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; min-height: 100vh; font-family: system-ui, -apple-system, sans-serif; line-height: 1.6; }
    body { display: flex; flex-direction: column; background: #ffffff; color: #111827; }

    /* Container */
    .container { width: 100%; max-width: 1280px; margin: 0 auto; padding: 0 1rem; }
    @media (min-width: 640px) { .container { padding: 0 1.5rem; } }
    @media (min-width: 1024px) { .container { padding: 0 2rem; } }

    /* ── Navbar ── */
    .cms-navbar { position: sticky; top: 0; z-index: 100; background: #ffffff; border-bottom: 1px solid #e5e7eb; box-shadow: 0 1px 3px rgba(0,0,0,0.06); }
    .cms-navbar-inner { width: min(1280px, calc(100% - 2rem)); margin: 0 auto; display: flex; align-items: center; justify-content: space-between; padding: 1rem 0; gap: 1rem; }
    
    /* Mobile Menu Button */
    .cms-mobile-menu-btn { display: none; background: none; border: none; cursor: pointer; padding: 0.5rem; font-size: 1.5rem; color: #374151; }
    @media (max-width: 768px) { 
      .cms-mobile-menu-btn { display: block; }
      .cms-menu { display: none; position: fixed; top: 60px; left: 0; right: 0; background: white; flex-direction: column; padding: 1rem; gap: 0.5rem; border-bottom: 1px solid #e5e7eb; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1); max-height: calc(100vh - 60px); overflow-y: auto; z-index: 99; }
      .cms-menu.open { display: flex; }
      .cms-menu > li { width: 100%; }
      .cms-link { display: block; padding: 0.75rem 1rem; white-space: normal; }
      .cms-submenu { position: static; opacity: 1; visibility: visible; box-shadow: none; border: none; border-left: 2px solid #e5e7eb; margin-left: 1rem; padding-left: 0.5rem; display: none; }
      .cms-menu > li:hover > .cms-submenu { display: block; }
    }

    .cms-brand { color: #111827; text-decoration: none; font-size: 1.25rem; font-weight: 700; white-space: nowrap; }
    @media (max-width: 480px) { .cms-brand { font-size: 1rem; } }
    
    .cms-menu { display: flex; gap: 0.25rem; list-style: none; margin: 0; padding: 0; align-items: center; }
    .cms-menu > li { position: relative; }
    .cms-link { display: block; color: #374151; text-decoration: none; font-weight: 500; font-size: 0.9rem; padding: 0.5rem 0.75rem; border-radius: 6px; transition: background 0.15s, color 0.15s; white-space: nowrap; }
    .cms-link:hover { background: #f3f4f6; color: #111827; }
    .cms-menu > li:has(.cms-submenu) > .cms-link::after { content: ''; display: inline-block; margin-left: 6px; width: 0; height: 0; border-left: 4px solid transparent; border-right: 4px solid transparent; border-top: 4px solid currentColor; vertical-align: middle; opacity: 0.6; transition: transform 0.2s; }
    .cms-menu > li:has(.cms-submenu):hover > .cms-link::after { transform: rotate(180deg); }
    .cms-submenu { position: absolute; top: 100%; left: 0; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 10px; box-shadow: 0 10px 25px rgba(0,0,0,0.10); list-style: none; margin: 0; padding: 0.375rem; padding-top: 10px; opacity: 0; visibility: hidden; transition: opacity 0.18s, visibility 0.18s; pointer-events: none; z-index: 200; min-width: 200px; }
    @media (max-width: 768px) { .cms-submenu { min-width: auto; } }
    .cms-menu > li:hover > .cms-submenu, .cms-submenu li:hover > .cms-submenu { opacity: 1; visibility: visible; pointer-events: auto; }
    .cms-submenu .cms-submenu { top: -0.375rem; left: calc(100% + 6px); }
    @media (max-width: 768px) { .cms-submenu .cms-submenu { left: 0; top: 0; } }

    /* Search Styles */
    .cms-search-container { position: relative; }
    @media (max-width: 768px) { .cms-search-container { flex: 1; } }
    .cms-search-form { display: flex; align-items: center; }
    .cms-search-wrap { display: flex; align-items: center; border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden; background: #f9fafb; transition: border-color .15s, box-shadow .15s; position: relative; }
    .cms-search-wrap:focus-within { border-color: #6366f1; box-shadow: 0 0 0 3px rgba(99,102,241,.12); background: #fff; }
    .cms-search-input { border: none; background: transparent; padding: 0.45rem 0.75rem; font-size: 0.875rem; color: #111827; outline: none; width: 200px; }
    @media (max-width: 768px) { .cms-search-input { width: 150px; } }
    @media (max-width: 480px) { .cms-search-input { width: 120px; } }
    .cms-search-input::placeholder { color: #9ca3af; }
    .cms-search-btn { border: none; background: transparent; padding: 0.45rem 0.75rem; cursor: pointer; color: #6b7280; display: flex; align-items: center; transition: color .15s; }
    .cms-search-btn:hover { color: #111827; }
    .cms-search-clear { border: none; background: transparent; padding: 0.45rem 0.5rem; cursor: pointer; color: #9ca3af; display: flex; align-items: center; transition: color .15s; position: absolute; right: 40px; top: 50%; transform: translateY(-50%); }
    .cms-search-clear:hover { color: #111827; }
    .cms-search-dropdown { position: absolute; top: calc(100% + 6px); left: 0; right: 0; background: #fff; border: 1px solid #e5e7eb; border-radius: 10px; box-shadow: 0 10px 25px rgba(0,0,0,.10); z-index: 300; overflow: hidden; display: none; width: 100%; min-width: 260px; }
    @media (max-width: 768px) { .cms-search-dropdown { left: auto; right: 0; width: 300px; } }
    @media (max-width: 480px) { .cms-search-dropdown { width: 280px; } }
    .cms-search-dropdown.open { display: block; }
    .cms-search-dropdown-item { display: flex; flex-direction: column; padding: 0.75rem 1rem; text-decoration: none; border-bottom: 1px solid #f3f4f6; color: #111827; cursor: pointer; transition: background 0.15s; }
    .cms-search-dropdown-item:hover { background: #f9fafb; }
    .cms-search-dropdown-loading, .cms-search-dropdown-empty { padding: 1rem; font-size: 0.875rem; color: #6b7280; text-align: center; }
    .cms-search-dropdown-type { font-size: 0.7rem; color: #9ca3af; text-transform: uppercase; margin-bottom: 0.25rem; }
    .cms-search-dropdown-title { font-size: 0.875rem; font-weight: 500; }

    /* Page Header Responsive */
    .page-header { background: #f9fafb; border-bottom: 1px solid #e5e7eb; padding: 3rem 1rem; }
    @media (max-width: 768px) { .page-header { padding: 2rem 1rem; } }
    @media (max-width: 640px) { .page-header { padding: 1.5rem 1rem; } }
    .page-header-inner { max-width: 1200px; margin: 0 auto; }
    .page-header h1 { font-size: 2rem; font-weight: 800; color: #111827; margin: 0 0 0.5rem; letter-spacing: -.02em; word-break: break-word; }
    @media (max-width: 768px) { .page-header h1 { font-size: 1.75rem; } }
    @media (max-width: 640px) { .page-header h1 { font-size: 1.5rem; } }
    .page-header p { color: #6b7280; margin: 0; }

    /* Posts Grid Responsive */
    .posts-wrapper { flex: 1; width: min(1280px, calc(100% - 2rem)); margin: 3rem auto; padding-bottom: 4rem; }
    @media (max-width: 768px) { .posts-wrapper { margin: 2rem auto; padding-bottom: 3rem; } }
    @media (max-width: 640px) { .posts-wrapper { margin: 1.5rem auto; padding-bottom: 2rem; } }
    .posts-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 2rem; }
    @media (max-width: 768px) { .posts-grid { grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 1.5rem; } }
    @media (max-width: 640px) { .posts-grid { grid-template-columns: 1fr; gap: 1rem; } }

    /* Post Cards Responsive */
    .post-card { border: 1px solid #e5e7eb; border-radius: 12px; overflow: hidden; transition: box-shadow 0.2s; display: flex; flex-direction: column; background: white; }
    .post-card:hover { box-shadow: 0 8px 24px rgba(0,0,0,0.08); transform: translateY(-2px); transition: all 0.3s ease; }
    .post-image { width: 100%; height: 200px; object-fit: cover; display: block; }
    @media (max-width: 640px) { .post-image { height: 180px; } }
    .post-body { padding: 1.25rem; display: flex; flex-direction: column; flex: 1; }
    @media (max-width: 640px) { .post-body { padding: 1rem; } }
    .post-cats { display: flex; gap: 0.5rem; margin-bottom: 0.75rem; flex-wrap: wrap; }
    .post-cat { font-size: 0.7rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; color: #6b7280; background: #f3f4f6; padding: 0.2rem 0.6rem; border-radius: 999px; }
    .post-title { font-size: 1.125rem; font-weight: 700; margin: 0 0 0.5rem; line-height: 1.3; }
    @media (max-width: 640px) { .post-title { font-size: 1rem; } }
    .post-title a { color: #111827; text-decoration: none; transition: color 0.15s; }
    .post-title a:hover { color: #374151; }
    .post-excerpt { font-size: 0.9rem; color: #6b7280; margin: 0 0 1rem; line-height: 1.6; flex: 1; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
    @media (max-width: 640px) { .post-excerpt { font-size: 0.85rem; } }
    .post-footer { display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.75rem; flex-wrap: wrap; gap: 0.5rem; }
    .post-date { font-size: 0.8rem; color: #9ca3af; }
    .read-more { font-size: 0.875rem; color: #111827; font-weight: 600; text-decoration: none; transition: color 0.15s; }
    .read-more:hover { text-decoration: underline; color: #374151; }
    .post-tags { display: flex; flex-wrap: wrap; gap: 0.4rem; margin-top: 0.5rem; }
    .post-tag { font-size: 0.75rem; color: #9ca3af; }
    .empty { text-align: center; padding: 4rem 1rem; color: #6b7280; }

    /* Footer Responsive */
    .cms-footer { margin-top: auto; background: #fff; color: #6c757d; border-top: 1px solid #e5e7eb; }
    .cms-footer-inner { width: min(1280px, calc(100% - 2rem)); margin: 0 auto; padding: 3rem 0 1.5rem; }
    .footer-top { display: grid; grid-template-columns: repeat(3, 1fr); gap: 2rem; margin-bottom: 2rem; align-items: start; }
    @media (max-width: 900px) { .footer-top { grid-template-columns: 1fr; gap: 2rem; } }
    .footer-brand { display: flex; flex-direction: column; align-items: flex-start; }
    .footer-logo { max-width: 140px; height: auto; margin-bottom: 1rem; }
    .footer-brand-name { color: #111827; text-decoration: none; font-size: 1.125rem; font-weight: 700; margin-bottom: 0.5rem; }
    .footer-brand-desc { font-size: 0.875rem; color: #6c757d; margin: 0; line-height: 1.5; }
    .footer-cols { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 2rem; width: 100%; }
    @media (max-width: 640px) { .footer-cols { grid-template-columns: 1fr; gap: 1.5rem; } }
    .footer-col-title { color: #111827; font-size: 0.875rem; font-weight: 600; margin: 0 0 1rem; text-transform: uppercase; letter-spacing: 0.05em; }
    .footer-col-links { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 0.5rem; }
    .footer-col-link { color: #6c757d; text-decoration: none; font-size: 0.875rem; transition: color 0.15s; display: inline-block; }
    .footer-col-link:hover { color: #111827; }
    .footer-contact { display: flex; flex-direction: column; align-items: flex-start; }
    .footer-contact-text { font-size: 0.875rem; color: #6c757d; margin: 0 0 0.5rem; line-height: 1.5; word-break: break-word; }
    .footer-contact-link { color: #6c757d; text-decoration: none; font-size: 0.875rem; margin-bottom: 1rem; transition: color 0.15s; word-break: break-all; }
    .footer-contact-link:hover { color: #111827; }
    .footer-social { display: flex; gap: 1rem; margin-top: 0.5rem; flex-wrap: wrap; }
    .footer-social-link { display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px; transition: opacity 0.15s; }
    .footer-social-link:hover { opacity: 0.8; }
    .footer-social-icon { width: 20px; height: 20px; object-fit: contain; }
    .footer-bottom { border-top: 1px solid #e5e7eb; padding-top: 1.5rem; text-align: center; font-size: 0.75rem; color: #9ca3af; }
    
    /* Responsive Images */
    img { max-width: 100%; height: auto; }
  `;

  // If homepage is set to a static page
  if (page && settings) {
    const seo = page.seoData || {};
    const pageHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <title>${seo.metaTitle || page.title} — ${settings.siteName}</title>
  <meta name="description" content="${seo.metaDescription || ""}">
  <link rel="icon" href="${settings.favicon}" />
  <style>
    ${responsiveCss}
    ${page.css ?? ""}
    /* ── Global CSS ── */
    ${globalCss || ""}
  </style>
</head>
<body>
  ${buildToolbar(page.id)}
  <nav class="cms-navbar">
    <div class="cms-navbar-inner">
      <a href="/" class="cms-brand" onclick="handleNav(event,'/')">
        ${settings.logo ? `<img src="${settings.logo}" alt="${settings.siteName}" style="height:40px;object-fit:contain;" />` : settings.siteName}
      </a>
      <button class="cms-mobile-menu-btn" onclick="toggleMobileMenu()" aria-label="Menu">☰</button>
      <ul class="cms-menu" id="mobileMenu">
        ${headerMenu ? mapItems(buildTree(headerMenu.items), "cms-link") : ""}
      </ul>
      ${
        settings.showSearch !== false
          ? `
      <div class="cms-search-container">
        <form class="cms-search-form" onsubmit="handleSearch(event)">
          <div class="cms-search-wrap">
            <input type="text" id="cms-search-input" class="cms-search-input" 
              placeholder="${settings.searchPlaceholder || "Search..."}"
              oninput="handleLiveSearch(this.value); toggleClearBtn(this.value);"
              autocomplete="off"
            />
            <button type="button" id="cms-search-clear" class="cms-search-clear" onclick="clearSearch()" style="display:none;" aria-label="Clear">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 6 6 18M6 6l12 12"/></svg>
            </button>
            <button type="submit" class="cms-search-btn" aria-label="Search">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
            </button>
            <div id="cms-search-dropdown" class="cms-search-dropdown"></div>
          </div>
        </form>
      </div>`
          : ""
      }
    </div>
  </nav>    
  <main class="cms-page-wrapper">
    <div class="container">
      ${page.html}
    </div>
  </main>
  <footer class="cms-footer">
    <div class="cms-footer-inner">
      <div class="footer-top">
        ${renderFooterBrand()}
        ${renderFooterContact()}
        <div class="footer-cols">
          ${renderFooterColumns(footerMenus)}
        </div>
      </div>
      <div class="footer-bottom">
        <p>${footer.footerCopyright}</p>
      </div>
    </div>
  </footer>
  <script>
    function toggleMobileMenu() {
      var menu = document.getElementById("mobileMenu");
      if (menu) menu.classList.toggle("open");
    }
    
    function handleNav(e, url) {
      e.preventDefault();
      window.parent.postMessage({ type: "NAVIGATE", url }, "*");
      var menu = document.getElementById("mobileMenu");
      if (menu) menu.classList.remove("open");
    }
    
    function handleSearch(event) {
      event.preventDefault();
      var q = document.getElementById("cms-search-input").value.trim();
      if (q) window.parent.postMessage({ type: "NAVIGATE", url: "/search?q=" + encodeURIComponent(q) }, "*");
    }
    
    function toggleClearBtn(value) {
      var btn = document.getElementById("cms-search-clear");
      if (btn) btn.style.display = value.trim() ? "flex" : "none";
    }
    
    function clearSearch() {
      var input = document.getElementById("cms-search-input");
      var dropdown = document.getElementById("cms-search-dropdown");
      var btn = document.getElementById("cms-search-clear");
      if (input) input.value = "";
      if (btn) btn.style.display = "none";
      if (dropdown) { dropdown.innerHTML = ""; dropdown.classList.remove("open"); }
      input && input.focus();
    }
    
    var searchTimer = null;
    function handleLiveSearch(value) {
      var dropdown = document.getElementById("cms-search-dropdown");
      var q = value.trim();
      if (!q) {
        dropdown.innerHTML = "";
        dropdown.classList.remove("open");
        return;
      }
      clearTimeout(searchTimer);
      searchTimer = setTimeout(async function() {
        dropdown.innerHTML = '<div class="cms-search-dropdown-loading">Searching...</div>';
        dropdown.classList.add("open");
        try {
          var res = await fetch("/api/search?q=" + encodeURIComponent(q));
          var data = await res.json();
          var results = Array.isArray(data) ? data : (data.data ?? []);
          if (!results || results.length === 0) {
            dropdown.innerHTML = '<div class="cms-search-dropdown-empty">No results found.</div>';
            return;
          }
          dropdown.innerHTML = results.slice(0, 6).map(function(r) {
            var href = r.type === "post" ? "/posts/" + r.slug : "/" + r.slug;
            return '<a class="cms-search-dropdown-item" href="' + href + '" data-href="' + href + '">' +
              '<span class="cms-search-dropdown-type">' + (r.type === "post" ? "Post" : "Page") + '</span>' +
              '<span class="cms-search-dropdown-title">' + r.title + '</span>' +
              '</a>';
          }).join("");
          setTimeout(function() {
            dropdown.querySelectorAll(".cms-search-dropdown-item").forEach(function(item) {
              item.addEventListener("click", function(e) {
                e.preventDefault();
                var url = item.getAttribute("data-href");
                handleNav(e, url);
              });
            });
          }, 0);
        } catch(err) {
          dropdown.innerHTML = '<div class="cms-search-dropdown-empty">Search unavailable.</div>';
        }
      }, 300);
    }
    
    document.addEventListener("click", function(e) {
      var container = document.querySelector(".cms-search-container");
      if (container && !container.contains(e.target)) {
        var dropdown = document.getElementById("cms-search-dropdown");
        if (dropdown) { dropdown.innerHTML = ""; dropdown.classList.remove("open"); }
      }
      var menu = document.getElementById("mobileMenu");
      var menuBtn = document.querySelector(".cms-mobile-menu-btn");
      if (menu && menu.classList.contains("open") && menuBtn && !menuBtn.contains(e.target) && !menu.contains(e.target)) {
        menu.classList.remove("open");
      }
    });
    
    window.addEventListener("resize", function() {
      if (window.innerWidth > 768) {
        var menu = document.getElementById("mobileMenu");
        if (menu) menu.classList.remove("open");
      }
    });
    
    ${page.js ?? ""}
  </script>
</body>
</html>`;

    return (
      <iframe
        srcDoc={pageHtml}
        title={page.title}
        style={{
          width: "100%",
          height: "100vh",
          border: "none",
          display: "block",
        }}
      />
    );
  }

  const fullHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <link rel="icon" href="${settings.favicon}?v=${Date.now()}" />
  <meta name="description" content="All published posts">
  <title>Posts — ${settings.siteName}</title>
  <style>
    ${responsiveCss}
    /* ── Global CSS ── */
    ${globalCss || ""}
  </style>
</head>
<body>
  ${buildToolbar(null)}
  <nav class="cms-navbar">
    <div class="cms-navbar-inner">
      <a href="/" class="cms-brand" onclick="handleNav(event,'/')">
        ${settings.logo ? `<img src="${settings.logo}" alt="${settings.siteName}" style="height:40px;object-fit:contain;" />` : settings.siteName}
      </a>
      <button class="cms-mobile-menu-btn" onclick="toggleMobileMenu()" aria-label="Menu">☰</button>
      <ul class="cms-menu" id="mobileMenu">
        ${headerMenu ? mapItems(buildTree(headerMenu.items), "cms-link") : ""}
      </ul>
      ${
        settings.showSearch !== false
          ? `
      <div class="cms-search-container">
        <form class="cms-search-form" onsubmit="handleSearch(event)">
          <div class="cms-search-wrap">
            <input type="text" id="cms-search-input" class="cms-search-input" 
              placeholder="${settings.searchPlaceholder || "Search..."}"
              oninput="handleLiveSearch(this.value); toggleClearBtn(this.value);"
              autocomplete="off"
            />
            <button type="button" id="cms-search-clear" class="cms-search-clear" onclick="clearSearch()" style="display:none;" aria-label="Clear">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 6 6 18M6 6l12 12"/></svg>
            </button>
            <button type="submit" class="cms-search-btn" aria-label="Search">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
            </button>
            <div id="cms-search-dropdown" class="cms-search-dropdown"></div>
          </div>
        </form>
      </div>`
          : ""
      }
    </div>
  </nav>

  <header class="page-header">
    <div class="page-header-inner">
      <h1>Posts</h1>
      <p>${latestPosts.length} published post${latestPosts.length !== 1 ? "s" : ""}</p>
    </div>
  </header>

  <main class="posts-wrapper">
    <div class="posts-grid">
      ${postsHtml}
    </div>
  </main>

  <footer class="cms-footer">
    <div class="cms-footer-inner">
      <div class="footer-top">
        ${renderFooterBrand()}
        ${renderFooterContact()}
        <div class="footer-cols">
          ${renderFooterColumns(footerMenus)}
        </div>
      </div>
      <div class="footer-bottom">
        <p>${footer.footerCopyright}</p>
      </div>
    </div>
  </footer>
  
  <script>
    function toggleMobileMenu() {
      var menu = document.getElementById("mobileMenu");
      if (menu) menu.classList.toggle("open");
    }
    
    function handleNav(e, url) {
      e.preventDefault();
      window.parent.postMessage({ type: "NAVIGATE", url }, "*");
      var menu = document.getElementById("mobileMenu");
      if (menu) menu.classList.remove("open");
    }
    
    function handleSearch(event) {
      event.preventDefault();
      var q = document.getElementById("cms-search-input").value.trim();
      if (q) window.parent.postMessage({ type: "NAVIGATE", url: "/search?q=" + encodeURIComponent(q) }, "*");
    }
    
    function toggleClearBtn(value) {
      var btn = document.getElementById("cms-search-clear");
      if (btn) btn.style.display = value.trim() ? "flex" : "none";
    }
    
    function clearSearch() {
      var input = document.getElementById("cms-search-input");
      var dropdown = document.getElementById("cms-search-dropdown");
      var btn = document.getElementById("cms-search-clear");
      if (input) input.value = "";
      if (btn) btn.style.display = "none";
      if (dropdown) { dropdown.innerHTML = ""; dropdown.classList.remove("open"); }
      input && input.focus();
    }
    
    var searchTimer = null;
    function handleLiveSearch(value) {
      var dropdown = document.getElementById("cms-search-dropdown");
      var q = value.trim();
      if (!q) {
        dropdown.innerHTML = "";
        dropdown.classList.remove("open");
        return;
      }
      clearTimeout(searchTimer);
      searchTimer = setTimeout(async function() {
        dropdown.innerHTML = '<div class="cms-search-dropdown-loading">Searching...</div>';
        dropdown.classList.add("open");
        try {
          var res = await fetch("/api/search?q=" + encodeURIComponent(q));
          var data = await res.json();
          var results = Array.isArray(data) ? data : (data.data ?? []);
          if (!results || results.length === 0) {
            dropdown.innerHTML = '<div class="cms-search-dropdown-empty">No results found.</div>';
            return;
          }
          dropdown.innerHTML = results.slice(0, 6).map(function(r) {
            var href = r.type === "post" ? "/posts/" + r.slug : "/" + r.slug;
            return '<a class="cms-search-dropdown-item" href="' + href + '" data-href="' + href + '">' +
              '<span class="cms-search-dropdown-type">' + (r.type === "post" ? "Post" : "Page") + '</span>' +
              '<span class="cms-search-dropdown-title">' + r.title + '</span>' +
              '</a>';
          }).join("");
          setTimeout(function() {
            dropdown.querySelectorAll(".cms-search-dropdown-item").forEach(function(item) {
              item.addEventListener("click", function(e) {
                e.preventDefault();
                var url = item.getAttribute("data-href");
                handleNav(e, url);
              });
            });
          }, 0);
        } catch(err) {
          dropdown.innerHTML = '<div class="cms-search-dropdown-empty">Search unavailable.</div>';
        }
      }, 300);
    }
    
    document.addEventListener("click", function(e) {
      var container = document.querySelector(".cms-search-container");
      if (container && !container.contains(e.target)) {
        var dropdown = document.getElementById("cms-search-dropdown");
        if (dropdown) { dropdown.innerHTML = ""; dropdown.classList.remove("open"); }
      }
      var menu = document.getElementById("mobileMenu");
      var menuBtn = document.querySelector(".cms-mobile-menu-btn");
      if (menu && menu.classList.contains("open") && menuBtn && !menuBtn.contains(e.target) && !menu.contains(e.target)) {
        menu.classList.remove("open");
      }
    });
    
    window.addEventListener("resize", function() {
      if (window.innerWidth > 768) {
        var menu = document.getElementById("mobileMenu");
        if (menu) menu.classList.remove("open");
      }
    });
  </script>
</body>
</html>`;

  return (
    <iframe
      srcDoc={fullHtml}
      title="Posts"
      style={{
        width: "100%",
        height: "100vh",
        border: "none",
        display: "block",
      }}
    />
  );
}