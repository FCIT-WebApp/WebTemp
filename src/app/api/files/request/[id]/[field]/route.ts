import { NextResponse } from "next/server";
import { getActingUser } from "@/server/auth";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string; field: string }> }) {
  const { id, field } = await params;
  if (!/^[A-Za-z0-9_.:-]{1,128}$/.test(id) || !/^[A-Za-z0-9_-]{1,40}$/.test(field)) return new NextResponse("Not found", { status: 404 });
  const user = await getActingUser();
  if (!user) return new NextResponse("Not found", { status: 404 });

  const { demoList } = await import("@/server/demo/records");
  const { readUpload } = await import("@/server/demo/store");
  const res = await demoList(user, "requests");
  const req = res.ok ? (res.items ?? []).find((r) => r.id === id) : null;
  const ref = (req?.data as Record<string, { kind?: string; id?: string }> | undefined)?.[field];
  if (!ref || ref.kind !== "attachment" || !ref.id) return new NextResponse("Not found", { status: 404 });
  const f = await readUpload(ref.id);
  if (!f) return new NextResponse("Not found", { status: 404 });
  return new NextResponse(new Uint8Array(f.data), {
    headers: {
      "Content-Type": f.meta.type, "Content-Length": String(f.meta.size),
      "Content-Disposition": `inline; filename="${encodeURIComponent(f.meta.name)}"`,
      "X-Content-Type-Options": "nosniff", "Cache-Control": "private, no-store",
    },
  });
}