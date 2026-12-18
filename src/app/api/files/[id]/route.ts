import { NextResponse } from "next/server";

/** Serves files uploaded through the CMS (demo store). */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { readUpload } = await import("@/server/demo/store");
  const f = await readUpload(id);
  if (!f || f.meta.private) return new NextResponse("Not found", { status: 404 });
  const inline = /^(image|video)\//.test(f.meta.type) || f.meta.type === "application/pdf";
  return new NextResponse(new Uint8Array(f.data), {
    headers: {
      "Content-Type": f.meta.type,
      "Content-Length": String(f.meta.size),
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${encodeURIComponent(f.meta.name)}"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, max-age=300",
    },
  });
}