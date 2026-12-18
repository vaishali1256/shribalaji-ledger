import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { col, getDb } from "./db";

export const SESSION_COOKIE = "ledger_session";
const SESSION_DAYS = 30;

export type CurrentUser = { id: string; username: string; email: string };

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** Creates a session document and returns the raw token to store in the cookie. */
export async function createSession(userId: string): Promise<{ token: string; expiresAt: number }> {
  const db = await getDb();
  const token = randomBytes(32).toString("base64url");
  const now = Date.now();
  const expiresAt = now + SESSION_DAYS * 24 * 60 * 60 * 1000;
  await col<{ userId: string; createdAt: number; expiresAt: Date }>(db, "sessions").insertOne({
    _id: hashToken(token),
    userId,
    createdAt: now,
    expiresAt: new Date(expiresAt),
  });
  return { token, expiresAt };
}

export async function deleteSession(token: string): Promise<void> {
  const db = await getDb();
  await col<{ userId: string }>(db, "sessions").deleteOne({ _id: hashToken(token) });
}

export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const db = await getDb();
  const session = await col<{ userId: string; expiresAt: Date }>(db, "sessions")
    .findOne({ _id: hashToken(token), expiresAt: { $gt: new Date() } }, { projection: { userId: 1 } });
  if (!session) return null;
  const user = await col<{ username: string; email: string }>(db, "users")
    .findOne({ _id: session.userId }, { projection: { username: 1, email: 1 } });
  return user ? { id: user._id, username: user.username, email: user.email } : null;
});

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}
