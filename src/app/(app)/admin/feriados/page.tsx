import Link from "next/link";
import { btnSecondary } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { HOLIDAY_SCOPE_LABEL, holidaysInYear } from "@/lib/holidays";
import { formatDateBR, weekdayShort, workDateOf } from "@/lib/time";

export default async function HolidaysPage({
  searchParams,
}: {
  searchParams: Promise<{ ano?: string }>;
}) {
  await requireAdmin();
  const { ano } = await searchParams;
  const current = Number(workDateOf(new Date()).slice(0, 4));
  const year = /^\d{4}$/.test(ano ?? "") && Number(ano) >= 2024 && Number(ano) <= 2100 ? Number(ano) : current;
  const today = workDateOf(new Date());

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Feriados</h1>
          <p className="text-sm text-slate-500">
            O sistema reconhece estes dias sozinho: não contam como falta e, se alguém trabalhar,
            as horas entram como extras no banco de horas.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/admin/feriados?ano=${Math.max(2024, year - 1)}`} className={btnSecondary} aria-label="Ano anterior">
            ←
          </Link>
          <span className="min-w-16 text-center font-medium tabular-nums">{year}</span>
          <Link href={`/admin/feriados?ano=${Math.min(2100, year + 1)}`} className={btnSecondary} aria-label="Próximo ano">
            →
          </Link>
        </div>
      </div>

      <ul className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
        {holidaysInYear(year).map((h) => (
          <li
            key={h.date}
            className={`flex flex-wrap items-center justify-between gap-2 px-4 py-3 ${h.date < today ? "text-slate-400" : ""}`}
          >
            <div>
              <p className="font-medium">{h.name}</p>
              <p className="text-sm">{HOLIDAY_SCOPE_LABEL[h.scope]}</p>
            </div>
            <p className="tabular-nums">
              {formatDateBR(h.date)} <span className="uppercase">{weekdayShort(h.date)}</span>
            </p>
          </li>
        ))}
      </ul>

      <p className="text-xs text-slate-500">
        Carnaval, Quarta-feira de Cinzas, véspera de Natal e de Ano Novo e Dia do Servidor Público
        são pontos facultativos, não feriados; o aniversário de Porto Alegre (26 de março) também
        não é feriado. Se a loja fechar em um desses dias, ou se sair um feriado decretado, lance um
        abono &quot;Feriado ou folga&quot; no relatório do funcionário (Ajustar → Abono do dia).
        Feriado que cai em dia sem jornada (como domingo) não muda nada.
      </p>
    </div>
  );
}
