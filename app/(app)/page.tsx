import { requireUser } from "@/lib/auth";
import { getSummary, listParties } from "@/lib/ledger";
import { formatBalance } from "@/lib/money";
import { PartiesPanel } from "@/components/PartiesPanel";

export default async function HomePage() {
  const user = await requireUser();
  const [summary, parties] = await Promise.all([getSummary(user.id), listParties(user.id)]);

  const cards = [
    { label: "All time", value: summary.all, hint: "Everything recorded" },
    { label: "This month", value: summary.month.value, hint: summary.month.label },
    { label: "This week", value: summary.week.value, hint: summary.week.label },
  ];

  return (
    <div className="space-y-10">
      <section>
        <h1 className="mb-6 text-[34px] font-semibold tracking-tight">Net balance</h1>
        <div className="grid gap-4 sm:grid-cols-3">
          {cards.map((c) => (
            <div key={c.label} className="rounded-3xl bg-surface p-6 shadow-card">
              <p className="text-[13px] font-medium text-muted">{c.label}</p>
              <p className="mt-3 text-[26px] font-semibold tracking-tight tabular">{formatBalance(c.value)}</p>
              <p className="mt-1 text-[13px] text-muted">{c.hint}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[13px] text-muted">Dr. means others owe you; Cr. means you owe them.</p>
      </section>

      <PartiesPanel parties={parties} />
    </div>
  );
}
