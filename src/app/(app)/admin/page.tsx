import { and, asc, eq, gte, isNull, lte } from "drizzle-orm";
import { AutoRefresh } from "@/components/auto-refresh";
import { cardClass } from "@/components/ui";
import { db } from "@/db";
import { dayOffs, punches, users, type Punch, type PunchType } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { HOLIDAY_SCOPE_LABEL, holidayOn } from "@/lib/holidays";
import { describePlace } from "@/lib/location";
import { PUNCH_ORDER, PUNCH_SHORT } from "@/lib/punches";
import { formatTime, longDateLabel, workDateOf } from "@/lib/time";

type Status = "working" | "lunch" | "done" | "absent" | "off";

const STATUS_LABEL: Record<Status, string> = {
  working: "Trabalhando",
  lunch: "No almoço",
  done: "Encerrou o dia",
  absent: "Ainda não chegou",
  off: "De folga",
};

const STATUS_STYLE: Record<Status, string> = {
  working: "bg-emerald-100 text-emerald-800",
  lunch: "bg-amber-100 text-amber-800",
  done: "bg-slate-200 text-slate-700",
  absent: "bg-red-50 text-red-700",
  off: "bg-sky-100 text-sky-800",
};

function statusOf(byType: Partial<Record<PunchType, Punch>>): Status {
  if (byType.EXIT) return "done";
  if (byType.LUNCH_OUT && !byType.LUNCH_IN) return "lunch";
  if (byType.ENTRY || byType.LUNCH_IN) return "working";
  return "absent";
}

/** Aviso embaixo do horário quando a batida não foi confirmada na loja. */
function PlaceWarning({ punch }: { punch: Punch | undefined }) {
  const check = punch?.locationCheck;
  if (check !== "OUTSIDE" && check !== "UNCONFIRMED") return null;
  return (
    <span
      className={`mt-0.5 block text-xs font-medium ${check === "OUTSIDE" ? "text-red-700" : "text-amber-700"}`}
    >
      {describePlace(check, punch!.distanceMeters)}
    </span>
  );
}

export default async function AdminHome() {
  await requireAdmin();
  const today = workDateOf(new Date());
  const holiday = holidayOn(today);

  const employees = await db
    .select({ id: users.id, name: users.name })
    .from(users)
    .where(and(eq(users.role, "EMPLOYEE"), eq(users.active, true)))
    .orderBy(asc(users.name));

  const todays = await db
    .select()
    .from(punches)
    .where(and(eq(punches.workDate, today), isNull(punches.voidedAt)));

  // Quem tem abono, atestado ou folga lançada para hoje não está "atrasado".
  const offToday = new Set(
    (
      await db
        .select({ userId: dayOffs.userId })
        .from(dayOffs)
        .where(
          and(isNull(dayOffs.removedAt), lte(dayOffs.startDate, today), gte(dayOffs.endDate, today)),
        )
    ).map((o) => o.userId),
  );

  const rows = employees.map((e) => {
    const byType: Partial<Record<PunchType, Punch>> = {};
    for (const p of todays) if (p.userId === e.id) byType[p.type] = p;
    // Em feriado (ou com folga lançada), quem não bateu ponto está de folga, não "atrasado".
    const status = statusOf(byType);
    const off = status === "absent" && (holiday || offToday.has(e.id));
    return { ...e, byType, status: off ? ("off" as Status) : status };
  });

  const count = (s: Status) => rows.filter((r) => r.status === s).length;

  return (
    <div className="space-y-5">
      <AutoRefresh seconds={60} />
      <div>
        <h1 className="text-xl font-semibold">Hoje</h1>
        <p className="text-sm text-slate-500">{longDateLabel(today)}</p>
      </div>

      {holiday && (
        <p
          role="status"
          className="rounded-lg bg-sky-50 px-3 py-2 text-sm text-sky-800 ring-1 ring-sky-200"
        >
          Hoje é feriado: {holiday.name} ({HOLIDAY_SCOPE_LABEL[holiday.scope]}). Quem não bater o
          ponto não conta como falta, e as horas de quem trabalhar entram como extras.
        </p>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {(["working", "lunch", "done", holiday ? "off" : "absent"] as Status[]).map((s) => (
          <div key={s} className={cardClass}>
            <p className="text-3xl font-semibold tabular-nums">{count(s)}</p>
            <p className="text-sm text-slate-500">{STATUS_LABEL[s]}</p>
          </div>
        ))}
      </div>

      {rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-slate-500">
          Cadastre o primeiro funcionário em &quot;Funcionários&quot; para começar.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="bg-slate-100 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-3 py-2">Funcionário</th>
                {PUNCH_ORDER.map((t) => (
                  <th key={t} className="px-3 py-2 text-center">
                    {PUNCH_SHORT[t]}
                  </th>
                ))}
                <th className="px-3 py-2">Situação</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-slate-200">
                  <td className="px-3 py-2.5 font-medium">{r.name}</td>
                  {PUNCH_ORDER.map((t) => (
                    <td key={t} className="px-3 py-2.5 text-center tabular-nums">
                      {r.byType[t] ? formatTime(r.byType[t]!.at) : <span className="text-slate-300">—</span>}
                      <PlaceWarning punch={r.byType[t]} />
                    </td>
                  ))}
                  <td className="px-3 py-2.5">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_STYLE[r.status]}`}>
                      {STATUS_LABEL[r.status]}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
