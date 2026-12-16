import { calculateCscRevenueSplit, parseRupeesToPaiseStrict } from "../../../../src/lib/pure/csc-split";
import { calculateTaxAndTotals } from "../../../../src/lib/payments/calculations";

const rawAmount = Number(process.argv[2] ?? "");
const parsed = parseRupeesToPaiseStrict(rawAmount);
if (!parsed.ok) {
  console.error(JSON.stringify({ ok: false, error: parsed.error }));
  process.exit(1);
}

const gst = calculateTaxAndTotals({ subtotalPaise: parsed.value, isInterstate: false, gstRateBps: 1800 });
const csc = calculateCscRevenueSplit({ grossPaise: parsed.value, includeOptional499Addon: true, partnerShareBps: 5000 });
console.log(JSON.stringify({ ok: true, gst, csc: csc.ok ? csc.value : csc.error }, null, 2));
