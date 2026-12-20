const features = new Set(["playground", "new-project", "preview", "share", "shell", "packages"]);

// Count fixed feature names in hosting logs. Never read a request body or user session.
export function POST(request: Request) {
  const feature = request.headers.get("x-feature") ?? "";
  if (request.headers.get("sec-fetch-site") !== "same-origin" || !features.has(feature)) {
    return new Response(null, { status: 400 });
  }
  if (request.headers.get("dnt") !== "1" && request.headers.get("sec-gpc") !== "1") {
    console.info(JSON.stringify({ feature }));
  }
  return new Response(null, { status: 204 });
}
