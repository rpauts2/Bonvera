"""Pure state-transition rules for money operations."""


def clawback_withdrawal_action(status: str) -> str:
    """Return the safe action when a credited lead is revoked."""
    if status == "pending":
        return "cancel_and_release"
    if status == "processing":
        return "freeze_for_manual_review"
    return "no_change"


def review_required_refund_allowed(status: str, confirm_not_sent: bool = False) -> bool:
    """A payout that may already have reached the bank needs explicit reconciliation before refund."""
    return status not in {"processing", "review_required"} or confirm_not_sent is True


from decimal import Decimal, InvalidOperation, ROUND_FLOOR


def parse_network_payout(value) -> int:
    """Parse a partner payout without silently truncating fractions or accepting NaN/Infinity."""
    try:
        amount = Decimal(str(value if value not in (None, "") else 0))
    except (InvalidOperation, TypeError, ValueError):
        raise ValueError("Invalid network payout")
    if not amount.is_finite() or amount < 0 or amount > 100_000_000 or amount != amount.to_integral_value():
        raise ValueError("Network payout must be a whole-ruble amount between 0 and 100000000")
    return int(amount)


def percentage_user_reward(network_payout: int, user_share_percent) -> int:
    """Calculate a percentage CPS reward in whole rubles, always rounding down."""
    try:
        payout = Decimal(str(network_payout))
        share = Decimal(str(user_share_percent))
    except (InvalidOperation, TypeError, ValueError):
        raise ValueError("Invalid percentage reward inputs")
    if payout <= 0 or payout != payout.to_integral_value():
        raise ValueError("Network payout must be a positive whole-ruble amount")
    if share <= 0 or share > 100:
        raise ValueError("User share must be greater than 0 and at most 100 percent")
    return int((payout * share / Decimal("100")).to_integral_value(rounding=ROUND_FLOOR))
