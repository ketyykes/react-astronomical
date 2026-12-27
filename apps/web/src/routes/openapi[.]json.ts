import { createOpenApiDocument } from "@/lib/agent/openapi.server";

export function loader({ request }: { request: Request }) {
  const { origin } = new URL(request.url);

  // 標頭與 /api/v1/$resource 相同
  return Response.json(createOpenApiDocument(origin), {
    headers: { "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=300" },
  });
}
