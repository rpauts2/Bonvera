const UPCOMING_BOOKMAKERS = [
  { slug: "zenit", name: "БК Зенит", image: "/offers/bk/upcoming-zenit.svg", accent: "text-emerald-200" },
  { slug: "bet-m", name: "Бет-М", image: "/offers/bk/upcoming-bet-m.svg", accent: "text-blue-200" },
  { slug: "leon", name: "Леон", image: "/offers/bk/upcoming-leon.svg", accent: "text-lime-200" },
  { slug: "winline", name: "Winline", image: "/offers/bk/upcoming-winline.svg", accent: "text-fuchsia-200" },
  { slug: "betboom", name: "Betboom", image: "/offers/bk/upcoming-betboom.svg", accent: "text-orange-200" },
  { slug: "pinup", name: "PIN-UP", image: "/offers/bk/upcoming-pinup.svg", accent: "text-amber-200", geo: ["🇦🇿 AZ", "🇺🇿 UZ", "🇰🇿 KZ", "🇹🇯 TJ", "🇰🇬 KG", "🇨🇱 CL", "🇪🇨 EC", "🇲🇽 MX", "🇧🇴 BO", "🇬🇹 GT", "🇨🇩 CD"] },
  { slug: "1xbet", name: "1xBet", image: "/offers/bk/upcoming-1xbet.svg", accent: "text-sky-200" },
  { slug: "melbet", name: "Melbet", image: "/offers/bk/upcoming-melbet.svg", accent: "text-amber-200" },
] as const;

export function UpcomingBookmakers({ existingSlugs = [] }: { existingSlugs?: string[] }) {
  const upcoming = UPCOMING_BOOKMAKERS.filter((bookmaker) => !existingSlugs.includes(bookmaker.slug));

  return (
    <section className="px-5 pb-7 pt-6" aria-labelledby="upcoming-bookmakers-title">
      <div className="mb-3 flex items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-[.2em] text-violet-300/65">Новые партнёры</p>
          <h2 id="upcoming-bookmakers-title" className="mt-1 text-lg font-black tracking-tight text-white">Скоро в Bonvera</h2>
        </div>
        <span className="rounded-full border border-violet-300/20 bg-violet-400/10 px-3 py-1 text-[10px] font-extrabold text-violet-200">{upcoming.length} предложений</span>
      </div>
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        {upcoming.map((bookmaker) => (
          <article key={bookmaker.slug} className="upcoming-bk-card overflow-hidden">
            <div className="relative aspect-[16/7] overflow-hidden">
              <img src={bookmaker.image} alt={bookmaker.name} loading="lazy" decoding="async" className="h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#090611]/75 via-transparent to-transparent" />
              <span className="absolute right-3 top-3 rounded-full border border-white/20 bg-[#090611]/75 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-white backdrop-blur-md">Скоро</span>
            </div>
            <div className="p-3.5 sm:p-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-extrabold text-white">{bookmaker.name}</h3>
                <span className={`text-[10px] font-extrabold uppercase tracking-wider ${bookmaker.accent}`}>Готовим запуск</span>
              </div>
              {"geo" in bookmaker && bookmaker.geo && (
                <div className="mt-3 flex flex-wrap gap-1.5" aria-label="География предложения">
                  {bookmaker.geo.map((country) => <span key={country} className="rounded-full border border-white/10 bg-white/[.06] px-2 py-1 text-[10px] font-bold text-indigo-50/90">{country}</span>)}
                </div>
              )}
              <p className="mt-1.5 text-[11px] leading-relaxed text-indigo-100/65">
                Подключаем партнёрское предложение. Условия и вознаграждение появятся после проверки.
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
