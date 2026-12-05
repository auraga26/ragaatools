import { timingSafeEqual } from "crypto";

// Admin API dicek lewat header "x-admin-key" yang harus sama dengan ADMIN_PASSWORD.
export function isAdmin(req) {
  const expected = process.env.ADMIN_PASSWORD || "";
  const given = req.headers.get("x-admin-key") || "";
  if (!expected || given.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(given), Buffer.from(expected));
}

export const unauthorized = () => Response.json({ error: "Password admin salah" }, { status: 401 });

