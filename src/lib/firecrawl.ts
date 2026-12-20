import Firecrawl from "@mendable/firecrawl-js";

const apiKey = process.env.FIRECRAWL_API_KEY;
const firecrawl = apiKey ? new Firecrawl({ apiKey }) : null;

export async function scrapeMarkdown(url: string) {
  const result = await firecrawl?.scrape(url, { formats: ["markdown"] });
  return result?.markdown;
}
