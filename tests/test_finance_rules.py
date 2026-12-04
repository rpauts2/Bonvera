from bot.finance_rules import review_required_refund_allowed, parse_network_payout


def test_processing_and_review_required_payouts_need_explicit_bank_check_before_refund():
    for status in ("processing", "review_required"):
        assert not review_required_refund_allowed(status)
        assert not review_required_refund_allowed(status, False)
        assert review_required_refund_allowed(status, True)


def test_pending_payout_can_still_be_rejected_without_bank_reconciliation():
    assert review_required_refund_allowed("pending")


from bot.finance_rules import percentage_user_reward


def test_percentage_cps_reward_uses_actual_network_payout_and_rounds_down():
    assert percentage_user_reward(1000, 80) == 800
    assert percentage_user_reward(999, "80") == 799
    assert percentage_user_reward(1250, "72.5") == 906


def test_percentage_cps_reward_rejects_missing_or_invalid_values():
    import pytest
    for payout, share in ((0, 80), (-10, 80), (100, 0), (100, 101), (100, "bad")):
        with pytest.raises(ValueError):
            percentage_user_reward(payout, share)



def test_network_payout_parser_accepts_only_nonnegative_whole_rubles():
    assert parse_network_payout("1250") == 1250
    assert parse_network_payout("0") == 0
    assert parse_network_payout(None) == 0


def test_network_payout_parser_rejects_fractional_nonfinite_and_negative_values():
    import pytest
    for value in ("1250.50", "-1", "NaN", "Infinity", "not-a-number", "100000001"):
        with pytest.raises(ValueError):
            parse_network_payout(value)
