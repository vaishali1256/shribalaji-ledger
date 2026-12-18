"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { deleteParty, deleteTransaction } from "@/app/actions";
import { formatDate } from "@/lib/dates";
import type { LedgerRow } from "@/lib/ledger";
import { formatBalance, formatPlain } from "@/lib/money";
import { DeleteButton } from "./DeleteButton";
import { Modal } from "./Modal";
import { PartyForm } from "./PartyForm";
import { TransactionForm, type EntryDraft } from "./TransactionForm";
import { primaryBtn, secondaryBtn } from "./ui";

type ModalState =
  | { kind: "none" }
  | { kind: "party" }
  | { kind: "entry"; entry?: EntryDraft };

const cell = "px-3 py-3.5 align-middle whitespace-nowrap";
const num = `${cell} text-right tabular`;

export function LedgerView({
  party,
  rows,
  today,
}: {
  party: { id: string; name: string; phone: string | null };
  rows: LedgerRow[];
  today: string;
}) {
  const [modal, setModal] = useState<ModalState>({ kind: "none" });
  const close = useCallback(() => setModal({ kind: "none" }), []);

  const balance = rows.length ? rows[rows.length - 1].balance : 0;
  const totalDr = rows.reduce((s, r) => s + (r.debit ?? 0), 0);
  const totalCr = rows.reduce((s, r) => s + (r.credit ?? 0), 0);

  const toDraft = (r: LedgerRow): EntryDraft => {
    const total = (r.debit ?? r.credit) ?? 0;
    return {
      id: r.id,
      txnDate: r.txnDate,
      particulars: r.particulars,
      cbFolio: r.cbFolio,
      side: r.debit !== null ? "debit" : "credit",
      gstRate: r.gstRate,
      amount: formatPlain(total - r.gstPaise),
    };
  };

  const editingEntry = modal.kind === "entry" ? modal.entry : undefined;

  return (
    <div className="space-y-8">
      <Link href="/" className="inline-flex items-center gap-1.5 text-[14px] font-medium text-accent">
        <svg width="8" height="14" viewBox="0 0 8 14" aria-hidden>
          <path d="M7 1L1 7l6 6" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        </svg>
        Parties
      </Link>

      <section className="flex flex-wrap items-end justify-between gap-6">
        <div className="min-w-0">
          <h1 className="truncate text-[34px] font-semibold tracking-tight">{party.name}</h1>
          <p className="mt-1 text-[15px] text-muted">
            {party.phone ? `${party.phone} · ` : ""}
            Balance <span className="font-semibold text-ink tabular">{formatBalance(balance)}</span>
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => setModal({ kind: "party" })} className={secondaryBtn}>
            Edit party
          </button>
          <button type="button" onClick={() => setModal({ kind: "entry" })} className={primaryBtn}>
            Add entry
          </button>
        </div>
      </section>

      <section className="overflow-hidden rounded-3xl bg-surface shadow-card">
        {rows.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-[17px] font-medium">No entries yet</p>
            <p className="mt-1 text-[14px] text-muted">Add a cash or GST entry to start the ledger.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-[14px]">
              <thead>
                <tr className="border-b border-hairline text-left text-[12px] font-medium uppercase tracking-wide text-muted">
                  <th className={`${cell} pl-6`}>Date</th>
                  <th className={cell}>Particulars</th>
                  <th className={cell}>C.B. Folio</th>
                  <th className={`${cell} text-right`}>GST %</th>
                  <th className={`${cell} text-right`}>Debit</th>
                  <th className={`${cell} text-right`}>Credit</th>
                  <th className={`${cell} text-right`}>Balance</th>
                  <th className={`${cell} pr-6`}>Dr./Cr.</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr
                    key={r.id}
                    onClick={() => setModal({ kind: "entry", entry: toDraft(r) })}
                    className="cursor-pointer border-b border-hairline transition last:border-0 hover:bg-surface-2"
                  >
                    <td className={`${cell} pl-6 text-muted`}>{formatDate(r.txnDate)}</td>
                    <td className={`${cell} max-w-[280px] truncate font-medium`}>{r.particulars}</td>
                    <td className={`${cell} text-muted`}>{r.cbFolio ?? "—"}</td>
                    <td className={`${num} text-muted`}>{r.gstRate !== null ? `${r.gstRate}%` : "—"}</td>
                    <td className={num}>{r.debit !== null ? formatPlain(r.debit) : ""}</td>
                    <td className={num}>{r.credit !== null ? formatPlain(r.credit) : ""}</td>
                    <td className={num}>{formatPlain(Math.abs(r.balance))}</td>
                    <td className={`${cell} pr-6 text-muted`}>{r.balance === 0 ? "—" : r.balance > 0 ? "Dr" : "Cr"}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-surface-2 text-[13px] font-semibold">
                  <td colSpan={4} className={`${cell} pl-6 text-muted`}>
                    Totals
                  </td>
                  <td className={num}>{formatPlain(totalDr)}</td>
                  <td className={num}>{formatPlain(totalCr)}</td>
                  <td className={num}>{formatPlain(Math.abs(balance))}</td>
                  <td className={`${cell} pr-6`}>{balance === 0 ? "—" : balance > 0 ? "Dr" : "Cr"}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </section>

      <p className="text-[13px] text-muted">
        Debit and credit show the posted total, including GST. Click any row to edit it.
      </p>

      <Modal open={modal.kind === "party"} title="Edit party" onClose={close}>
        {modal.kind === "party" && (
          <div className="space-y-8">
            <PartyForm party={party} onDone={close} />
            <div className="border-t border-hairline pt-6">
              <DeleteButton
                label="Delete party"
                question="This removes all of its entries too."
                action={() => deleteParty(party.id)}
              />
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={modal.kind === "entry"}
        title={editingEntry ? "Edit entry" : "New entry"}
        onClose={close}
      >
        {modal.kind === "entry" && (
          <div className="space-y-8">
            <TransactionForm partyId={party.id} entry={editingEntry} today={today} onDone={close} />
            {editingEntry && (
              <div className="border-t border-hairline pt-6">
                <DeleteButton
                  label="Delete entry"
                  question="Delete this entry?"
                  action={() => deleteTransaction(editingEntry.id, party.id)}
                  onDone={close}
                />
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
