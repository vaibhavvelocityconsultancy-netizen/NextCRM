import { asyncHandler } from "../../lib/utils/asyncHandler";
import { searchContext } from "../../lib/services/search.service";

export const GET = asyncHandler(async (req) => {
  const { searchParams } = new URL(req.url);
  const query = searchParams.get("q");
  const results = await searchContext(query);

  return Response.json(results);
});
