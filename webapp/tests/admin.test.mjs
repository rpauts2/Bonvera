import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const root = new URL("../src/", import.meta.url);
const read = (path) => readFile(new URL(path, root), "utf8");

test("web admin has standalone browser login with Telegram signed auth", async () => {
  const app = await read("App.tsx");
  const login = await read("pages/AdminLogin.tsx");
  assert.match(app, /\/admin\/login/);
  assert.match(login, /telegram-widget\.js/);
  assert.match(login, /auth\/telegram-widget/);
  assert.match(login, /setSession/);
});

test("admin workspace exposes operational sections and server-backed actions", async () => {
  const admin = await read("pages/Admin.tsx");
  for (const label of ["Пользователи", "Заявки", "Выплаты", "Офферы", "Рассылки", "Финансы", "Журнал действий"]) assert.ok(admin.includes(label));
  assert.match(admin, /admin\/offers\/.*enabled/);
  assert.match(admin, /admin\/applications\/.*proof/);
  assert.match(admin, /admin\/users\/.*action/);
  assert.match(admin, /const saveOffer=/);
  assert.match(admin, /admin\/offers\/\$\{offerEdit\.id\}/);
  assert.match(admin, /Отказать и вернуть/);
  assert.match(admin, /admin\/applications\/.*action/);
  assert.match(admin, /admin\/applications\/.*reward/);
  assert.match(admin, /admin\/users\/.*balance/);
  assert.match(admin, /Изменить награду/);
  assert.match(admin, /Изменить баланс/);
  assert.match(admin, /value="deposits"/);
  assert.match(admin, /value="invest"/);
  assert.match(admin, /defaultUserReward=Math.floor\(networkPayout\*0\.8\/10\)\*10/);
  assert.match(admin, /network_approved/);
  assert.match(admin, /admin\/payouts\/.*action/);
  assert.match(admin, /admin\/postbacks\/.*\/bind/);
  assert.match(admin, /can_bind/);
  assert.match(admin, /admin\/broadcasts\/preview/);
  assert.match(admin, /admin\/broadcasts\/send/);
  assert.match(admin, /window\.confirm/);
});

test("server admin login is restricted to allowlisted IDs and bookmaker approval", async () => {
  const api = await readFile(new URL("../../bot/tma_api.py", import.meta.url), "utf8");
  const auth = await readFile(new URL("../../bot/tma_auth.py", import.meta.url), "utf8");
  assert.match(api, /uid not in cfg\.admins/);
  assert.match(api, /bookmaker_not_approved/);
  assert.match(auth, /verify_telegram_login/);
  assert.match(auth, /auth_date > 600/);
});
