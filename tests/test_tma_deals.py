"""Integration tests for stages D+E: catalog, deals, evidence, wallet, withdrawals.

Runs against the same temporary sqlite database and aiohttp test server as
test_tma_api (fixtures imported from there). Offers are seeded directly.
"""
import io
from datetime import datetime, timedelta
from types import SimpleNamespace

import pytest
from aiohttp import FormData
from sqlalchemy import select

from bot import logic
from bot.proofs import awaiting_admin_review
from bot.services import entry_view, app_reward_estimate
from bot.db import App, Bank, Offer, OfferClick, Session, Tier, User
from test_tma_api import (  # noqa: F401  (fixtures reused per-module)
    BotStub, _reset_limiters, client, db, get_json, login, loop, post_json, put_json,
)


def png_bytes(seed: int) -> bytes:
    from PIL import Image, ImageDraw

    img = Image.new("RGB", (64, 64), "white")
    d = ImageDraw.Draw(img)
    for i in range(8):
        x = (seed * 7 + i * 13) % 56
        y = (seed * 3 + i * 17) % 56
        d.rectangle([x, y, x + 8, y + 8], fill=(seed * 30 % 255, i * 25, 128))
    buf = io.BytesIO()
    img.save(buf, "PNG")
    return buf.getvalue()


@pytest.fixture(scope="module")
def offers(loop, db):  # noqa: F811
    async def seed():
        async with Session() as s:
            if (await s.execute(select(Offer).where(Offer.code == "tst_card_a"))).scalar_one_or_none():
                return
            specs = [
                ("tsta", "cards"), ("tstnl", "cards"), ("tstbkp", "bk"), ("tstbko", "bk"),
                ("tstage", "cards"), ("tstslot", "cards"), ("tstmfo", "mfo"), ("tsttwo", "cards"),
            ]
            bank_ids = {}
            for slug, cat in specs:
                b = Bank(slug=slug, name=slug.upper(), category=cat)
                s.add(b)
                await s.flush()
                bank_ids[slug] = b.id

            def mk(code, bank, **kw):
                defaults = dict(bank_id=bank_ids[bank], code=code, name=code, enabled=True,
                                url=f"https://partner.example/{code}", slots=5,
                                required_proofs=["Скриншот активации"], hold=30)
                defaults.update(kw)
                o = Offer(**defaults)
                s.add(o)
                return o

            created = [
                mk("tst_card_a", "tsta", slots=50),
                mk("tst_card_b", "tsta"),
                mk("tst_nolink", "tstnl", url=""),
                mk("tst_bk_pending", "tstbkp", network_status="needs_approval"),
                mk("tst_bk_ok", "tstbko", network_status="approved"),
                mk("tst_aged", "tstage", age_min=21, age_max=75),
                mk("tst_slot1", "tstslot", slots=1),
                mk("tst_mfo", "tstmfo", mfo_info={"psk": "292%", "rate": "0.8%", "term": "30 дней", "registry": "ЦБ РФ"}),
                mk("tst_two", "tsttwo", required_proofs=["Первый скрин", "Второй скрин"]),
            ]
            await s.flush()
            for o in created:
                s.add(Tier(offer_id=o.id, payout=1000, cashback=500))
            await s.commit()

    loop.run_until_complete(seed())
    yield


def oid(loop, code: str) -> int:
    async def q():
        async with Session() as s:
            return (await s.execute(select(Offer.id).where(Offer.code == code))).scalar_one()

    return loop.run_until_complete(q())


def accepted_user(loop, client, tg_id):
    token, _ = login(loop, client, tg_id)
    status, _ = post_json(loop, client, "/api/v1/me/accept", token)
    assert status == 200
    return token


def take(loop, client, token, offer_id):
    return post_json(loop, client, f"/api/v1/offers/{offer_id}/take", token)


def upload(loop, client, token, aid, payloads):
    form = FormData()
    for name, data in payloads:
        form.add_field("files", data, filename=name, content_type="image/png")
    resp = loop.run_until_complete(
        client.post(f"/api/v1/apps/{aid}/proofs", data=form, headers={"Authorization": f"Bearer {token}"})
    )
    return resp.status, loop.run_until_complete(resp.json())


def test_offers_list_and_filters(loop, client, offers):
    token = accepted_user(loop, client, 920001)
    status, body = get_json(loop, client, "/api/v1/offers", token)
    assert status == 200
    codes = {c["code"] for c in body["data"]}
    assert {"tst_card_a", "tst_nolink", "tst_bk_pending", "tst_mfo"} <= codes

    status, body = get_json(loop, client, "/api/v1/offers?category=bk", token)
    assert {"tst_bk_pending", "tst_bk_ok"} <= {c["code"] for c in body["data"]}

    status, body = get_json(loop, client, "/api/v1/offers?q=tst_mfo", token)
    assert [c["code"] for c in body["data"]] == ["tst_mfo"]

    status, body = get_json(loop, client, "/api/v1/offers?available=1", token)
    avail = {c["code"] for c in body["data"]}
    assert "tst_nolink" not in avail and "tst_bk_pending" not in avail
    assert "tst_card_a" in avail

    nolink = next(c for c in get_json(loop, client, "/api/v1/offers", token)[1]["data"] if c["code"] == "tst_nolink")
    assert nolink["available"] is False
    assert "ссылка" in nolink["unavailable_reason"].lower()


def test_offer_detail_mfo_info(loop, client, offers):
    token = accepted_user(loop, client, 920002)
    status, body = get_json(loop, client, f"/api/v1/offers/{oid(loop, 'tst_mfo')}", token)
    assert status == 200
    d = body["data"]
    assert d["mfo_info"]["psk"] == "292%"
    assert d["required_proofs"] == ["Скриншот активации"]
    assert d["category"] == "mfo"

    status, _ = get_json(loop, client, "/api/v1/offers/999999", token)
    assert status == 404


def test_take_requires_accept(loop, client, offers):
    token, _ = login(loop, client, 920003)
    status, body = take(loop, client, token, oid(loop, "tst_card_a"))
    assert status == 403 and body["err"]["code"] == "not_accepted"


def test_take_full_flow(loop, client, offers):
    token = accepted_user(loop, client, 920004)
    status, body = take(loop, client, token, oid(loop, "tst_card_a"))
    assert status == 201
    aid = body["data"]["app_id"]

    status, body = get_json(loop, client, "/api/v1/apps", token)
    assert status == 200 and len(body["data"]) == 1
    app = body["data"][0]
    assert app["id"] == aid and app["status"] == "new"
    assert app["personal_link"] and "subid=" in app["personal_link"]
    assert app["image_url"] == ""  # no seeded image asset for test offers

    status, body = get_json(loop, client, f"/api/v1/apps/{aid}", token)
    assert body["data"]["proofs_required"] == ["Скриншот активации"]
    assert body["data"]["can_upload"] is True


def test_partner_click_is_recorded_and_owned_by_user(loop, client, offers):
    token = accepted_user(loop, client, 920041)
    status, taken = take(loop, client, token, oid(loop, "tst_card_a"))
    assert status == 201
    aid = taken["data"]["app_id"]

    status, body = post_json(loop, client, f"/api/v1/apps/{aid}/click", token)
    assert status == 200
    click = body["data"]
    assert len(click["click_id"]) == 32
    assert click["url"].startswith("https://partner.example/tst_card_a?")
    assert "subid=" in click["url"]

    async def counts():
        async with Session() as s:
            return (await s.execute(
                select(OfferClick).where(OfferClick.app_id == aid)
            )).scalars().all()

    rows = loop.run_until_complete(counts())
    assert len(rows) == 1
    assert rows[0].user_id == 920041
    assert rows[0].offer_id == oid(loop, "tst_card_a")

    # A different account cannot record a click against this application.
    other = accepted_user(loop, client, 920042)
    status, body = post_json(loop, client, f"/api/v1/apps/{aid}/click", other)
    assert status == 404


def test_take_no_link_blocked(loop, client, offers):
    token = accepted_user(loop, client, 920005)
    status, body = take(loop, client, token, oid(loop, "tst_nolink"))
    assert status == 409 and body["err"]["code"] == "no_link"


def test_take_bk_approval_gate(loop, client, offers):
    token = accepted_user(loop, client, 920006)
    status, body = take(loop, client, token, oid(loop, "tst_bk_pending"))
    assert status == 409 and body["err"]["code"] == "bk_not_approved"
    status, _ = take(loop, client, token, oid(loop, "tst_bk_ok"))
    assert status == 201


def test_take_age_gate(loop, client, offers):
    token = accepted_user(loop, client, 920007)
    aged = oid(loop, "tst_aged")
    status, body = take(loop, client, token, aged)
    assert status == 400 and body["err"]["code"] == "age_required"

    status, _ = put_json(loop, client, "/api/v1/me/age", token, {"years": 25})
    assert status == 200
    status, _ = take(loop, client, token, aged)
    assert status == 201

    other = accepted_user(loop, client, 920008)
    status, _ = put_json(loop, client, "/api/v1/me/age", other, {"years": 80})
    assert status == 200
    status, body = take(loop, client, other, aged)
    assert status == 400 and body["err"]["code"] == "age_mismatch"


def test_same_bank_different_offer_is_allowed_but_same_offer_respects_cap(loop, client, offers):
    token = accepted_user(loop, client, 920009)
    status, _ = take(loop, client, token, oid(loop, "tst_card_a"))
    assert status == 201
    status, body = take(loop, client, token, oid(loop, "tst_card_b"))
    assert status == 201  # no global bank-level lock
    status, body = take(loop, client, token, oid(loop, "tst_card_a"))
    assert status == 409 and body["err"]["code"] == "offer_limit"


def test_offer_repeat_limit_can_be_configured(loop, client, offers):
    async def set_limit():
        async with Session() as s:
            offer = (await s.execute(select(Offer).where(Offer.code == "tst_card_a"))).scalar_one()
            offer.max_per_user = 2
            await s.commit()
    loop.run_until_complete(set_limit())
    token = accepted_user(loop, client, 920091)
    assert take(loop, client, token, oid(loop, "tst_card_a"))[0] == 201
    assert take(loop, client, token, oid(loop, "tst_card_a"))[0] == 201
    status, body = take(loop, client, token, oid(loop, "tst_card_a"))
    assert status == 409 and body["err"]["code"] == "offer_limit"
    async def restore_limit():
        async with Session() as s:
            offer = (await s.execute(select(Offer).where(Offer.code == "tst_card_a"))).scalar_one()
            offer.max_per_user = 1
            await s.commit()
    loop.run_until_complete(restore_limit())


def test_take_max_active(loop, client, offers):
    token = accepted_user(loop, client, 920010)
    status, _ = put_json(loop, client, "/api/v1/me/age", token, {"years": 25})
    assert status == 200
    for code in ("tst_card_a", "tst_bk_ok", "tst_mfo"):
        status, _ = take(loop, client, token, oid(loop, code))
        assert status == 201
    status, body = take(loop, client, token, oid(loop, "tst_aged"))
    assert status == 409 and body["err"]["code"] == "max_active"


def test_take_daily_slots(loop, client, offers):
    slot_offer = oid(loop, "tst_slot1")
    t1 = accepted_user(loop, client, 920011)
    status, _ = take(loop, client, t1, slot_offer)
    assert status == 201
    t2 = accepted_user(loop, client, 920012)
    status, body = take(loop, client, t2, slot_offer)
    assert status == 409 and body["err"]["code"] == "no_slots"


def test_apps_ownership_isolation(loop, client, offers):
    ta = accepted_user(loop, client, 920013)
    tb = accepted_user(loop, client, 920014)
    status, body = take(loop, client, ta, oid(loop, "tst_card_a"))
    aid = body["data"]["app_id"]

    status, _ = get_json(loop, client, f"/api/v1/apps/{aid}", tb)
    assert status == 404
    status, body = get_json(loop, client, "/api/v1/apps", tb)
    assert body["data"] == []


def test_proof_upload_dedup_and_stream(loop, client, offers):
    token = accepted_user(loop, client, 920015)
    status, body = take(loop, client, token, oid(loop, "tst_card_a"))
    aid = body["data"]["app_id"]

    first = png_bytes(1)
    status, body = upload(loop, client, token, aid, [("proof.png", first)])
    assert status == 200, body
    app = body["data"]
    assert app["status"] == "proof"
    assert app["proofs_received"] == [0]
    assert app["proofs"][0]["label"] == "Скриншот активации"

    resp = loop.run_until_complete(
        client.get(f"/api/v1/apps/{aid}/proofs/0/file", headers={"Authorization": f"Bearer {token}"})
    )
    assert resp.status == 200
    assert loop.run_until_complete(resp.read()) == first
    assert resp.headers["Cache-Control"] == "private, no-store"

    # Re-encoding/resizing the same screenshot must not bypass the visual hash.
    from PIL import Image
    jpeg_buf = io.BytesIO()
    Image.open(io.BytesIO(first)).resize((128, 128)).save(jpeg_buf, "JPEG", quality=65)
    status, body = upload(loop, client, token, aid, [("copy.jpg", jpeg_buf.getvalue())])
    assert status == 409 and body["err"]["code"] == "duplicate_proof"

    # A fresh Telegram account cannot reuse the same document for the same offer.
    other_account = accepted_user(loop, client, 920115)
    other_status, other_app = take(loop, client, other_account, oid(loop, "tst_card_a"))
    assert other_status == 201
    other_aid = other_app["data"]["app_id"]
    status, body = upload(loop, client, other_account, other_aid, [("same-document.png", first)])
    assert status == 409 and body["err"]["code"] == "duplicate_proof"

    # The same image is allowed on a different offer: deduplication is offer-scoped.
    other_offer_status, other_offer = take(loop, client, other_account, oid(loop, "tst_two"))
    assert other_offer_status == 201
    status, body = upload(loop, client, other_account, other_offer["data"]["app_id"], [("other-offer.png", first)])
    assert status == 200, body

    status, body = upload(loop, client, token, aid, [("extra.png", png_bytes(2))])
    assert status == 200
    assert body["data"]["proofs"][1]["index"] is None

    status, body = upload(loop, client, token, aid, [("evil.exe", b"MZ\x90\x00")])
    assert status == 400 and body["err"]["code"] == "bad_type"

    other = accepted_user(loop, client, 920016)
    status, _ = upload(loop, client, other, aid, [("x.png", png_bytes(3))])
    assert status == 404
    resp = loop.run_until_complete(
        client.get(f"/api/v1/apps/{aid}/proofs/0/file", headers={"Authorization": f"Bearer {other}"})
    )
    assert resp.status == 404


def test_proof_submit_and_repeat(loop, client, offers):
    token = accepted_user(loop, client, 920017)
    status, body = take(loop, client, token, oid(loop, "tst_card_a"))
    aid = body["data"]["app_id"]

    status, body = post_json(loop, client, f"/api/v1/apps/{aid}/submit", token)
    assert status == 409  # status new, nothing uploaded

    status, _ = upload(loop, client, token, aid, [("proof.png", png_bytes(4))])
    assert status == 200
    status, body = post_json(loop, client, f"/api/v1/apps/{aid}/submit", token)
    assert status == 200
    assert body["data"]["submitted"] is True
    assert body["data"]["can_submit"] is False

    status, body = post_json(loop, client, f"/api/v1/apps/{aid}/submit", token)
    # Idempotent contract: repeating the submit returns success, not an error.
    assert status == 200 and body["data"]["submitted"] is True


def test_one_referral_link_supports_multiple_distinct_invitees(loop, client, offers):
    inviter_id = 920093
    token = accepted_user(loop, client, inviter_id)
    async def add_invitees():
        async with Session() as s:
            for uid in (920094, 920095, 920096):
                if await s.get(User, uid) is None:
                    s.add(User(id=uid, username=f"friend{uid}", name="Friend", referrer_id=inviter_id))
            await s.commit()
    loop.run_until_complete(add_invitees())
    status, body = get_json(loop, client, "/api/v1/friends", token)
    assert status == 200
    assert body["data"]["invited"] == 3
    assert body["data"]["ref_link"].endswith(f"start=ref_{inviter_id}")


def test_text_only_report_without_documents(loop, client, offers):
    token = accepted_user(loop, client, 920092)
    status, body = take(loop, client, token, oid(loop, "tst_card_a"))
    assert status == 201
    aid = body["data"]["app_id"]
    status, body = post_json(loop, client, f"/api/v1/apps/{aid}/report", token, {
        "report": "Зарегистрировался по персональной ссылке и выполнил условие оффера вчера."
    })
    assert status == 200
    assert body["data"]["submitted"] is True
    assert body["data"]["report_text"].startswith("Зарегистрировался")
    assert body["data"]["status"] == "proof"
    assert body["data"]["proofs"] == []
    status, body = post_json(loop, client, f"/api/v1/apps/{aid}/report", token, {
        "report": "Зарегистрировался по персональной ссылке и выполнил условие оффера вчера."
    })
    assert status == 200  # idempotent retry


def test_submit_incomplete_checklist(loop, client, offers):
    token = accepted_user(loop, client, 920018)
    status, body = take(loop, client, token, oid(loop, "tst_two"))
    aid = body["data"]["app_id"]
    status, _ = upload(loop, client, token, aid, [("one.png", png_bytes(5))])
    assert status == 200
    status, body = post_json(loop, client, f"/api/v1/apps/{aid}/submit", token)
    assert status == 400 and body["err"]["code"] == "incomplete"
    assert "Второй скрин" in body["err"]["message"]


def test_wallet_withdrawal_cancel_cycle(loop, client, offers):
    token = accepted_user(loop, client, 920019)
    status, body = take(loop, client, token, oid(loop, "tst_card_a"))
    aid = body["data"]["app_id"]
    status, _ = upload(loop, client, token, aid, [("proof.png", png_bytes(6))])
    assert status == 200
    status, _ = post_json(loop, client, f"/api/v1/apps/{aid}/submit", token)
    assert status == 200

    async def confirm():
        async with Session() as s:
            a = await s.get(App, aid)
            await logic.confirm(BotStub(), s, a)

    loop.run_until_complete(confirm())

    status, body = get_json(loop, client, "/api/v1/wallet", token)
    assert status == 200
    assert body["data"]["summary"]["available"] == 510  # 500 cashback + 10 first-order bonus
    kinds = [e["kind"] for e in body["data"]["entries"]]
    assert "cashback" in kinds
    assert "task_first_order" in kinds

    status, body = post_json(loop, client, "/api/v1/withdrawals", token, {"amount": 100, "bank": "Т-Банк", "phone": "+79991234567"})
    assert status == 400 and body["err"]["code"] == "bad_amount"

    status, body = post_json(loop, client, "/api/v1/withdrawals", token, {"amount": 500, "bank": "Т-Банк", "phone": "+79991234567"})
    assert status == 201
    pid = body["data"]["id"]
    assert body["data"]["status"] == "pending" and body["data"]["can_cancel"] is True

    # A client retry after a lost HTTP response must return the existing active
    # request rather than reserve the same money twice or notify admins again.
    status, retry = post_json(loop, client, "/api/v1/withdrawals", token, {"amount": 500, "bank": "Т-Банк", "phone": "+79991234567"})
    assert status == 200
    assert retry["data"]["id"] == pid

    status, body = get_json(loop, client, "/api/v1/wallet", token)
    assert body["data"]["summary"]["available"] == 10
    assert body["data"]["summary"]["reserved"] == 500

    status, body = get_json(loop, client, "/api/v1/withdrawals", token)
    assert body["data"]["requests"][0]["id"] == pid
    assert body["data"]["available"] == 10

    status, body = post_json(loop, client, f"/api/v1/withdrawals/{pid}/cancel", token)
    assert status == 200 and body["data"]["status"] == "cancelled"

    status, body = get_json(loop, client, "/api/v1/wallet", token)
    assert body["data"]["summary"]["available"] == 510
    assert body["data"]["summary"]["reserved"] == 0
    kinds = [e["kind"] for e in body["data"]["entries"]]
    assert kinds.count("withdraw_request") == 1
    assert kinds.count("withdraw_cancel") == 1

    status, body = post_json(loop, client, f"/api/v1/withdrawals/{pid}/cancel", token)
    assert status == 409 and body["err"]["code"] == "not_pending"


def test_withdrawal_requires_phone(loop, client, offers):
    token = accepted_user(loop, client, 920020)
    status, body = take(loop, client, token, oid(loop, "tst_card_a"))
    aid = body["data"]["app_id"]
    status, _ = upload(loop, client, token, aid, [("proof.png", png_bytes(7))])
    assert status == 200
    status, _ = post_json(loop, client, f"/api/v1/apps/{aid}/submit", token)
    assert status == 200

    async def confirm():
        async with Session() as s:
            a = await s.get(App, aid)
            await logic.confirm(BotStub(), s, a)

    loop.run_until_complete(confirm())

    status, body = post_json(loop, client, "/api/v1/withdrawals", token, {"amount": 300, "bank": "Т-Банк", "phone": None})
    assert status == 400 and body["err"]["code"] == "no_phone"

    status, body = post_json(loop, client, "/api/v1/withdrawals", token, {"amount": 300, "bank": "Т-Банк", "phone": "123"})
    assert status == 400 and body["err"]["code"] == "bad_phone"

    other = accepted_user(loop, client, 920021)
    status, _ = post_json(loop, client, f"/api/v1/withdrawals/999999/cancel", other)
    assert status == 404



def test_expired_network_approved_hold_enters_admin_queue_without_user_proofs():
    app = SimpleNamespace(
        status="hold",
        verification={"network_approved": True},
        hold_until=datetime.utcnow() - timedelta(seconds=1),
        proof=None,
        proof_files=[],
    )
    assert awaiting_admin_review(app) is True


def test_network_approved_hold_stays_out_of_admin_queue_until_hold_expires():
    app = SimpleNamespace(
        status="hold",
        verification={"network_approved": True},
        hold_until=datetime.utcnow() + timedelta(days=1),
        proof=None,
        proof_files=[],
    )
    assert awaiting_admin_review(app) is False



def test_admin_adjustment_wallet_entries_have_a_human_readable_label():
    entry = SimpleNamespace(
        id=1, amount=-25, kind="admin_adjustment", ref="admin-balance:test",
        note="Корректировка тест", created=None,
    )
    assert entry_view(entry)["kind_ru"] == "Корректировка администратором"



def test_percentage_cps_deal_credits_share_of_actual_network_postback(loop, client, offers):
    token = accepted_user(loop, client, 920099)
    async def create_and_confirm():
        async with Session() as s:
            user = (await s.execute(select(User).where(User.id == 920099))).scalar_one()
            bank = Bank(slug="tstpercent", name="CPS Partner", category="other")
            s.add(bank)
            await s.flush()
            offer = Offer(
                bank_id=bank.id, code="tst_percent_cps", name="Percentage CPS",
                enabled=True, url="https://partner.example/cps", reward_mode="percent",
                user_share_percent=80,
            )
            s.add(offer)
            await s.flush()
            tier = Tier(offer_id=offer.id, payout=0, cashback=0)
            s.add(tier)
            app = App(
                user_id=user.id, offer_id=offer.id, subid="tst-percent-cps-subid",
                status="hold", payout=1250,
                offer_snapshot={"reward": 0, "reward_mode": "percent", "user_share_percent": 80},
            )
            s.add(app)
            await s.commit()
            from bot.logic import confirm
            done = await confirm(BotStub(), s, app, None, comment="CPS test")
            assert done is True
            await s.refresh(app)
            await s.refresh(user)
            return app.cashback, user.balance

    cashback, balance = loop.run_until_complete(create_and_confirm())
    assert cashback == 1000
    assert balance == 1010  # 1000 ₽ CPS cashback plus the existing 10 ₽ first-order task bonus



def test_percentage_reward_estimate_requires_known_network_payout():
    pending = SimpleNamespace(
        payout=0, cashback=0,
        offer_snapshot={"reward": 0, "reward_mode": "percent", "user_share_percent": 80},
    )
    known = SimpleNamespace(
        payout=1250, cashback=0,
        offer_snapshot={"reward": 0, "reward_mode": "percent", "user_share_percent": 80},
    )
    assert app_reward_estimate(pending) == 0
    assert app_reward_estimate(known) == 1000


def test_fixed_reward_estimate_uses_immutable_snapshot():
    fixed = SimpleNamespace(
        payout=500, cashback=450,
        offer_snapshot={"reward": 400, "reward_mode": "fixed"},
    )
    assert app_reward_estimate(fixed) == 400
