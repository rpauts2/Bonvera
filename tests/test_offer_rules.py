from bot.offer_rules import bk_approval_must_be_reset


def test_bookmaker_approval_resets_when_reward_model_changes():
    before = {"reward_mode": "fixed", "user_share_percent": 80}
    after = {"reward_mode": "percent", "user_share_percent": 80}
    assert bk_approval_must_be_reset("bk", before, after)


def test_non_bookmaker_reward_model_change_does_not_use_bookmaker_approval_gate():
    before = {"reward_mode": "fixed"}
    after = {"reward_mode": "percent"}
    assert not bk_approval_must_be_reset("cards", before, after)
