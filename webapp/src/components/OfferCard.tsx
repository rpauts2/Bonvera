import { Link } from "react-router-dom";
import type { OfferCard as OfferCardType } from "../lib/types";
import { Icon } from "./Icon";
import { haptic } from "../lib/telegram";

const BK_BANNERS: Record<string, string> = {
  pari: "/offers/bk/pari.svg",
  marafon_bet: "/offers/bk/marafon_bet.svg",
  fonbet: "/offers/bk/fonbet.svg",
  melbet: "/offers/bk/melbet.svg",
  baltbet: "/offers/bk/baltbet.svg",
  leon: "/offers/bk/leon.svg",
};

const CAT_LABEL: Record<string, string> = {
  cards: "Банковские карты",
  bk: "Букмекеры",
  mfo: "Займы и МФО",
  cpl: "Заявки",
  deposits: "Вклады",
  invest: "Инвестиции",
  mortgage: "Ипотека",
  loans: "Кредиты",
  other: "Прочее",
  games: "Игры",
  telecom: "Связь",
  rko: "Расчётный счёт",
};

const CAT_SHORT: Record<string, string> = {
  cards: "КАРТА",
  bk: "ФРИБЕТЫ",
  mfo: "МФО",
  cpl: "CPL",
  deposits: "ВКЛАДЫ",
  invest: "ИНВЕСТ",
  mortgage: "ИПОТЕКА",
  loans: "КРЕДИТ",
  other: "СЕРВИС",
  games: "ИГРЫ",
  telecom: "СВЯЗЬ",
  rko: "РКО",
};

const KIND_LABEL: Record<string, string> = {
  debit: "Дебетовая",
  credit: "Кредитная",
};

function holdTone(days: number): string {
  if (days <= 14) return "text-emerald-300";
  if (days <= 30) return "text-violet-200";
  return "text-indigo-200/70";
}

function formatReward(reward: number): string {
  return reward.toLocaleString("ru-RU");
}

export function OfferCard({ offer, compact }: { offer: OfferCardType; compact?: boolean }) {
  const brandInitial = offer.brand.trim().charAt(0).toUpperCase() || "B";
  const kindLabel = offer.category === "cards" ? KIND_LABEL[offer.kind] ?? "" : "";
  const ageBadge = offer.age_min > 18 ? `${offer.age_min}+` : "";
  const available = offer.available;
  const muted = !offer.has_partner_link;
  const category = `offer-category-${offer.category}`;
  const bannerUrl = offer.category === "bk" ? BK_BANNERS[offer.brand_slug] ?? offer.image_url : offer.image_url;

  return (
    <Link
      to={`/offer/${offer.id}`}
      onClick={() => haptic("light")}
      aria-label={`${offer.brand}: ${offer.name}, вознаграждение ${offer.reward_mode === "percent" ? offer.reward_label : `${formatReward(offer.reward)} рублей`}`}
      className={`group offer-showcase-card ${category} block overflow-hidden transition-all duration-300 active:scale-[0.99]`}
    >
      <div className="offer-showcase-art relative isolate aspect-[16/7] w-full overflow-hidden">
        {bannerUrl ? (
          <img
            src={bannerUrl}
            alt=""
            loading="lazy"
            decoding="async"
            width={900}
            height={520}
            onError={(event) => {
              event.currentTarget.style.display = "none";
            }}
            className={`absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.045] ${muted ? "opacity-75" : ""}`}
          />
        ) : (
          <div className="absolute inset-0 offer-art-fallback" aria-hidden="true" />
        )}
        <div className="offer-art-shade absolute inset-0" />

        <div className="absolute inset-x-3 top-3 z-[2] flex items-center justify-between gap-2 sm:inset-x-4 sm:top-4">
          <div className="inline-flex max-w-[65%] items-center gap-1.5 rounded-full border border-white/15 bg-[#090611]/65 px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-[.13em] text-white/90 backdrop-blur-md sm:px-3 sm:text-[10px]">
            <span>{offer.emoji}</span>
            <span className="truncate">{CAT_LABEL[offer.category] ?? offer.category}</span>
          </div>
          <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[9px] font-extrabold backdrop-blur-md sm:px-3 sm:text-[10px] ${available ? "border-emerald-300/35 bg-emerald-950/55 text-emerald-200" : "border-amber-200/30 bg-[#21150b]/70 text-amber-100"}`}
            title={available ? undefined : offer.unavailable_reason ?? undefined}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${available ? "bg-emerald-300 shadow-[0_0_8px_rgba(110,231,183,.8)]" : "bg-amber-300"}`} />
            {available ? "Доступно" : offer.has_partner_link ? "Скоро" : "Ссылка не добавлена"}
          </span>
        </div>

        <div className="absolute inset-x-4 bottom-3 z-[2] flex items-end justify-between gap-2 sm:inset-x-5 sm:bottom-4">
          <div className="min-w-0">
            <div className="mb-1 flex items-center gap-2">
              <span className="offer-brand-mark" aria-hidden="true">{brandInitial}</span>
              <span className="truncate text-[11px] font-black uppercase tracking-[.12em] text-white/90 sm:text-xs">{offer.brand}</span>
            </div>
            <div className="max-w-[230px] text-[19px] font-black leading-none tracking-tight text-white drop-shadow-[0_2px_12px_rgba(0,0,0,.7)] sm:text-[25px]">
              {offer.reward_mode === "percent" ? offer.reward_label : offer.reward > 0 ? `${formatReward(offer.reward)} ₽` : "Условия скоро"}
            </div>
            <div className="mt-1 text-[8px] font-extrabold uppercase tracking-[.2em] text-white/75 sm:text-[9px]">
              Вознаграждение Bonvera
            </div>
          </div>
          <div className="offer-art-stamp mb-1 hidden shrink-0 sm:flex">
            <span>{CAT_SHORT[offer.category] ?? "BONUS"}</span>
          </div>
        </div>
      </div>

      <div className="offer-showcase-body p-3.5 sm:p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="line-clamp-2 text-[14px] font-extrabold leading-snug text-white sm:text-[15px]">
              {offer.name}
            </h3>
            {!compact && (
              <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-indigo-100/65 sm:text-xs">
                {offer.condition}
              </p>
            )}
          </div>
          <span className="offer-open-indicator mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full">
            <Icon name="chevron-right" className="h-4 w-4" />
          </span>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-white/[.08] pt-3">
          <span className="offer-meta-chip">
            <Icon name="clock" className={`h-3 w-3 ${holdTone(offer.hold_days)}`} />
            <span>Холд {offer.hold_days} дн.</span>
          </span>
          {kindLabel && <span className="offer-meta-chip">{kindLabel}</span>}
          {ageBadge && <span className="offer-meta-chip">{ageBadge}</span>}
          {offer.purchase_min > 0 && (
            <span className="offer-meta-chip">От {formatReward(offer.purchase_min)} ₽</span>
          )}
          <span className="ml-auto text-[10px] font-bold text-violet-200/80">
            {available ? "Открыть оффер" : "Подробнее"}
          </span>
        </div>
      </div>
    </Link>
  );
}
