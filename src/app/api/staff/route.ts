import { isSameOrigin } from "@/lib/origin";
import { NextRequest, NextResponse } from "next/server";
import { login, logout, registerDriver, sessionCookie, setDriverAccess, staffFor } from "@/lib/database";

const reject = (error: string, status: number) => NextResponse.json({ error }, { status });
const staffPage = (role: string) => role === "dispatcher" ? "/dispatch" : "/driver";

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return reject("Open ZimFleet at its current web address and try again.", 403);
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) return reject("Invalid request.", 400);
  const existing = request.cookies.get(sessionCookie)?.value;
  if (body.action === "logout") {
    await logout(existing);
    const response = NextResponse.json({ ok: true });
    response.cookies.delete(sessionCookie);
    return response;
  }

  if (body.action === "setDriverAccess") {
    const staff = await staffFor(existing);
    if (!staff) return reject("Log in to manage driver access.", 401);
    if (staff.role !== "dispatcher") return reject("Only dispatchers can manage driver access.", 403);
    if (typeof body.username !== "string" || typeof body.enabled !== "boolean") return reject("Invalid account request.", 400);
    if (!await setDriverAccess(body.username, body.enabled)) return reject("Driver account not found.", 404);
    return NextResponse.json({ ok: true });
  }

  const username = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!/^[a-z0-9._-]{1,64}$/.test(username) || !password || password.length > 128) {
    return reject("Enter a valid username and password.", 400);
  }

  const signingUp = body.action === "signup";
  if (signingUp) {
    if ((process.env.ZIMFLEET_DRIVER_SIGNUP ?? (process.env.VERCEL ? "closed" : "open")) === "closed") return reject("Driver sign-up is currently closed. Contact dispatch to get an account.", 403);
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!name || name.length > 100 || password.length < 12) {
      return reject("Enter your name and a password of at least 12 characters.", 400);
    }
    if (!await registerDriver({ username, name, password })) {
      return reject("That username is already taken. Choose another one.", 409);
    }
  } else if (body.action !== undefined && body.action !== "login") {
    return reject("Invalid request.", 400);
  }

  const priorRole = body.role === "driver" || body.role === "dispatcher" ? body.role : undefined;
  const session = await login(username, password, signingUp ? undefined : priorRole);
  if (!session) return reject("Log in failed. Check your username and password, or try again in 15 minutes.", 401);
  const account = await staffFor(session);
  if (!account) {
    await logout(session);
    return reject("Your session could not be started. Please log in again.", 500);
  }
  await logout(existing);
  const response = NextResponse.json({ destination: staffPage(account.role) });
  response.cookies.set(sessionCookie, session, {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: 28_800,
    secure: Boolean(process.env.VERCEL) || request.nextUrl.protocol === "https:" || process.env.ZIMFLEET_SECURE_COOKIE === "1",
  });
  return response;
}
