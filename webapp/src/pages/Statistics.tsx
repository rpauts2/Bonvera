import { Link } from "react-router-dom";
import { useLoad } from "../lib/useLoad";
import { fmtDateTime, rub } from "../lib/api";
import type { Dashboard, WalletData } from "../lib/types";
import { Icon } from "../components/Icon";
import { EmptyState, ErrorState, ListSkeleton, PageHeader, SectionTitle } from "../components/ui";

export default function Statistics() {
  const dashboard = useLoad<Dashboard>("/dashboard");
  const wallet = useLoad<WalletData>("/wallet");
  const error = dashboard.error ?? wallet.error;

  if (dashboard.loading || wallet.loading) {
    return <div><PageHeader title="Статистика" subtitle="Твои результаты в BONVERA" back="/" /><ListSkeleton rows={4} /></div>;
  }

  if (error || !dashboard.data || !wallet.data) {
    return <div><PageHeader title="Статистика" subtitle="Твои результаты в BONVERA" back="/" /><ErrorState message={error ?? "Не удалось загрузить статистику"} onRetry={() => { void dashboard.reload(); void wallet.reload(); }} /></div>;
  }

  const d = dashboard.data;
  const w = wallet.data;
  const pending = w.summary.pending_setup + w.summary.review + w.summary.hold;
  const stats = [
    { label: "Приглашено", value: String(d.referral.invited), icon: "friends" as const, tone: "text-cyan-300" },
    { label: "Активных друзей", value: String(d.referral.qualified), icon: "check" as const, tone: "text-emerald-glow" },
    { label: "Заработано всего", value: rub(w.summary.paid_total + w.summary.available + pending), icon: "coin" as const, tone: "text-gold" },
    { label: "Уже выплачено", value: rub(w.summary.paid_total), icon: "wallet" as const, tone: "text-emerald-glow" },
    { label: "Доступно", value: rub(w.summary.available), icon: "arrow-up" as const, tone: "text-violet-200" },
    { label: "Ожидает подтверждения", value: rub(pending), icon: "clock" as const, tone: "text-amber-300" },
  ];

  return (
    <div>
      <PageHeader title="Статистика" subtitle="Твои результаты в BONVERA" back="/" />
      <section className="px-5">
        <div className="home-hero rounded-3xl border border-violet-300/20 p-5">
          <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-violet-200/75">Общий заработок</div>
          <div className="mt-2 text-4xl font-black tracking-tight text-white">
            {rub(w.summary.paid_total + w.summary.available + pending)}
          </div>
          <p className="mt-2 text-[12px] leading-relaxed text-indigo-100/70">Сумма выплаченных, доступных и ожидающих подтверждения вознаграждений</p>
          <Link to="/leaderboard" className="mt-4 inline-flex items-center gap-2 text-[12px] font-bold text-violet-200">
            Посмотреть рейтинг <Icon name="chevron-right" className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <section className="mt-3 grid grid-cols-2 gap-3 px-5">
        {stats.map((item) => (
          <div key={item.label} className="card-glass min-w-0 p-4">
            <div className="flex items-center gap-2 text-[11px] text-indigo-300/70">
              <Icon name={item.icon} className={`h-4 w-4 shrink-0 ${item.tone}`} />
              <span>{item.label}</span>
            </div>
            <div className={`mt-2 break-words text-xl font-extrabold tabular-nums ${item.tone}`}>{item.value}</div>
          </div>
        ))}
      </section>

      <SectionTitle action={<Link to="/friends" className="text-xs font-bold text-violet-200">Рефералы</Link>}>Реферальная программа</SectionTitle>
      <section className="px-5">
        <div className="card-glass p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-[12px] text-indigo-300/70">Начислено с друзей</div>
              <div className="mt-1 text-2xl font-extrabold text-gold-gradient">{rub(w.summary.referral_earned)}</div>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-200">
              <Icon name="friends" className="h-6 w-6" />
            </div>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-navy-800">
            <div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-400" style={{ width: `${d.referral.invited ? Math.min(100, d.referral.qualified / d.referral.invited * 100) : 0}%` }} />
          </div>
          <div className="mt-2 flex justify-between text-[10px] text-indigo-300/60">
            <span>{d.referral.qualified} активных</span><span>{d.referral.invited} приглашено</span>
          </div>
        </div>
      </section>

      <SectionTitle action={<Link to="/history" className="text-xs font-bold text-violet-200">Вся история</Link>}>Последние операции</SectionTitle>
      {w.entries.length === 0 ? (
        <EmptyState icon="clock" title="Операций пока нет" text="Начисления и выплаты появятся здесь после подтверждения первых заявок." />
      ) : (
        <div className="space-y-2 px-5 pb-6">
          {w.entries.slice(0, 8).map((entry) => (
            <div key={entry.id} className="card-glass flex items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <div className="truncate text-[12px] font-bold">{entry.kind_ru}</div>
                <div className="truncate text-[10px] text-indigo-300/60">{entry.note}</div>
                <div className="mt-1 text-[10px] text-indigo-300/40">{fmtDateTime(entry.created)}</div>
              </div>
              <div className={`shrink-0 text-sm font-extrabold ${entry.amount >= 0 ? "text-emerald-glow" : "text-rose-alert"}`}>
                {entry.amount >= 0 ? "+" : "−"}{rub(Math.abs(entry.amount))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
