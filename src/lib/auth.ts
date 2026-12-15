import crypto from "crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "cs_admin_session";

function sign(value: string) {
  const secret = (process.env.ADMIN_SESSION_SECRET || "dev-secret").trim();
  return crypto.createHmac("sha256", secret).update(value).digest("hex");
}

export function createSessionToken() {
  const payload = `admin:${Date.now()}`;
  return `${payload}.${sign(payload)}`;
}

export function verifySessionToken(token?: string) {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  return sign(payload) === sig;
}

export async function isAdminAuthenticated() {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export { COOKIE_NAME };
