from bot.finance_rules import review_required_refund_allowed


def test_review_required_payout_cannot_be_refunded_without_explicit_bank_check():
    assert not review_required_refund_allowed("review_required")
    assert not review_required_refund_allowed("review_required", False)
    assert review_required_refund_allowed("review_required", True)


def test_other_active_payouts_keep_existing_rejection_flow():
    assert review_required_refund_allowed("pending")
    assert review_required_refund_allowed("processing")
