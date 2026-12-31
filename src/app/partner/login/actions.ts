"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export async function partnerLogin(formData: FormData) {
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "/partner");
  const partnerPassword = process.env.PARTNER_PASSWORD;

  if (!partnerPassword || password !== partnerPassword) {
    redirect(`/partner/login?error=1&next=${encodeURIComponent(next)}`);
  }

  const cookieStore = await cookies();
  cookieStore.set("stone_orchid_partner_auth", partnerPassword, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 90, // 90 days
  });

  redirect(next.startsWith("/") ? next : "/partner");
}
