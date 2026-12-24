import { NextResponse } from "next/server";

export async function GET() {
  const accessKey = process.env.NEXT_PUBLIC_WEB3FORMS_ACCESS_KEY ?? process.env.WEB3FORMS_ACCESS_KEY;

  if (!accessKey) {
    return NextResponse.json({ error: "Email service is not configured." }, { status: 500 });
  }

  return NextResponse.json({ accessKey });
}
