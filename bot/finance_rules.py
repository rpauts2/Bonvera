"""Pure state-transition rules for money operations."""


def clawback_withdrawal_action(status: str) -> str:
    """Return the safe action when a credited lead is revoked."""
    if status == "pending":
        return "cancel_and_release"
    if status == "processing":
        return "freeze_for_manual_review"
    return "no_change"


def review_required_refund_allowed(status: str, confirm_not_sent: bool = False) -> bool:
    """A clawback-frozen payout can be refunded only after an explicit bank check."""
    return status != "review_required" or confirm_not_sent is True
