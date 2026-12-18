import { getDb } from "./db";
import { monthRange, todayISO, weekRange } from "./dates";

export type Party = {
  id: string;
  name: string;
  phone: string | null;
  /** Net balance in paise: debit minus credit. Positive = Dr, negative = Cr. */
  balance: number;
  lastDate: string | null;
};

export type LedgerRow = {
  id: string;
  txnDate: string;
  particulars: string;
  cbFolio: string | null;
  debit: number | null;
  credit: number | null;
  gstRate: number | null;
  gstPaise: number;
  /** Running balance after this row, paise (positive = Dr). */
  balance: number;
};

export type Summary = {
  all: number;
  month: { value: number; label: string };
  week: { value: number; label: string };
};

export async function listParties(userId: string): Promise<Party[]> {
  const db = await getDb();
  const [parties, totals] = await Promise.all([
    db
      .collection<{ _id: string; name: string; phone: string | null }>("parties")
      .find({ userId, deletedAt: null }, { projection: { name: 1, phone: 1 } })
      .collation({ locale: "en", strength: 2 })
      .sort({ name: 1 })
      .toArray(),
    db
      .collection("transactions")
      .aggregate<{ _id: string; balance: number; lastDate: string }>([
        { $match: { userId, deletedAt: null } },
        {
          $group: {
            _id: "$partyId",
            balance: { $sum: { $subtract: [{ $ifNull: ["$debitPaise", 0] }, { $ifNull: ["$creditPaise", 0] }] } },
            lastDate: { $max: "$txnDate" },
          },
        },
      ])
      .toArray(),
  ]);

  const byParty = new Map(totals.map((t) => [t._id, t]));
  return parties.map((p) => {
    const t = byParty.get(p._id);
    return {
      id: p._id,
      name: p.name,
      phone: p.phone,
      balance: t?.balance ?? 0,
      lastDate: t?.lastDate ?? null,
    };
  });
}

export async function getParty(userId: string, partyId: string) {
  const db = await getDb();
  const doc = await db
    .collection<{ _id: string; name: string; phone: string | null }>("parties")
    .findOne({ _id: partyId, userId, deletedAt: null }, { projection: { name: 1, phone: 1 } });
  return doc ? { id: doc._id, name: doc.name, phone: doc.phone } : undefined;
}

export async function listLedger(userId: string, partyId: string): Promise<LedgerRow[]> {
  const db = await getDb();
  const docs = await db
    .collection<{
      _id: string;
      txnDate: string;
      particulars: string;
      cbFolio: string | null;
      debitPaise: number | null;
      creditPaise: number | null;
      gstRate: number | null;
      gstPaise: number;
    }>("transactions")
    .find({ userId, partyId, deletedAt: null })
    .sort({ txnDate: 1, createdAt: 1 })
    .toArray();

  let running = 0;
  return docs.map((d) => {
    const debit = d.debitPaise ?? null;
    const credit = d.creditPaise ?? null;
    running += (debit ?? 0) - (credit ?? 0);
    return {
      id: d._id,
      txnDate: d.txnDate,
      particulars: d.particulars,
      cbFolio: d.cbFolio,
      debit,
      credit,
      gstRate: d.gstRate,
      gstPaise: d.gstPaise,
      balance: running,
    };
  });
}

async function netBetween(userId: string, start: string | null, end: string | null): Promise<number> {
  const db = await getDb();
  const match: Record<string, unknown> = { userId, deletedAt: null };
  if (start || end) {
    const range: Record<string, string> = {};
    if (start) range.$gte = start;
    if (end) range.$lte = end;
    match.txnDate = range;
  }
  const [row] = await db
    .collection("transactions")
    .aggregate<{ net: number }>([
      { $match: match },
      {
        $group: {
          _id: null,
          net: { $sum: { $subtract: [{ $ifNull: ["$debitPaise", 0] }, { $ifNull: ["$creditPaise", 0] }] } },
        },
      },
    ])
    .toArray();
  return row?.net ?? 0;
}

export async function getSummary(userId: string, today = todayISO()): Promise<Summary> {
  const month = monthRange(today);
  const week = weekRange(today);
  const [all, monthValue, weekValue] = await Promise.all([
    netBetween(userId, null, null),
    netBetween(userId, month.start, month.end),
    netBetween(userId, week.start, week.end),
  ]);
  return {
    all,
    month: { value: monthValue, label: month.label },
    week: { value: weekValue, label: week.label },
  };
}
