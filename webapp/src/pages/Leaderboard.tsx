import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useLoad } from "../lib/useLoad";
import type { Leaderboard as LeaderboardData } from "../lib/types";
import { Icon } from "../components/Icon";
import { EmptyState, ErrorState, ListSkeleton, PageHeader } from "../components/ui";
import { haptic } from "../lib/telegram";

const RANK_CLS: Record<number, string> = {
  1: "bg-violet-400/15 text-violet-100 border-violet-300/45 shadow-glow-violet",
  2: "bg-slate-300/10 text-slate-200 border-slate-300/30",
  3: "bg-orange-400/10 text-orange-200 border-orange-300/30",
};

export default function Leaderboard() {
  const [type, setType] = useState<"orders" | "friends">("orders");
  const [period, setPeriod] = useState<"month" | "all">("month");

  const path = useMemo(() => `/leaderboard?type=${type}&period=${period}`, [type, period]);
  const { data, error, loading, reload } = useLoad<LeaderboardData>(path);

  const unit = type === "orders" ? "зак." : "друзей";

  return (
    <div>
      <PageHeader title="Рейтинг" subtitle="Только реальные результаты" back="/profile" />

      <div className="space-y-3 px-5">
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              { key: "orders", label: "Заказы", icon: "doc" },
              { key: "friends", label: "Друзья", icon: "friends" },
            ] as const
          ).map((t) => (
            <button
              key={t.key}
              onClick={() => {
                haptic("light");
                setType(t.key);
              }}
              className={`flex items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-sm font-bold transition-colors ${
                type === t.key
                  ? "border-violet-300/45 bg-violet-500/15 text-violet-100 shadow-glow-violet"
                  : "border-royal/25 bg-navy-900/70 text-indigo-300/70"
              }`}
            >
              <Icon name={t.icon} className="h-4 w-4" /> {t.label}
            </button>
          ))}
        </div>
        <div className="flex justify-center gap-2">
          {(
            [
              { key: "month", label: "За месяц" },
              { key: "all", label: "Всё время" },
            ] as const
          ).map((p) => (
            <button
              key={p.key}
              onClick={() => {
                haptic("light");
                setPeriod(p.key);
              }}
              className={`rounded-full border px-4 py-1.5 text-xs font-bold ${
                period === p.key
                  ? "border-violet-300/35 bg-violet-500/10 text-violet-100"
                  : "border-royal/25 bg-navy-900/70 text-indigo-300/75"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="pt-4">
        {error && <ErrorState message={error} onRetry={() => void reload()} />}
        {loading && !data && <ListSkeleton rows={4} />}
        {data && (
          <>
            <section className="px-5">
              <div className="leaderboard-me-card relative flex items-center justify-between overflow-hidden p-4">
                <div className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-violet-500/20 blur-2xl" />
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/15 text-violet-200">
                    <Icon name="trophy" className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-xs text-indigo-300/75">Твоё место</div>
                    <div className="text-lg font-extrabold text-violet-gradient">
                      {data.me.rank != null ? `#${data.me.rank}` : "—"}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-extrabold text-violet-200">{data.me.value}</div>
                  <div className="text-[12px] text-indigo-300/75">{unit}</div>
                </div>
              </div>
            </section>

            {data.me.rank == null && data.rows.length > 0 && (
              <div className="mx-5 mt-3 rounded-2xl border border-violet-300/20 bg-violet-500/[.06] p-3">
                <div className="text-xs font-bold text-indigo-100">Пока вне списка лидеров</div>
                <p className="mt-1 text-[11px] leading-relaxed text-indigo-300/70">
                  Продолжай выполнять предложения или приглашать друзей. В рейтинг попадают только подтверждённые результаты.
                </p>
                <Link to={type === "orders" ? "/catalog" : "/friends"} className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-electric">
                  {type === "orders" ? "Выбрать предложение" : "Пригласить друзей"}
                  <Icon name="chevron-right" className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}

            {data.rows.length === 0 ? (
              <div className="pt-3">
                <EmptyState
                  icon="trophy"
                  title="Пока нет участников"
                  text="Рейтинг строится только по реальным подтверждённым заказам и друзьям с выплатой. Стань первым!"
                />
              </div>
            ) : (
              <section className="space-y-2 px-5 pt-3">
                {data.rows.map((r) => (
                  <div
                    key={`${r.rank}-${r.display}`}
                    className={`leaderboard-row flex items-center gap-3 p-3.5 ${
                      r.is_me ? "border-violet-300/40 shadow-glow-violet" : ""
                    }`}
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border text-sm font-extrabold ${
                        RANK_CLS[r.rank] ?? "border-royal/25 bg-navy-800 text-indigo-300/70"
                      }`}
                    >
                      {r.rank}
                    </span>
                    <div className="min-w-0 flex-1 truncate text-sm font-bold">
                      {r.display}
                      {r.is_me && <span className="ml-2 text-[12px] font-bold text-violet-200">это ты</span>}
                    </div>
                    <div className="shrink-0 text-sm font-extrabold text-gold-gradient">
                      {r.value} <span className="text-[12px] font-semibold text-indigo-300/70">{unit}</span>
                    </div>
                  </div>
                ))}
              </section>
            )}
            <p className="px-5 pb-6 pt-4 text-[12px] leading-relaxed text-indigo-300/70">
              В рейтинге показываются только никнеймы или обезличенные имена. Telegram ID, телефоны и
              другие личные данные не публикуются. Накрутка приводит к блокировке.
            </p>
          </>
        )}
      </div>
    </div>
  );
}