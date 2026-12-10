import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { toMinor, formatMoney } from "../src/lib/money.ts";
import { toCsv } from "../src/lib/csv.ts";
import { sniff } from "../src/lib/filetype.ts";
import { isValidWebhookSignature } from "../src/lib/webhook-signature.ts";

test("toMinor parses amounts without float errors", () => {
  assert.equal(toMinor("100"), 10000);
  assert.equal(toMinor("150.5"), 15050);
  assert.equal(toMinor("0.29"), 29);
  assert.equal(toMinor("1,000.99"), 100099);
  for (const bad of ["", "abc", "-5", "1.234", "1e5", "10.", "9999999999"]) assert.equal(toMinor(bad), null, bad);
});

test("formatMoney shows GHS", () => {
  assert.match(formatMoney(12345), /123\.45/);
});

test("CSV escapes quotes/newlines and blocks formula injection", () => {
  const csv = toCsv([{ a: '=HYPERLINK("x")', b: 'He said "hi"\nbye', c: ["x", "y"] }],
    [{ key: "a", label: "A" }, { key: "b", label: "B" }, { key: "c", label: "C" }]);
  assert.ok(csv.includes(`"'=HYPERLINK(""x"")"`));
  assert.ok(csv.includes('"He said ""hi""\nbye"'));
  assert.ok(csv.includes("x; y"));
});

test("file sniffing uses magic bytes, not names", () => {
  assert.equal(sniff(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))?.mime, "image/jpeg");
  assert.equal(sniff(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d]))?.mime, "image/png");
  assert.equal(sniff(new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]))?.mime, "image/webp");
  assert.equal(sniff(new Uint8Array([0x25, 0x50, 0x44, 0x46]))?.mime, "application/pdf");
  assert.equal(sniff(new TextEncoder().encode("<svg onload=alert(1)>")), null);
  assert.equal(sniff(new TextEncoder().encode("<?php echo 1; ?>")), null);
});

test("Paystack webhook signature verification", () => {
  const key = "sk_test_example";
  const body = JSON.stringify({ event: "charge.success", data: { reference: "GPF-1" } });
  const sig = createHmac("sha512", key).update(body).digest("hex");
  assert.equal(isValidWebhookSignature(body, sig, key), true);
  assert.equal(isValidWebhookSignature(body + " ", sig, key), false, "tampered body");
  assert.equal(isValidWebhookSignature(body, sig, "sk_test_other"), false, "wrong key");
  assert.equal(isValidWebhookSignature(body, null, key), false, "missing header");
  assert.equal(isValidWebhookSignature(body, "abc", key), false, "short signature");
});
