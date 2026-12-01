import { useMemo, useState } from "react";
import { useLoad } from "../lib/useLoad";
import { fmtDateTime, rub } from "../lib/api";
import type { WalletEntry } from "../lib/types";
import { Icon } from "../components/Icon";
import { EmptyState, ErrorState, ListSkeleton, PageHeader } from "../components/ui";
import { haptic } from "../lib/telegram";

const FILTERS = [
  { key: "all", label: "Все" },
  { key: "in", label: "Начисления" },
  { key: "out", label: "Списания" },
  { key: "bonus", label: "Бонусы" },
  { key: "ref", label: "Реферальные" },
] as const;

function matches(e: WalletEntry, f: string): boolean {
  if (f === "all") return true;
  if (f === "in") return e.amount > 0;
  if (f === "out") return e.amount < 0;
  if (f === "bonus") return e.kind.startsWith("task");
  return e.kind.startsWith("ref");
}

function entryIcon(e: WalletEntry): "arrow-up" | "arrow-down" | "gift" | "friends" {
  if (e.kind.startsWith("task")) return "gift";
  if (e.kind.startsWith("ref")) return "friends";
  return e.amount >= 0 ? "arrow-down" : "arrow-up";
}

export default function History() {
  const { data, error, reload } = useLoad<WalletEntry[]>("/wallet/entries");
  const [filter, setFilter] = useState<string>("all");

  const counts = useMemo(() => {
    const entries = data ?? [];
    return {
      all: entries.length,
      in: entries.filter((e) => e.amount > 0).length,
      out: entries.filter((e) => e.amount < 0).length,
      bonus: entries.filter((e) => e.kind.startsWith("task")).length,
      ref: entries.filter((e) => e.kind.startsWith("ref")).length,
    };
  }, [data]);
  const totals = useMemo(() => {
    const entries = data ?? [];
    return {
      incoming: entries.reduce((sum, e) => sum + Math.max(0, e.amount), 0),
      outgoing: entries.reduce((sum, e) => sum + Math.max(0, -e.amount), 0),
    };
  }, [data]);
  const visible = data?.filter((e) => matches(e, filter)) ?? [];

  return (
    <div className="pb-5">
      <PageHeader title="История операций" subtitle="Все движения средств в кошельке" back="/wallet" />

      {data && (
        <section className="px-5 pb-4">
          <div className="wallet-history-summary grid grid-cols-2 gap-3">
            <div className="wallet-history-total">
              <span className="wallet-history-total-label">Начисления</span>
              <strong className="text-emerald-300">+{rub(totals.incoming)}</strong>
              <span className="wallet-history-total-foot">{counts.in} операций</span>
            </div>
            <div className="wallet-history-total">
              <span className="wallet-history-total-label">Списания</span>
              <strong className="text-rose-300">−{rub(totals.outgoing)}</strong>
              <span className="wallet-history-total-foot">{counts.out} операций</span>
            </div>
          </div>
          <p className="mt-2 px-1 text-[9px] text-indigo-200/35">Итоги по операциям, загруженным в эту историю</p>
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
      {!data && !error && <ListSkeleton rows={5} />}
      {data && visible.length === 0 && (
        <EmptyState
          icon="clock"
          title="Операций нет"
          text="Здесь появятся начисления за заказы, бонусы, реферальные комиссии и выводы."
        />
      )}
      {data && visible.length > 0 && (
        <div className="space-y-2 px-5 pb-6">
          {visible.map((e) => {
            const positive = e.amount >= 0;
            return (
              <div key={e.id} className="wallet-history-row flex items-center gap-3 rounded-[18px] border p-3.5">
                <div className={`wallet-history-icon ${positive ? "wallet-history-icon-in" : "wallet-history-icon-out"}`}>
                  <Icon name={entryIcon(e)} className="h-[18px] w-[18px]" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[12px] font-extrabold text-white">{e.kind_ru}</div>
                  <div className="mt-0.5 truncate text-[10px] text-indigo-200/55">{e.note}</div>
                  <div className="mt-1 text-[9px] font-medium text-indigo-200/35">{fmtDateTime(e.created)}</div>
                </div>
                <div className={`shrink-0 text-right text-[13px] font-black ${positive ? "text-emerald-300" : "text-rose-300"}`}>
                  {positive ? "+" : "−"}{rub(Math.abs(e.amount))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
