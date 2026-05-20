import { prisma } from "../prisma.js";
import { requirePermission } from "../withPermission.js";

const SETTINGS_ID = 1;

// GET SETTINGS
export async function getSettings() {
  let settings = await prisma.siteSettings.findUnique({
    where: { id: SETTINGS_ID },
  });

  if (!settings) {
    settings = await prisma.siteSettings.create({
      data: { id: SETTINGS_ID },
    });
  }

  return settings;
}

// UPDATE SETTINGS
export async function updateSettings(input) {
  await requirePermission("settings_manage");

  await getSettings();

  // Validation
  if (
    input.homepageType === "page" &&
    !input.homepagePageId
  ) {
    throw new Error(
      "Homepage page is required when homepage type is page"
    );
  }

  if (
    input.homepagePageId &&
    input.postsPageId &&
    Number(input.homepagePageId) ===
      Number(input.postsPageId)
  ) {
    throw new Error(
      "Homepage and Posts Page cannot be the same"
    );
  }

  return prisma.siteSettings.update({
    where: {
      id: SETTINGS_ID,
    },

    data: {
      siteName: input.siteName,

      siteTagline: input.siteTagline,

      logo: input.logo,

      favicon: input.favicon,

      defaultMetaTitle:
        input.defaultMetaTitle,

      defaultMetaDescription:
        input.defaultMetaDescription,

      postsPerPage:
        input.postsPerPage !== undefined
          ? Number(input.postsPerPage)
          : undefined,

      homepageType: input.homepageType,

      homepagePageId:
        input.homepageType === "posts"
          ? null
          : input.homepagePageId !== undefined
            ? Number(input.homepagePageId)
            : undefined,

      postsPageId:
        input.homepageType === "posts"
          ? null
          : input.postsPageId !== undefined
            ? Number(input.postsPageId)
            : undefined,

      globalCss: input.globalCss,

      showAdminToolbar:
        input.showAdminToolbar !== undefined
          ? Boolean(input.showAdminToolbar)
          : undefined,

      // SEARCH SETTINGS
      showSearch:
        input.showSearch !== undefined
          ? Boolean(input.showSearch)
          : undefined,

      searchPlaceholder:
        input.searchPlaceholder,

      searchInPages:
        input.searchInPages !== undefined
          ? Boolean(input.searchInPages)
          : undefined,

      searchInPosts:
        input.searchInPosts !== undefined
          ? Boolean(input.searchInPosts)
          : undefined,
    },
  });
}