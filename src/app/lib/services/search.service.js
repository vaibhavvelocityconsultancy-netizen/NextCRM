import { prisma } from "../prisma";

const SETTINGS_ID = 1;

export async function searchContext(query) {
  if (!query || query.trim() === "") return [];

  const setting = await prisma.siteSettings.findUnique({
    where: { id: SETTINGS_ID },
  });

  if (!setting?.showSearch) return [];

  let results = [];

  if (setting.searchInPages) {
    const pages = await prisma.page.findMany({
      where: {
        status: "PUBLISHED",
        OR: [
          { title: { contains: query, mode: "insensitive" } },
          { html: { contains: query, mode: "insensitive" } }, // ← "html" not "Content"
        ],
      },
      select: { id: true, title: true, slug: true },
    });
    results.push(...pages.map((p) => ({ ...p, type: "page" })));
  }

  if (setting.searchInPosts) {
    const posts = await prisma.post.findMany({
      where: {
        status: "PUBLISHED",
        OR: [
          { title: { contains: query, mode: "insensitive" } },
          { content: { contains: query, mode: "insensitive" } }, // ← "content" lowercase
        ],
      },
      select: { id: true, title: true, slug: true, excerpt: true },
    });
    results.push(...posts.map((p) => ({ ...p, type: "post" })));
  }

  return results;
}
