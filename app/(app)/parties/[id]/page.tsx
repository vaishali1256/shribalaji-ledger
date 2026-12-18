import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { todayISO } from "@/lib/dates";
import { getParty, listLedger } from "@/lib/ledger";
import { LedgerView } from "@/components/LedgerView";

export default async function PartyPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const party = await getParty(user.id, id);
  if (!party) notFound();

  const rows = await listLedger(user.id, party.id);
  return <LedgerView party={party} rows={rows} today={todayISO()} />;
}
