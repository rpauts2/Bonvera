import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useLoad } from "../lib/useLoad";
import { fmtDate, rub } from "../lib/api";
import type { MyApp } from "../lib/types";
import { Icon } from "../components/Icon";
import { EmptyState, ErrorState, ListSkeleton, PageHeader, StatusBadge } from "../components/ui";
import { haptic } from "../lib/telegram";

const FILTERS = [
  { key: "all", label: "Все" },
  { key: "active", label: "Активные" },
  { key: "confirmed", label: "Подтверждённые" },
  { key: "paid", label: "Выплаченные" },
  { key: "closed", label: "Завершённые" },
] as const;

function matches(a: MyApp, f: string): boolean {
  if (f === "all") return true;
  if (f === "active") return a.status === "new" || a.status === "proof" || a.status === "hold";
  if (f === "confirmed") return a.status === "confirmed";
  if (f === "paid") return a.status === "paid";
  return a.status === "rejected" || a.status === "expired";
}

function nextStep(a: MyApp): { text: string; tone: string; icon: "camera" | "clock" | "check" | "cross" } | null {
  switch (a.status) {
    case "new":
      return a.submitted
        ? { text: "Заявка отправлена — ожидает проверки", tone: "text-violet-200", icon: "clock" }
        : { text: "Нужно загрузить подтверждение", tone: "text-violet-200", icon: "camera" };
    case "proof":
      return { text: "Проверяем подтверждения", tone: "text-violet-200/75", icon: "clock" };
    case "hold":
      return { text: "Ожидаем подтверждения партнёра", tone: "text-amber-200", icon: "clock" };
    case "confirmed":
      return { text: "Награда доступна в кошельке", tone: "text-emerald-300", icon: "check" };
    case "paid":
      return { text: "Средства выплачены", tone: "text-emerald-300", icon: "check" };
    case "rejected":
      return { text: "Открой заявку, чтобы узнать причину", tone: "text-rose-300", icon: "cross" };
    case "expired":
      return { text: "Срок оформления завершён", tone: "text-indigo-300/60", icon: "clock" };
    default:
      return null;
  }
}

function AppCard({ app }: { app: MyApp }) {
  const step = nextStep(app);
  const amount = app.cashback || app.reward;
  const closed = app.status === "paid" || app.status === "rejected" || app.status === "expired";

  return (
    <Link
      to={`/apps/${app.id}`}
      onClick={() => haptic("light")}
      className="myapp-card group block overflow-hidden rounded-[22px] border p-4 transition-all active:scale-[0.99]"
    >
      <div className="flex items-start gap-3">
        <div className="myapp-brand-art relative flex h-[58px] w-[58px] shrink-0 items-center justify-center overflow-hidden rounded-[17px]">
          {app.image_url ? (
            <img src={app.image_url} alt="" className="h-full w-full object-cover" loading="lazy" />
          ) : (
            <span className="text-[26px]">{app.emoji || "★"}</span>
          )}
          <span className="pointer-events-none absolute inset-0 rounded-[17px] border border-white/10" />
        </div>
        <div className="min-w-0 flex-1 pt-0.5">
          <div className="truncate text-[10px] font-extrabold uppercase tracking-[.16em] text-violet-200/65">
            {app.brand}
          </div>
          <div className="mt-1 line-clamp-2 text-[13px] font-extrabold leading-snug text-white">
            {app.offer_name}
          </div>
          <div className="mt-1.5 text-[11px] text-indigo-200/45">Заявка #{app.id} · {fmtDate(app.created)}</div>
        </div>
        <div className="shrink-0 text-right">
          <div className="text-[16px] font-black tracking-tight text-violet-gradient">{app.reward_mode === "percent" && !app.cashback ? app.reward_label : rub(amount)}</div>
          <div className="mt-1 text-[9px] font-bold uppercase tracking-wider text-indigo-200/35">награда</div>
          <Icon name="chevron-right" className="ml-auto mt-2 h-4 w-4 text-violet-200/45 transition-transform group-hover:translate-x-0.5" />
        </div>
      </div>

      <div className="myapp-card-divider my-3" />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <StatusBadge status={app.status} />
        {app.status === "hold" && app.hold_until && (
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-200/75">
            <Icon name="clock" className="h-3 w-3" /> Холд до {fmtDate(app.hold_until)}
          </span>
        )}
      </div>

      {step && (
        <div className={`mt-3 flex items-center gap-2 text-[11px] font-bold ${step.tone}`}>
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white/[.045]">
            <Icon name={step.icon} className="h-3.5 w-3.5" />
          </span>
          <span className="min-w-0 flex-1">{step.text}</span>
          {!closed && <Icon name="chevron-right" className="h-3.5 w-3.5 opacity-50" />}
        </div>
      )}
    </Link>
  );
}

export default function MyApps() {
  const { data, error, reload } = useLoad<MyApp[]>("/apps");
  const [filter, setFilter] = useState<string>("all");

  const counts = useMemo(() => {
    const apps = data ?? [];
    return {
      all: apps.length,
      active: apps.filter((a) => matches(a, "active")).length,
      confirmed: apps.filter((a) => a.status === "confirmed").length,
      paid: apps.filter((a) => a.status === "paid").length,
      closed: apps.filter((a) => matches(a, "closed")).length,
    };
  }, [data]);
  const visible = data?.filter((a) => matches(a, filter)) ?? [];

  return (
    <div className="pb-5">
      <PageHeader
        title="Мои заявки"
        subtitle={data ? `${data.length} ${data.length === 1 ? "заявка" : data.length >= 2 && data.length <= 4 ? "заявки" : "заявок"} · история оформления и выплат` : "История оформления и выплат"}
        back="/profile"
        right={
          <Link to="/catalog" className="myapp-new-button" onClick={() => haptic("light")}>
            <Icon name="plus" className="h-4 w-4" /> Новая
          </Link>
        }
      />

      {data && (
        <section className="px-5 pb-4">
          <div className="myapps-summary grid grid-cols-3 gap-2">
            <div className="myapps-stat">
              <span className="myapps-stat-label">Всего</span>
              <strong>{counts.all}</strong>
              <span className="myapps-stat-foot">заявок</span>
            </div>
            <div className="myapps-stat">
              <span className="myapps-stat-label">В работе</span>
              <strong className="text-violet-200">{counts.active}</strong>
              <span className="myapps-stat-foot">ожидают</span>
            </div>
            <div className="myapps-stat">
              <span className="myapps-stat-label">Выплачено</span>
              <strong className="text-emerald-300">{counts.paid}</strong>
              <span className="myapps-stat-foot">заявок</span>
            </div>
          </div>
        </section>
      )}

      <div className="no-scrollbar flex gap-2 overflow-x-auto px-5 pb-4">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => {
              haptic("light");
              setFilter(f.key);
            }}
            aria-pressed={filter === f.key}
            className={`myapps-filter shrink-0 ${filter === f.key ? "myapps-filter-active" : ""}`}
          >
            {f.label}
            {data && <span className="myapps-filter-count">{counts[f.key]}</span>}
          </button>
        ))}
      </div>

      {error && <ErrorState message={error} onRetry={() => void reload()} />}
      {!data && !error && <ListSkeleton rows={3} />}
      {data && visible.length === 0 && (
        <EmptyState
          icon="doc"
          title={filter === "all" ? "Заявок пока нет" : "В этой категории пусто"}
          text="Выбери предложение в каталоге, выполни условия и загрузи подтверждение — заявка появится здесь."
        />
      )}
      {data && visible.length > 0 && (
        <div className="space-y-3 px-5 pb-6">
          {visible.map((app) => <AppCard key={app.id} app={app} />)}
        </div>
      )}
    </div>
  );
}
