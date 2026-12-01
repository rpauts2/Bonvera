import { Link } from "react-router-dom";
import { Icon, type IconName } from "./Icon";

const shortcuts: Array<{ to: string; icon: IconName; title: string; hint: string; tone: string }> = [
  { to: "/catalog", icon: "catalog", title: "Предложения", hint: "Акции и бонусы", tone: "violet" },
  { to: "/tasks", icon: "tasks", title: "Задания", hint: "Дополнительный доход", tone: "blue" },
  { to: "/wallet", icon: "wallet", title: "Кошелёк", hint: "Баланс и операции", tone: "gold" },
  { to: "/friends", icon: "friends", title: "Рефералы", hint: "Приглашай друзей", tone: "cyan" },
  { to: "/apps", icon: "doc", title: "Мои заявки", hint: "Статусы и проверка", tone: "blue" },
  { to: "/withdraw", icon: "arrow-up", title: "Вывод средств", hint: "Запросить выплату", tone: "gold" },
  { to: "/history", icon: "clock", title: "История", hint: "Все начисления", tone: "violet" },
  { to: "/statistics", icon: "crystal", title: "Статистика", hint: "Заработок и рефералы", tone: "violet" },
  { to: "/support", icon: "support", title: "Поддержка", hint: "Помощь и вопросы", tone: "cyan" },
];

const toneClasses: Record<string, string> = {
  violet: "bg-violet-500/15 text-violet-200 ring-violet-300/15",
  blue: "bg-blue-500/15 text-blue-200 ring-blue-300/15",
  gold: "bg-amber-400/15 text-amber-200 ring-amber-300/15",
  cyan: "bg-cyan-400/15 text-cyan-200 ring-cyan-300/15",
};

export function HomeMenu() {
  return (
    <>
      <section className="px-4 pt-2">
        <div className="home-hero relative isolate overflow-hidden rounded-[26px] border border-violet-300/20 p-5 shadow-card">
          <div className="pointer-events-none absolute -right-8 -top-8 h-36 w-36 rounded-full bg-violet-500/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-12 right-20 h-28 w-28 rounded-full bg-cyan-400/15 blur-3xl" />
          <div className="relative flex items-center justify-between gap-3">
            <div className="max-w-[72%]">
              <div className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-violet-200/80">BONVERA · CASHBACK</div>
              <h1 className="mt-2 text-[25px] font-black leading-[1.08] tracking-tight text-white">
                Больше бонусов.<br /><span className="text-violet-200">Больше выгоды.</span>
              </h1>
              <p className="mt-2 max-w-[250px] text-[12px] leading-relaxed text-indigo-100/75">
                Выбирай предложения, выполняй условия и получай вознаграждение.
              </p>
            </div>
            <div className="relative mr-1 flex h-[88px] w-[88px] shrink-0 items-center justify-center rounded-[26px] border border-violet-200/20 bg-gradient-to-br from-violet-400/25 to-indigo-950/80 shadow-glow-violet">
              <Icon name="gift" className="h-14 w-14 text-violet-100 drop-shadow-[0_8px_18px_rgba(139,92,246,.55)]" />
              <span className="absolute -right-1 -top-2 flex h-7 w-7 items-center justify-center rounded-full border border-amber-200/40 bg-amber-400/20 text-amber-200">
                <Icon name="crown" className="h-4 w-4" />
              </span>
            </div>
          </div>
          <Link to="/catalog" className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-500 px-4 py-3.5 text-sm font-extrabold text-white shadow-[0_8px_24px_rgba(124,58,237,.32)] transition-transform active:scale-[0.98]">
            <Icon name="spark" className="h-4 w-4" /> Перейти к предложениям
            <Icon name="chevron-right" className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <section className="px-4 pt-3">
        <div className="rounded-2xl border border-white/[0.07] bg-navy-900/65 px-4 py-3">
          <div className="mb-2 text-[12px] font-extrabold text-white">Преимущества BONVERA</div>
          <div className="grid grid-cols-1 gap-2 text-[11px] text-indigo-100/75 sm:grid-cols-3">
            <div className="flex items-center gap-2"><Icon name="check" className="h-4 w-4 shrink-0 text-emerald-glow" /> Проверяемые предложения</div>
            <div className="flex items-center gap-2"><Icon name="crystal" className="h-4 w-4 shrink-0 text-amber-300" /> Прозрачные статусы выплат</div>
            <div className="flex items-center gap-2"><Icon name="shield" className="h-4 w-4 shrink-0 text-cyan-300" /> Защита аккаунта</div>
          </div>
        </div>
      </section>

      <section className="px-4 pt-4">
        <div className="mb-3 flex items-end justify-between">
          <div>
            <h2 className="text-[15px] font-extrabold text-white">Быстрый доступ</h2>
            <p className="mt-0.5 text-[11px] text-indigo-300/65">Все основные разделы в одном месте</p>
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-violet-200/60">9 разделов</span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {shortcuts.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="home-shortcut group flex min-h-[104px] flex-col items-center justify-center rounded-2xl border border-white/[0.07] bg-gradient-to-b from-[#151b35] to-[#0c1228] px-2 py-3 text-center transition-all active:scale-[0.97]"
            >
              <span className={`mb-2 flex h-10 w-10 items-center justify-center rounded-2xl ring-1 ${toneClasses[item.tone]}`}>
                <Icon name={item.icon} className="h-5 w-5" />
              </span>
              <span className="text-[11px] font-extrabold leading-tight text-white">{item.title}</span>
              <span className="mt-1 text-[9px] leading-tight text-indigo-300/55">{item.hint}</span>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
