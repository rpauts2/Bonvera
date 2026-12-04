import { useCallback, useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { api, fmtDateTime, rub } from "../lib/api";
import type { Dashboard } from "../lib/types";
import { useSession } from "../state/session";
import { Icon } from "../components/Icon";
import { OfferCard } from "../components/OfferCard";
import { ErrorState, ProgressBar, SectionTitle } from "../components/ui";
import { haptic, hapticNotify, openExternal, showAlert } from "../lib/telegram";
import { isOnboarded } from "../lib/onboarding";

/**
 * The home screen.
 *
 * `initialData` allows the screen to be rendered with an already loaded
 * dashboard (server-side rendering and tests). In the app the data always
 * comes from `/api/v1/dashboard`.
 */
export default function Home({ initialData }: { initialData?: Dashboard } = {}) {
  const { user } = useSession();
  // Флаг читаем один раз при монтировании: редирект не должен зависеть от
  // повторных рендеров и дёргать localStorage на каждый из них.
  const [needsOnboarding] = useState(() => !isOnboarded());
  const [data, setData] = useState<Dashboard | null>(initialData ?? null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await api.get<Dashboard>("/dashboard"));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка загрузки");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function copyRef() {
    if (!data?.ref_link) return;
    try {
      await navigator.clipboard.writeText(data.ref_link);
      setCopied(true);
      hapticNotify("success");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showAlert("Скопируй ссылку вручную: " + data.ref_link);
    }
  }

  // Первый запуск — сначала онбординг. Проверка стоит после всех хуков и
  // выше любых условных return, поэтому порядок вызовов остаётся стабильным.
  if (needsOnboarding) return <Navigate to="/welcome" replace />;

  const wallet = data?.wallet;
  const available = wallet?.available ?? 0;
  const minWithdraw = wallet?.min_withdraw ?? 300;
  const canWithdraw = available >= minWithdraw;
  const pending = (wallet?.review ?? 0) + (wallet?.hold ?? 0);
  const hasActivity = pending > 0 || (wallet?.paid_total ?? 0) > 0;

  const nextGoal = data?.achievements_preview?.find((a) => !a.unlocked);
  const topEvents = data?.recent_events ?? [];

  return (
    <div>
      <header className="safe-top flex items-center justify-between px-5 pb-2 pt-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-violet-300/30 bg-[#21103e] shadow-glow-violet">
            <Icon name="crown" className="h-5 w-5 text-violet-200" />
          </div>
          <div>
            <div className="text-base font-extrabold tracking-[0.22em] text-violet-gradient">BONVERA</div>
            <div className="text-[12px] text-indigo-300/70">привет, {user?.name ?? "игрок"} 👋</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/notifications"
            className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-royal/25 bg-navy-900/70 text-indigo-200"
            aria-label="Уведомления"
          >
            <Icon name="bell" className="h-5 w-5" />
            {data && data.unread_notifications > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-alert px-1 text-[12px] font-bold text-white">
                {data.unread_notifications}
              </span>
            )}
          </Link>
          <Link
            to="/profile"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-royal/25 bg-navy-900/70 text-indigo-200"
            aria-label="Профиль"
          >
            <Icon name="profile" className="h-5 w-5" />
          </Link>
        </div>
      </header>

      {data && (
        <section className="px-4 pt-3">
          <div className="home-promo relative isolate overflow-hidden rounded-[28px] p-5 sm:p-6">
            <div className="home-promo-orb home-promo-orb-one" />
            <div className="home-promo-orb home-promo-orb-two" />
            <div className="relative z-10 flex min-h-[154px] items-center">
              <div className="max-w-[72%]">
                <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-violet-200/20 bg-violet-200/10 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-violet-100">
                  <Icon name="crown" className="h-3.5 w-3.5" /> BONVERA rewards
                </div>
                <h1 className="text-[25px] font-black leading-[1.08] tracking-tight text-white sm:text-3xl">
                  Зарабатывай<br /><span className="text-violet-gradient">на реферальной программе!</span>
                </h1>
                <p className="mt-2 max-w-[260px] text-[12px] leading-relaxed text-violet-100/75 sm:text-sm">
                  Приглашай друзей и получай бонусы за их подтверждённые действия.
                </p>
                <Link to="/friends" className="home-promo-button mt-4 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold text-white">
                  <Icon name="gift" className="h-4 w-4" /> Мои бонусы <Icon name="chevron-right" className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="home-promo-art" aria-hidden="true">
                <div className="home-promo-crown"><Icon name="crown" className="h-10 w-10" /></div>
                <div className="home-promo-gift"><Icon name="gift" className="h-16 w-16" /></div>
                <span className="home-promo-coin coin-a">₽</span>
                <span className="home-promo-coin coin-b">₽</span>
              </div>
            </div>
          </div>
        </section>
      )}

      {data && (
        <section className="home-shortcuts px-4 pt-4">
          <div className="mb-3 flex items-center justify-between px-1">
            <div>
              <div className="text-sm font-extrabold text-white">Быстрый доступ</div>
              <div className="mt-0.5 text-[11px] text-indigo-200/55">Все основные разделы в одном месте</div>
            </div>
            <span className="rounded-full border border-violet-300/15 bg-violet-300/[0.07] px-2.5 py-1 text-[10px] font-bold text-violet-200">BONVERA</span>
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            {[
              { label: "БК и фрибеты", icon: "trophy" as const, to: "/catalog?category=bk", tone: "violet" },
              { label: "Банковские карты", icon: "wallet" as const, to: "/catalog?category=cards", tone: "blue" },
              { label: "Займы и МФО", icon: "coin" as const, to: "/catalog?category=loans", tone: "violet" },
              { label: "CPL-заявки", icon: "doc" as const, to: "/catalog?category=cpl", tone: "blue" },
              { label: "Мои бонусы", icon: "gift" as const, to: "/achievements", tone: "violet" },
              { label: "Кошелёк", icon: "wallet" as const, to: "/wallet", tone: "green" },
              { label: "Рефералы", icon: "friends" as const, to: "/friends", tone: "blue" },
              { label: "Поддержка", icon: "support" as const, to: "/support", tone: "violet" },
              { label: "Настройки", icon: "profile" as const, to: "/settings", tone: "muted" },
            ].map((item) => (
              <Link key={item.label} to={item.to} onClick={() => haptic("light")} className="home-shortcut group">
                <span className={`home-shortcut-icon tone-${item.tone}`}><Icon name={item.icon} className="h-6 w-6" /></span>
                <span className="text-center text-[11px] font-bold leading-tight text-indigo-50/90">{item.label}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {error && <ErrorState message={error} onRetry={() => void load()} />}
      {!data && !error && (
        <div className="space-y-4 px-5 pt-3">
          <div className="skeleton h-44 w-full" />
          <div className="skeleton h-28 w-full" />
          <div className="skeleton h-40 w-full" />
        </div>
      )}

      {data && (
        <>
          {/* Финансовая карточка */}
          <section className="px-5 pt-3">
            <div className="home-balance-card relative overflow-hidden p-5">
              <div className="pointer-events-none absolute -right-8 -top-10 h-36 w-36 rounded-full bg-violet-400/10 blur-2xl" />
              <div className="pointer-events-none absolute -bottom-16 left-1/3 h-36 w-36 rounded-full bg-electric/10 blur-3xl" />
              <div className="relative flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-violet-200/75">
                    BONVERA · КОШЕЛЁК
                  </span>
                  <div className="mt-1 text-[12px] font-semibold text-indigo-200/75">
                    Доступно к выводу
                  </div>
                </div>
                <Icon name="wallet" className="h-5 w-5 text-violet-200" />
              </div>
              <div className="relative mt-2 flex items-end gap-2">
                <div className="text-[38px] font-extrabold leading-none tracking-tight text-violet-gradient tabular-nums">
                  {rub(available)}
                </div>
                <span className="pb-1 text-[11px] font-semibold text-violet-200/65">можно вывести</span>
              </div>

              {hasActivity ? (
                <div className="relative mt-5 grid grid-cols-3 gap-2">
                  <div className="min-w-0 rounded-2xl border border-white/5 bg-navy-950/55 p-3">
                    <div className="text-[10px] leading-tight text-indigo-300/70">На проверке</div>
                    <div className="mt-1 truncate text-[13px] font-extrabold text-electric tabular-nums">{rub(wallet?.review ?? 0)}</div>
                  </div>
                  <div className="min-w-0 rounded-2xl border border-white/5 bg-navy-950/55 p-3">
                    <div className="text-[10px] leading-tight text-indigo-300/70">На удержании</div>
                    <div className="mt-1 truncate text-[13px] font-extrabold text-amber-glow tabular-nums">{rub(wallet?.hold ?? 0)}</div>
                  </div>
                  <div className="min-w-0 rounded-2xl border border-white/5 bg-navy-950/55 p-3">
                    <div className="text-[10px] leading-tight text-indigo-300/70">Всего выплачено</div>
                    <div className="mt-1 truncate text-[13px] font-extrabold text-emerald-glow tabular-nums">{rub(wallet?.paid_total ?? 0)}</div>
                  </div>
                </div>
              ) : (
                <p className="mt-3 text-[12px] leading-relaxed text-indigo-300/70">
                  Пока нет активных заявок и выплат. Выбери предложение в каталоге — после выполнения условий награда появится здесь.
                </p>
              )}

              {canWithdraw ? (
                <Link to="/withdraw" className="btn-violet mt-4 w-full" onClick={() => haptic("medium")}>
                  <Icon name="arrow-up" className="h-4 w-4" /> Вывести
                </Link>
              ) : (
                <>
                  <Link to="/catalog" className="btn-violet mt-4 w-full" onClick={() => haptic("medium")}>
                    <Icon name="catalog" className="h-4 w-4" /> Как заработать
                  </Link>
                  <p className="mt-2 text-center text-[12px] text-indigo-300/70">
                    Минимум вывода — {rub(minWithdraw)}. Выплаты делаем вручную по СБП после проверки
                    администратором.
                  </p>
                </>
              )}
            </div>
          </section>

          {/* Прогресс */}
          <SectionTitle
            action={
              <Link to="/apps" className="text-[12px] font-bold text-electric">
                Мои заявки
              </Link>
            }
          >
            Твой прогресс
          </SectionTitle>
          <section className="px-5">
            <div className="card-glass space-y-4 p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-royal/20 text-royal-soft">
                    <Icon name="chest" className="h-6 w-6" />
                  </div>
                  <div>
                    <div className="text-sm font-bold">Бонус за 10 заказов</div>
                    <div className="text-[12px] text-indigo-300/70">
                      {data.ten_progress}/10 подтверждённых · +500 ₽
                    </div>
                  </div>
                </div>
                <span className="text-lg font-extrabold text-violet-gradient">{data.confirmed_orders}</span>
              </div>
              <ProgressBar value={data.ten_progress} max={10} />
              {data.confirmed_orders === 0 && (
                <Link
                  to="/catalog"
                  className="flex items-center justify-between rounded-2xl bg-navy-950/50 p-3 text-[13px] font-semibold text-electric"
                >
                  Оформи первое предложение и получи +10 ₽
                  <Icon name="chevron-right" className="h-4 w-4" />
                </Link>
              )}
              <div className="grid grid-cols-2 gap-3 pt-1 text-center">
                <Link to="/tasks" className="rounded-2xl bg-navy-950/50 p-3">
                  <div className="text-lg font-extrabold text-electric">
                    {data.tasks_done}/{data.tasks_total}
                  </div>
                  <div className="text-[12px] text-indigo-300/70">заданий выполнено</div>
                </Link>
                <Link to="/friends" className="rounded-2xl bg-navy-950/50 p-3">
                  <div className="text-lg font-extrabold text-emerald-glow">
                    {data.referral.qualified}
                  </div>
                  <div className="text-[12px] text-indigo-300/70">друзей с выплатой</div>
                </Link>
              </div>
            </div>
          </section>

          {/* Популярные предложения */}
          <SectionTitle
            action={
              <Link to="/catalog" className="text-[12px] font-bold text-electric">
                Весь каталог
              </Link>
            }
          >
            Популярные предложения
          </SectionTitle>
          {data.popular_offers.length === 0 ? (
            <div className="px-5">
              <div className="card-glass p-5 text-[13px] leading-relaxed text-indigo-200/75">
                <p className="font-bold text-indigo-100">Каталог обновляется</p>
                <p className="mt-1">
                  Часть предложений ждёт проверки партнёрской ссылки — мы не выдумываем ссылки и не
                  обещаем выплаты без подтверждённой сети.
                </p>
                <Link to="/catalog" className="btn-ghost mt-4 w-full">
                  <Icon name="catalog" className="h-4 w-4" /> Открыть каталог
                </Link>
              </div>
            </div>
          ) : (
            <section className="grid grid-cols-1 gap-3.5 px-5 sm:grid-cols-2">
              {data.popular_offers.map((o) => (
                <OfferCard key={o.id} offer={o} compact />
              ))}
            </section>
          )}

          {/* Приглашение друга — главный канал роста */}
          <section className="px-5 pt-4">
            <div className="card-glass flex flex-col gap-3 border border-violet-300/15 p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-400/15 text-violet-200">
                  <Icon name="gift" className="h-6 w-6" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-extrabold text-violet-gradient">+100 ₽ за друга</div>
                  <div className="text-[12px] text-indigo-300/70">
                    Друг получит первую выплату — получишь бонус
                  </div>
                </div>
              </div>
              <div className="rounded-2xl bg-navy-950/60 p-3">
                <div className="break-all text-[12px] leading-relaxed text-electric">{data.ref_link}</div>
              </div>
              <div className="flex gap-2">
                <button className="btn-ghost flex-1" onClick={() => void copyRef()}>
                  <Icon name={copied ? "check" : "copy"} className="h-4 w-4" />
                  {copied ? "Скопировано" : "Копировать"}
                </button>
                <Link to="/friends" className="btn-violet flex-1">
                  <Icon name="friends" className="h-4 w-4" /> Друзья
                </Link>
              </div>
            </div>
          </section>

          {/* Канал */}
          {data.channel_url && (
            <section className="px-5 pt-4">
              <button
                className="card-glass flex w-full items-center justify-between gap-3 p-4 text-left"
                onClick={() => {
                  haptic("light");
                  openExternal(data.channel_url!);
                }}
              >
                <span className="flex items-center gap-3">
                  <Icon name="bell" className="h-5 w-5 text-electric" />
                  <span>
                    <span className="block text-sm font-bold">Подпишись на канал BONVERA</span>
                    <span className="block text-[12px] text-indigo-300/70">
                      +20 ₽ за подтверждённую подписку
                    </span>
                  </span>
                </span>
                <Icon name="chevron-right" className="h-5 w-5 text-indigo-300/70" />
              </button>
            </section>
          )}

          {/* Последние события */}
          {topEvents.length > 0 && (
            <>
              <SectionTitle
                action={
                  <Link to="/notifications" className="text-[12px] font-bold text-electric">
                    Все
                  </Link>
                }
              >
                Последние события
              </SectionTitle>
              <section className="space-y-2 px-5">
                {topEvents.map((e) => (
                  <div key={e.id} className="card-glass flex items-start gap-3 p-4">
                    <Icon
                      name={e.kind === "payout" ? "wallet" : e.kind === "bonus" ? "gift" : "doc"}
                      className="mt-0.5 h-4 w-4 shrink-0 text-electric"
                    />
                    <div className="min-w-0">
                      <div className="text-[13px] font-bold">{e.title}</div>
                      <div className="text-[12px] leading-relaxed text-indigo-300/70">{e.text}</div>
                      <div className="text-[12px] text-indigo-300/50">{fmtDateTime(e.created)}</div>
                    </div>
                  </div>
                ))}
              </section>
            </>
          )}

          {/* Следующая цель */}
          <SectionTitle
            action={
              <Link to="/achievements" className="text-[12px] font-bold text-electric">
                Все
              </Link>
            }
          >
            Ближайшая цель
          </SectionTitle>
          <section className="px-5 pb-6">
            {nextGoal ? (
              <div className="card-glass flex items-center gap-4 p-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-navy-800 text-indigo-300/70">
                  <Icon name={nextGoal.icon as never} className="h-6 w-6" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold">{nextGoal.title}</div>
                  <div className="text-[12px] leading-relaxed text-indigo-300/70">{nextGoal.description}</div>
                </div>
                <Icon name="chevron-right" className="h-5 w-5 shrink-0 text-indigo-300/50" />
              </div>
            ) : (
              <div className="card-glass flex items-center gap-3 p-4 text-[13px] font-semibold text-emerald-glow">
                <Icon name="check" className="h-5 w-5" /> Все достижения получены
              </div>
            )}
          </section>

          {/* Доверие */}
          <section className="px-5 pb-6">
            <Link
              to="/rules"
              className="card-glass flex items-start gap-2.5 p-4 text-[12px] leading-relaxed text-indigo-200/70"
            >
              <Icon name="shield" className="mt-0.5 h-4 w-4 shrink-0 text-violet-200" />
              <span>
                Награды начисляются только после проверки выполненных условий. Выплаты — ручной
                перевод по СБП, займы и ставки не являются способом заработка.
              </span>
            </Link>
          </section>
        </>
      )}
    </div>
  );
}
