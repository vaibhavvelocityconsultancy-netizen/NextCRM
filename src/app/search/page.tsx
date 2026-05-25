"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState, Suspense } from "react";
import { useMenusPreview } from "@/src/hooks/useMenusPreview";
import { Button } from "@/src/ui/button";
import { buildAdminToolbarHtml } from "@/src/lib/admin-toolbar";
import { useSession } from "next-auth/react";

const DEFAULT_FOOTER_SETTINGS = {
  footerLogo: "",
  footerBrandTitle: "",
  footerDescription: "",
  footerAddress: "",
  footerEmail: "",
  footerCopyright: "",
  socialLinks: [],
};

function SearchPageInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { data: session } = useSession();
  const query = searchParams.get("q") ?? "";

  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [settings, setSettings] = useState<any>(null);
  const [globalCss, setGlobalCss] = useState("");
  const [footerSettings, setFooterSettings] = useState<any>(
    DEFAULT_FOOTER_SETTINGS,
  );
  const [footerMenus, setFooterMenus] = useState<any[]>([]);
  const { menus, loading: menusLoading } = useMenusPreview();

  useEffect(() => {
    fetch("/api/setting")
      .then((r) => r.json())
      .then((d) => setSettings(d.data));
    fetch("/api/setting/global-css")
      .then((r) => r.json())
      .then((d) => setGlobalCss(d.data?.css || ""));
    fetch("/api/footer-setting")
      .then((r) => r.json())
      .then((d) => {
        if (d.success)
          setFooterSettings({
            ...DEFAULT_FOOTER_SETTINGS,
            ...(d.data?.footer ?? {}),
          });
      });
    fetch("/api/menus")
      .then((r) => r.json())
      .then((d) => {
        setFooterMenus(
          (d.data ?? []).filter((m: any) => m.location === "footer"),
        );
      });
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

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    setLoading(true);
    fetch(`/api/search?q=${encodeURIComponent(query)}`)
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d)) {
          setResults(d);
        } else {
          setResults(d.data ?? []);
        }
      })
      .finally(() => setLoading(false));
  }, [query]);

  const headerMenu = useMemo(
    () => menus.find((m) => m.location === "header"),
    [menus],
  );

  if (!settings || menusLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        Loading...
      </div>
    );
  }

  // ── Helpers (same as page.tsx) ──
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

  const mapItems = (items: any[], className: string): string =>
    items
      .map((item) => {
        const href =
          item.type === "page" && item.slug ? `/${item.slug}` : item.url || "#";
        const childrenHtml =
          item.children?.length > 0
            ? `<ul class="cms-submenu">${mapItems(item.children, className)}</ul>`
            : "";
        return `<li><a href="${href}" class="${className}" onclick="handleNav(event,'${href}')">${item.label}</a>${childrenHtml}</li>`;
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
        return `<div class="footer-col"><h4 class="footer-col-title">${section.label}</h4><ul class="footer-col-links">${links}</ul></div>`;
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
  const adminToolbarHtml =
    settings?.showAdminToolbar && isAdmin
      ? buildAdminToolbarHtml({ pageId: "search", siteName: settings.siteName })
      : "";

  const placeholder = settings?.searchPlaceholder || "Search...";

  // ── Results HTML ──
  const resultsHtml = loading
    ? `<div class="search-loading">Searching...</div>`
    : !query.trim()
      ? `<div class="search-empty">Enter a search term above to get started.</div>`
      : results.length === 0
        ? `<div class="search-empty">No results found for "<strong>${query}</strong>"</div>`
        : results
            .map((r) => {
              const href =
                r.type === "post" ? `/posts/${r.slug}` : `/${r.slug}`;
              return `
        <article class="search-result">
          <span class="search-result-type">${r.type === "post" ? "Post" : "Page"}</span>
          <h2 class="search-result-title">
            <a href="${href}" onclick="handleNav(event,'${href}')">${r.title}</a>
          </h2>
          ${r.excerpt ? `<p class="search-result-excerpt">${r.excerpt}</p>` : ""}
          <a href="${href}" class="search-result-url" onclick="handleNav(event,'${href}')">${href}</a>
        </article>`;
            })
            .join("");

  const searchNavbar = `
    <nav class="cms-navbar">
      <div class="cms-navbar-inner">
        <a href="/home" class="cms-brand" onclick="handleNav(event,'/home')">
          ${
            settings.logo
              ? `<img src="${settings.logo}" alt="${settings.siteName}" style="height:40px;object-fit:contain;" />`
              : settings.siteName
          }
        </a>
        <ul class="cms-menu">
          ${headerMenu ? mapItems(buildTree(headerMenu.items), "cms-link") : ""}
        </ul>
        ${
          settings.showSearch !== false
            ? `
        <form class="cms-search-form" onsubmit="handleSearch(event)">
          <div class="cms-search-wrap">
            <input
              type="text"
              class="cms-search-input"
              placeholder="${placeholder}"
              value="${query.replace(/"/g, "&quot;")}"
              id="cms-search-input"
            />
            <button type="submit" class="cms-search-btn" aria-label="Search">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
              </svg>
            </button>
          </div>
        </form>`
            : ""
        }
      </div>
    </nav>`;

  const sharedFooter = `
    <footer class="cms-footer">
      <div class="cms-footer-inner">
        <div class="footer-top">
          <div class="footer-brand">
            ${footer.footerLogo ? `<a href="/" onclick="handleNav(event,'/')"><img src="${footer.footerLogo}" alt="${footer.footerBrandTitle}" class="footer-logo" /></a>` : ""}
            ${footer.footerBrandTitle ? `<a href="/" class="footer-brand-name" onclick="handleNav(event,'/')">${footer.footerBrandTitle}</a>` : ""}
            ${footer.footerDescription ? `<p class="footer-brand-desc">${footer.footerDescription}</p>` : ""}
          </div>
          <div class="footer-contact">
            <h4 class="footer-col-title">Contact Us</h4>
            ${footer.footerAddress ? `<p class="footer-contact-text">${footer.footerAddress.replace(/\n/g, "<br>")}</p>` : ""}
            ${footer.footerEmail ? `<a href="mailto:${footer.footerEmail}" class="footer-contact-link">${footer.footerEmail}</a>` : ""}
          </div>
          <div class="footer-cols">${renderFooterColumns(footerMenus)}</div>
        </div>
        <div class="footer-bottom"><p>${footer.footerCopyright}</p></div>
      </div>
    </footer>`;

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Search: ${query} — ${settings.siteName}</title>
  ${settings.favicon ? `<link rel="icon" href="${settings.favicon}" />` : ""}
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; min-height: 100vh; font-family: system-ui, -apple-system, sans-serif; line-height: 1.6; }
    body { display: flex; flex-direction: column; background: #ffffff; color: #111827; }
 
    /* Navbar */
    .cms-navbar { position: sticky; top: 0; z-index: 100; background: #ffffff; border-bottom: 1px solid #e5e7eb; box-shadow: 0 1px 3px rgba(0,0,0,0.06); }
    .cms-navbar-inner { width: min(1200px, calc(100% - 2rem)); margin: 0 auto; display: flex; align-items: center; justify-content: space-between; padding: 1rem 0; gap: 1rem; }
    .cms-brand { color: #111827; text-decoration: none; font-size: 1.25rem; font-weight: 700; white-space: nowrap; }
    .cms-menu { display: flex; gap: 0.25rem; list-style: none; margin: 0; padding: 0; align-items: center; }
    .cms-menu > li { position: relative; }
    .cms-link { display: block; color: #374151; text-decoration: none; font-weight: 500; font-size: 0.9rem; padding: 0.5rem 0.75rem; border-radius: 6px; transition: background 0.15s, color 0.15s; white-space: nowrap; }
    .cms-link:hover { background: #f3f4f6; color: #111827; }
    .cms-submenu { position: absolute; top: 100%; left: 0; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 10px; box-shadow: 0 10px 25px rgba(0,0,0,0.10); list-style: none; margin: 0; padding: 0.375rem; padding-top: 10px; opacity: 0; visibility: hidden; transition: opacity 0.18s, visibility 0.18s; pointer-events: none; z-index: 200; }
    .cms-menu > li:hover > .cms-submenu { opacity: 1; visibility: visible; pointer-events: auto; }
    .cms-submenu a { display: block; padding: 0.5rem 0.875rem; color: #374151; text-decoration: none; font-size: 0.875rem; border-radius: 7px; transition: background 0.12s; }
    .cms-submenu a:hover { background: #f3f4f6; }
 
    /* Search form in navbar */
    .cms-search-form { display: flex; align-items: center; }
    .cms-search-wrap { display: flex; align-items: center; border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden; background: #f9fafb; transition: border-color 0.15s, box-shadow 0.15s; }
    .cms-search-wrap:focus-within { border-color: #6366f1; box-shadow: 0 0 0 3px rgba(99,102,241,0.12); background: #fff; }
    .cms-search-input { border: none; background: transparent; padding: 0.45rem 0.75rem; font-size: 0.875rem; color: #111827; outline: none; width: 200px; }
    .cms-search-input::placeholder { color: #9ca3af; }
    .cms-search-btn { border: none; background: transparent; padding: 0.45rem 0.75rem; cursor: pointer; color: #6b7280; display: flex; align-items: center; transition: color 0.15s; }
    .cms-search-btn:hover { color: #111827; }
 
    /* Search page */
    .search-header { background: #f9fafb; border-bottom: 1px solid #e5e7eb; padding: 3rem 1rem; }
    .search-header-inner { max-width: 1200px; margin: 0 auto; }
    .search-header h1 { font-size: 1.75rem; font-weight: 800; color: #111827; margin: 0 0 0.5rem; }
    .search-header p { color: #6b7280; margin: 0; font-size: 0.95rem; }
    .search-wrapper { flex: 1; width: min(800px, calc(100% - 2rem)); margin: 3rem auto; padding-bottom: 4rem; }
    .search-result { border-bottom: 1px solid #f3f4f6; padding: 1.5rem 0; }
    .search-result:last-child { border-bottom: none; }
    .search-result-type { display: inline-block; font-size: 0.7rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; color: #6366f1; background: #eef2ff; padding: 0.2rem 0.6rem; border-radius: 999px; margin-bottom: 0.5rem; }
    .search-result-title { font-size: 1.2rem; font-weight: 700; margin: 0 0 0.5rem; line-height: 1.3; }
    .search-result-title a { color: #111827; text-decoration: none; }
    .search-result-title a:hover { color: #6366f1; text-decoration: underline; }
    .search-result-excerpt { font-size: 0.9rem; color: #6b7280; margin: 0 0 0.5rem; line-height: 1.6; }
    .search-result-url { font-size: 0.8rem; color: #9ca3af; text-decoration: none; }
    .search-result-url:hover { text-decoration: underline; }
    .search-empty { text-align: center; padding: 4rem 1rem; color: #6b7280; font-size: 1rem; }
    .search-loading { text-align: center; padding: 4rem 1rem; color: #9ca3af; }
 
    /* Footer */
    .cms-footer { margin-top: auto; background: #fff; color: #6c757d; border-top: 1px solid #e5e7eb; }
    .cms-footer-inner { width: min(1200px, calc(100% - 2rem)); margin: 0 auto; padding: 3rem 0 1.5rem; }
    .footer-top { display: grid; grid-template-columns: minmax(180px,1fr) minmax(180px,1fr) minmax(260px,2fr); gap: 3rem; margin-bottom: 2rem; align-items: start; }
    .footer-brand { display: flex; flex-direction: column; align-items: flex-start; }
    .footer-logo { max-width: 140px; height: auto; margin-bottom: 1rem; }
    .footer-brand-name { color: #111827; text-decoration: none; font-size: 1.125rem; font-weight: 700; margin-bottom: 0.5rem; }
    .footer-brand-desc { font-size: 0.875rem; color: #6c757d; margin: 0; line-height: 1.5; }
    .footer-cols { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px,1fr)); gap: 2rem; width: 100%; }
    .footer-col-title { color: #111827; font-size: 0.875rem; font-weight: 600; margin: 0 0 1rem; text-transform: uppercase; letter-spacing: 0.05em; }
    .footer-col-links { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 0.5rem; }
    .footer-col-link { color: #6c757d; text-decoration: none; font-size: 0.875rem; transition: color 0.15s; }
    .footer-col-link:hover { color: #111827; }
    .footer-contact { display: flex; flex-direction: column; align-items: flex-start; }
    .footer-contact-text { font-size: 0.875rem; color: #6c757d; margin: 0 0 0.5rem; line-height: 1.5; }
    .footer-contact-link { color: #6c757d; text-decoration: none; font-size: 0.875rem; margin-bottom: 1rem; }
    .footer-bottom { border-top: 1px solid #e5e7eb; padding-top: 1.5rem; text-align: center; font-size: 0.75rem; color: #9ca3af; }
    @media (max-width: 900px) { .footer-top { grid-template-columns: 1fr; gap: 2rem; } }
 
    ${globalCss || ""}
  </style>
</head>
<body>
  ${adminToolbarHtml}
  ${searchNavbar}
  <header class="search-header">
    <div class="search-header-inner">
      <h1>Search Results</h1>
      <p>${query ? `${results.length} result${results.length !== 1 ? "s" : ""} for "<strong>${query}</strong>"` : "Enter a search term to get started"}</p>
    </div>
  </header>
  <main class="search-wrapper">
    ${resultsHtml}
  </main>
  ${sharedFooter}
  <script>
    function handleNav(event, url) {
      event.preventDefault();
      window.parent.postMessage({ type: "NAVIGATE", url: url }, "*");
    }
    function handleSearch(event) {
      event.preventDefault();
      var q = document.getElementById("cms-search-input").value.trim();
      if (q) window.parent.postMessage({ type: "NAVIGATE", url: "/search?q=" + encodeURIComponent(q) }, "*");
    }
  </script>
</body>
</html>`;

  return (
    <iframe
      srcDoc={html}
      title={`Search: ${query}`}
      style={{
        width: "100%",
        height: "100vh",
        border: "none",
        display: "block",
      }}
    />
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          Loading...
        </div>
      }
    >
      <SearchPageInner />
    </Suspense>
  );
}
