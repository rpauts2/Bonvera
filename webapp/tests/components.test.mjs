import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { MemoryRouter } from "react-router-dom";
import { closeVite, loadModule, offerStub, render } from "./harness.mjs";

before(async () => {
  await loadModule("/src/components/ui.tsx");
});

after(async () => {
  await closeVite();
});

test("an offer card shows brand, product, reward and hold of a real offer", async () => {
  const { OfferCard } = await loadModule("/src/components/OfferCard.tsx");

  const html = await render(
    React.createElement(
      MemoryRouter,
      null,
      React.createElement(OfferCard, { offer: offerStub() }),
    ),
  );

  assert.ok(html.includes("Кредитная карта Тест"));
  assert.ok(html.includes("Тест Банк"));
  assert.ok(html.includes("500"));
  assert.ok(html.includes("Холд 14 дн."));
  assert.ok(html.includes("Банковские карты"), "категория оффера подписана");
  assert.ok(html.includes("Доступно"), "доступный оффер явно отмечен");
  assert.ok(html.includes("Открыть оффер"), "карточка ведёт к условиям, а не обещает мгновенную выплату");
  assert.ok(html.includes("Т"), "резервная бренд-плашка присутствует под изображением");
  assert.ok(html.includes("/offer/11"), "карточка ведёт на страницу предложения");
  assert.ok(html.includes("aspect-[16/7]"), "брендовый баннер показывается в широком рекламном формате");
});

test("an offer without a partner link is labelled instead of hidden", async () => {
  const { OfferCard } = await loadModule("/src/components/OfferCard.tsx");

  const html = await render(
    React.createElement(
      MemoryRouter,
      null,
      React.createElement(OfferCard, {
        offer: offerStub({ available: false, has_partner_link: false }),
      }),
    ),
  );

  assert.ok(html.includes("Ссылка не добавлена"));
});

test("the empty state explains what to do instead of showing a blank screen", async () => {
  const { EmptyState } = await loadModule("/src/components/ui.tsx");

  const html = await render(
    React.createElement(EmptyState, {
      icon: "search",
      title: "Ничего не найдено",
      text: "Попробуй изменить запрос или фильтры.",
    }),
  );

  assert.ok(html.includes("Ничего не найдено"));
  assert.ok(html.includes("Попробуй изменить запрос или фильтры."));
});

test("the error state shows the server message and a retry action", async () => {
  const { ErrorState } = await loadModule("/src/components/ui.tsx");

  const html = await render(
    React.createElement(ErrorState, { message: "Каталог недоступен", onRetry: () => {} }),
  );

  assert.ok(html.includes("Каталог недоступен"));
  assert.ok(html.includes("Повторить"));
});

test("the status badge maps every backend status to a human label", async () => {
  const { StatusBadge } = await loadModule("/src/components/ui.tsx");

  const cases = [
    ["new", "Оформляешь"],
    ["proof", "На проверке"],
    ["hold", "Холд"],
    ["confirmed", "Подтверждено"],
    ["paid", "Выплачено"],
    ["rejected", "Отклонено"],
    ["expired", "Истекло"],
  ];

  for (const [status, label] of cases) {
    const html = await render(React.createElement(StatusBadge, { status }));
    assert.ok(html.includes(label), `статус ${status} подписан как «${label}»`);
  }
});

test("the safe-area and responsive helpers are defined in the stylesheet", async () => {
  const { readFile } = await import("node:fs/promises");
  const path = await import("node:path");
  const { projectRoot } = await import("./harness.mjs");

  const css = await readFile(path.join(projectRoot, "src/index.css"), "utf8");

  assert.ok(css.includes("safe-area-inset-top"), "верхний safe area учтён");
  assert.ok(css.includes("safe-area-inset-bottom"), "нижний safe area учтён");
  assert.ok(css.includes("overscroll-behavior-y: none"), "отскок страницы отключён");
  assert.ok(css.includes("min-height: 100vh"), "приложение занимает весь экран");
});

test("a sportsbook offer uses its own branded campaign banner", async () => {
  const { OfferCard } = await loadModule("/src/components/OfferCard.tsx");

  const html = await render(
    React.createElement(
      MemoryRouter,
      null,
      React.createElement(OfferCard, {
        offer: offerStub({
          category: "bk",
          brand: "PARI",
          brand_slug: "pari",
          image_url: "/fallback-sportsbook.png",
        }),
      }),
    ),
  );

  assert.ok(html.includes("/offers/bk/pari.svg"), "PARI uses its custom banner");
  assert.ok(!html.includes("/fallback-sportsbook.png"), "generic artwork is not used when a brand banner exists");
});


test("upcoming bookmaker partners render branded teasers without implying availability", async () => {
  const { UpcomingBookmakers } = await loadModule("/src/components/UpcomingBookmakers.tsx");
  const html = await render(React.createElement(UpcomingBookmakers));

  for (const name of ["БК Зенит", "Бет-М", "Леон", "Winline", "Betboom", "PIN-UP", "1xBet", "Melbet"]) {
    assert.ok(html.includes(name), `${name} is listed`);
  }
  assert.equal((html.match(/>Скоро<\/span>/g) ?? [] ).length, 8, "every partner is marked as coming soon");
  assert.ok(html.includes("Условия и вознаграждение появятся после проверки"));
  for (const geo of ["🇦🇿 AZ", "🇺🇿 UZ", "🇰🇿 KZ", "🇹🇯 TJ", "🇰🇬 KG", "🇨🇱 CL", "🇪🇨 EC", "🇲🇽 MX", "🇧🇴 BO", "🇬🇹 GT", "🇨🇩 CD"]) {
    assert.ok(html.includes(geo), `PIN-UP includes ${geo} geo`);
  }
  assert.ok(!html.includes("<a "), "unverified partner cards are not clickable");
  for (const slug of ["zenit", "bet-m", "leon", "winline", "betboom", "pinup", "1xbet", "melbet"]) {
    assert.ok(html.includes(`/offers/bk/upcoming-${slug}.svg`), `${slug} has its own banner`);
  }
});


test("the catalog groups finance products and exposes the new verticals", async () => {
  const { readFile } = await import("node:fs/promises");
  const path = await import("node:path");
  const { projectRoot } = await import("./harness.mjs");
  const source = await readFile(path.join(projectRoot, "src/pages/Catalog.tsx"), "utf8");

  for (const label of ["Банки и финансы", "Вклады", "Инвестиции", "Ипотека", "РКО", "Игры", "Связь", "Прочее"]) {
    assert.ok(source.includes(label), `catalog includes ${label}`);
  }
  assert.ok(source.includes('category === "finance"'), "finance parent filter is wired");
  assert.ok(source.includes('category === "rko"'), "RKO remains a separate finance subcategory");
});
