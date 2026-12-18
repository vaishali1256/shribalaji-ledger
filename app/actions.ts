"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, createSession, deleteSession, requireUser } from "@/lib/auth";
import { col, getDb } from "@/lib/db";
import { isValidISODate } from "@/lib/dates";
import { getParty } from "@/lib/ledger";
import { parseGstRate, parseMoney, splitGst } from "@/lib/money";
import { verifyPassword } from "@/lib/password";
import type { FormState } from "@/lib/types";
import { newId, str } from "@/lib/validate";

const MAX_NAME = 120;
const MAX_TEXT = 300;

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const identifier = str(formData, "identifier").toLowerCase();
  const password = typeof formData.get("password") === "string" ? (formData.get("password") as string) : "";
  if (!identifier || !password) return { error: "Enter your username and password." };

  const db = await getDb();
  const user = await col<{ passwordHash: string }>(db, "users")
    .findOne({ $or: [{ username: identifier }, { email: identifier }] }, { projection: { passwordHash: 1 } });

  const ok = user ? await verifyPassword(password, user.passwordHash) : false;
  if (!user || !ok) return { error: "Incorrect username or password." };

  const { token, expiresAt } = await createSession(user._id);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(expiresAt),
  });
  redirect("/");
}

export async function logout(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await deleteSession(token);
  jar.delete(SESSION_COOKIE);
  redirect("/login");
}

export async function saveParty(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const id = str(formData, "id");
  const name = str(formData, "name");
  const phone = str(formData, "phone");

  const fieldErrors: Record<string, string> = {};
  if (!name) fieldErrors.name = "Name is required.";
  else if (name.length > MAX_NAME) fieldErrors.name = `Keep it under ${MAX_NAME} characters.`;
  if (phone.length > 30) fieldErrors.phone = "Phone number is too long.";
  if (Object.keys(fieldErrors).length) return { fieldErrors };

  const db = await getDb();
  const parties = col<{ userId: string; name: string; phone: string | null; deletedAt: Date | null; createdAt?: Date; updatedAt: Date }>(db, "parties");
  const now = new Date();
  if (id) {
    const res = await parties.updateOne(
      { _id: id, userId: user.id, deletedAt: null },
      { $set: { name, phone: phone || null, updatedAt: now } },
    );
    if (res.matchedCount === 0) return { error: "That party no longer exists." };
  } else {
    await parties.insertOne({
      _id: newId(),
      userId: user.id,
      name,
      phone: phone || null,
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    });
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteParty(id: string): Promise<FormState> {
  const user = await requireUser();
  const db = await getDb();
  // Soft delete: rows are kept with deletedAt set, so they can be restored.
  const now = new Date();
  const res = await col<{ userId: string; deletedAt: Date | null }>(db, "parties").updateOne(
    { _id: id, userId: user.id, deletedAt: null },
    { $set: { deletedAt: now } },
  );
  if (res.matchedCount === 0) return { error: "That party no longer exists." };
  // Entries go with their party, stamped with the same time so a restore can find them.
  await col<{ userId: string; partyId: string; deletedAt: Date | null }>(db, "transactions").updateMany(
    { partyId: id, userId: user.id, deletedAt: null },
    { $set: { deletedAt: now } },
  );
  revalidatePath("/", "layout");
  redirect("/");
}

export async function saveTransaction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const id = str(formData, "id");
  const partyId = str(formData, "partyId");
  const txnDate = str(formData, "txnDate");
  const particulars = str(formData, "particulars");
  const cbFolio = str(formData, "cbFolio");
  const side = str(formData, "side");
  const entryType = str(formData, "entryType");
  const amountRaw = str(formData, "amount");
  const gstRaw = str(formData, "gstRate");

  if (!(await getParty(user.id, partyId))) return { error: "Choose a valid party." };

  const fieldErrors: Record<string, string> = {};
  if (!isValidISODate(txnDate)) fieldErrors.txnDate = "Enter a valid date.";
  if (!particulars) fieldErrors.particulars = "Particulars are required.";
  else if (particulars.length > MAX_TEXT) fieldErrors.particulars = `Keep it under ${MAX_TEXT} characters.`;
  if (cbFolio.length > 50) fieldErrors.cbFolio = "C.B. folio is too long.";
  if (side !== "debit" && side !== "credit") fieldErrors.side = "Choose Dr. or Cr.";

  const base = parseMoney(amountRaw);
  if (base === null) fieldErrors.amount = "Enter an amount greater than zero.";

  let gstRate: number | null = null;
  if (entryType === "gst") {
    gstRate = parseGstRate(gstRaw);
    if (gstRate === null) fieldErrors.gstRate = "Enter a GST rate between 0 and 100.";
  } else if (entryType !== "cash") {
    fieldErrors.entryType = "Choose Cash or GST.";
  }

  if (Object.keys(fieldErrors).length || base === null) return { fieldErrors };

  const { gst, total } = splitGst(base, gstRate);
  const fields = {
    txnDate,
    particulars,
    cbFolio: cbFolio || null,
    debitPaise: side === "debit" ? total : null,
    creditPaise: side === "credit" ? total : null,
    gstRate,
    gstPaise: gst,
  };
  const now = new Date();
  const db = await getDb();
  const transactions = col<{ userId: string; partyId: string; txnDate: string; particulars: string; cbFolio: string | null; debitPaise: number | null; creditPaise: number | null; gstRate: number | null; gstPaise: number; deletedAt: Date | null; createdAt?: Date; updatedAt: Date }>(db, "transactions");

  if (id) {
    const res = await transactions.updateOne(
      { _id: id, userId: user.id, partyId, deletedAt: null },
      { $set: { ...fields, updatedAt: now } },
    );
    if (res.matchedCount === 0) return { error: "That entry no longer exists." };
  } else {
    await transactions.insertOne({
      _id: newId(),
      userId: user.id,
      partyId,
      ...fields,
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    });
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteTransaction(id: string, partyId: string): Promise<FormState> {
  const user = await requireUser();
  const db = await getDb();
  // Soft delete: the row is kept with deletedAt set, so it can be restored.
  const res = await col<{ userId: string; partyId: string; deletedAt: Date | null }>(db, "transactions").updateOne(
    { _id: id, userId: user.id, partyId, deletedAt: null },
    { $set: { deletedAt: new Date() } },
  );
  if (res.matchedCount === 0) return { error: "That entry no longer exists." };
  revalidatePath("/", "layout");
  return { ok: true };
}
