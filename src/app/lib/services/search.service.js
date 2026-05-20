import { Content } from "next/font/google";
import { prisma } from "../prisma";

const SETTINGS_ID = 1;

export async function searchContext(query) {
  if (!query || query.trim() === "") {
    return [];
  }

  const setting = await prisma.siteSettings.findUnique({
    where: {
      id: SETTINGS_ID,
    },
  });

  // search Disabled
  if (!setting?.showSearch) {
    return [];
  }

  let results = [];

  // Search in posts
  if (setting.searchInPages) {
    const pages = await prisma.page.findMany({
      where: {
        status: "PUBLISHED",
        OR: [
          {
            title: {
              contains: query,
              mode: "insensitive",
            },
          },
          {
            Content: {
              contains: query,
              mode: "insensitive",
            },
          },
        ],
      },
      select: {
        id: true,
        title: true,
        slug: true,
      },
    });

    results.push(...pages.map((page) => ({ ...page, type: "page" })));
  }

  //   search in posts
  if (setting.searchInPosts) {
    const posts = await prisma.post.findMany({
      where: {
        status: "PUBLISHED",
        OR: [
          {
            title: {
              contains: query,
              mode: "insensitive",
            },
          },
          {
            Content: {
              contains: query,
              mode: "insensitive",
            },
          },
        ],
      },
      select: {
        id: true,
        title: true,
        slug: true,
      },
    });

    results.push(...posts.map((post) => ({ ...post, type: "post" })));
  }
  return results;
}
