"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
// import { Post } from "../Cms";
import { SeoPanel } from "../pages/seo-pannel";
import { Post } from "./Post.type";
import { MediaPickerModal } from "../../media-manager/MediaPicker";
// import { SeoPanel } from "../page-editor/seo-pannel";

interface PostEditorSidebarProps {
  post: Post;
  onChange: (post: Post) => void;
}

const FORMAT_OPTIONS = [
  { value: "standard", label: "Standard", icon: "◈" },
  { value: "aside", label: "Aside", icon: "❝" },
  { value: "audio", label: "Audio", icon: "♪" },
  { value: "chat", label: "Chat", icon: "💬" },
  { value: "gallery", label: "Gallery", icon: "⊞" },
  { value: "image", label: "Image", icon: "⊡" },
  { value: "link", label: "Link", icon: "⊙" },
  { value: "quote", label: "Quote", icon: "«" },
  { value: "status", label: "Status", icon: "●" },
  { value: "video", label: "Video", icon: "▷" },
];

function CollapsiblePanel({
  title,
  children,
  defaultOpen = true,
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="bg-card border border-border rounded-lg overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-3 hover:bg-muted/50 transition-colors"
      >
        <span className="text-xs font-semibold text-foreground uppercase tracking-wide">
          {title}
        </span>
        {open ? (
          <ChevronUp size={14} className="text-muted-foreground" />
        ) : (
          <ChevronDown size={14} className="text-muted-foreground" />
        )}
      </button>
      {open && <div className="border-t border-border">{children}</div>}
    </div>
  );
}

export function PostEditorSidebar({ post, onChange }: PostEditorSidebarProps) {
  const format = (post as any).format ?? "standard";
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const [showMediaPicker, setShowMediaPicker] = useState(false);

  const handleSeoChange = (seoData: any) => {
    onChange({ ...post, seoData } as any);
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Excerpt */}
      <CollapsiblePanel title="Excerpt">
        <div className="p-4">
          <textarea
            value={(post as any).excerpt ?? ""}
            onChange={(e) =>
              onChange({ ...post, excerpt: e.target.value } as any)
            }
            placeholder="Write a short summary of this post..."
            rows={3}
            className="w-full text-sm bg-background border border-border rounded-md px-3 py-2 text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-ring resize-none"
          />
          <p className="text-xs text-muted-foreground mt-1.5">
            Leave blank to auto-generate from content.
          </p>
        </div>
      </CollapsiblePanel>

      {/* Post Format */}
      <CollapsiblePanel title="Post Format" defaultOpen={false}>
        <div className="p-4 grid grid-cols-5 gap-2">
          {FORMAT_OPTIONS.map((f) => (
            <button
              key={f.value}
              onClick={() => onChange({ ...post, format: f.value } as any)}
              className={`flex flex-col items-center gap-1 py-2.5 px-1 rounded-md border text-center transition-colors ${
                format === f.value
                  ? "border-primary bg-primary/5 text-foreground"
                  : "border-border text-muted-foreground hover:border-ring hover:text-foreground hover:bg-muted/50"
              }`}
            >
              <span className="text-base leading-none">{f.icon}</span>
              <span className="text-[10px] font-medium">{f.label}</span>
            </button>
          ))}
        </div>
      </CollapsiblePanel>

      {/* SEO */}
      <CollapsiblePanel title="SEO Settings" defaultOpen={true}>
        <div className="p-2">
          <SeoPanel
            pageTitle={post.title}
            pageSlug={post.slug}
            pageContent={post.content || ""}
            siteUrl={siteUrl}
            initialData={(post as any).seoData}
            onChange={handleSeoChange}
          />
        </div>
      </CollapsiblePanel>

      {/* Featured Image */}
      <CollapsiblePanel title="Featured Image" defaultOpen={false}>
        <div className="p-4 space-y-4">
          {(post as any).featuredImage ? (
            <div className="relative">
              <img
                src={(post as any).featuredImage}
                alt="Featured"
                className="
            w-full
            h-44
            object-cover
            rounded-md
            border
            border-border
          "
              />

              <button
                onClick={() =>
                  onChange({
                    ...post,
                    featuredImage: "",
                  } as any)
                }
                className="
            absolute
            top-2
            right-2
            h-8
            w-8
            rounded-md
            bg-black/70
            text-white
            flex
            items-center
            justify-center
          "
              >
                ✕
              </button>
            </div>
          ) : (
            <div
              className="
          h-44
          border
          border-dashed
          border-border
          rounded-md
          flex
          items-center
          justify-center
          text-sm
          text-muted-foreground
        "
            >
              No featured image selected
            </div>
          )}

          <button
            onClick={() => setShowMediaPicker(true)}
            className="
        w-full
        h-10
        rounded-md
        bg-primary
        text-primary-foreground
        text-sm
        font-medium
        hover:opacity-90
      "
          >
            Select Featured Image
          </button>
        </div>
      </CollapsiblePanel>
      <MediaPickerModal
        open={showMediaPicker}
        onClose={() => setShowMediaPicker(false)}
        onSelect={(media: any) => {
          const mediaHtml = media.mimeType.startsWith("image/")
            ? `<img src="${media.url}" alt="${media.altText || ""}" />`
            : `<a href="${media.url}" target="_blank">${media.originalName}</a>`;

          onChange({
            ...(post as any),
            featuredImage: media.url,
          });
        }}
      />
    </div>
  );
}
