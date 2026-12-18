"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import type { Party } from "@/lib/ledger";
import { formatBalance } from "@/lib/money";
import { formatDate } from "@/lib/dates";
import { Modal } from "./Modal";
import { PartyForm } from "./PartyForm";
import { primaryBtn } from "./ui";

export function PartiesPanel({ parties }: { parties: Party[] }) {
  const [adding, setAdding] = useState(false);
  const close = useCallback(() => setAdding(false), []);

  return (
    <section>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-[22px] font-semibold tracking-tight">Parties</h2>
        <button type="button" onClick={() => setAdding(true)} className={primaryBtn}>
          Add party
        </button>
      </div>

      {parties.length === 0 ? (
        <div className="rounded-3xl bg-surface px-6 py-14 text-center shadow-card">
          <p className="text-[17px] font-medium">No parties yet</p>
          <p className="mt-1 text-[14px] text-muted">Add a party or firm to start recording entries.</p>
        </div>
      ) : (
        <ul className="overflow-hidden rounded-3xl bg-surface shadow-card divide-y divide-hairline">
          {parties.map((p) => (
            <li key={p.id}>
              <Link
                href={`/parties/${p.id}`}
                className="flex items-center justify-between gap-4 px-6 py-4 transition hover:bg-surface-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-[16px] font-medium">{p.name}</p>
                  <p className="mt-0.5 text-[13px] text-muted">
                    {p.lastDate ? `Last entry ${formatDate(p.lastDate)}` : "No entries yet"}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span className="text-[16px] font-semibold tabular">{formatBalance(p.balance)}</span>
                  <svg width="8" height="14" viewBox="0 0 8 14" className="text-muted" aria-hidden>
                    <path d="M1 1l6 6-6 6" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" />
                  </svg>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Modal open={adding} title="New party" onClose={close}>
        {adding && <PartyForm onDone={close} />}
      </Modal>
    </section>
  );
}
