---
name: Cashfree Indian Billing
description: Handle Cashfree webhook HMAC verification, idempotent order activation, INR paise math, and GST formatting cleanly.
---
# Cashfree Indian Billing

1. Compute amounts strictly in integer INR paise to avoid floating-point rounding drift.
2. Verify Cashfree webhook timestamps and signatures using constant-time HMAC comparison before updating order state.
3. Enforce idempotency using `last_order_id` or database unique constraints before granting plan days.
4. Keep user-facing billing copy clean: attribute confirmed payments to Logic Intelligence Technologies while keeping payment gateway details strictly backend-only.
