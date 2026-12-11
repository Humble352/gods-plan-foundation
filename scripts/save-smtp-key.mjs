// Saves the Brevo SMTP key into .env.local (gitignored) without showing it on screen.
// Usage: node scripts/save-smtp-key.mjs
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const envPath = join(dirname(fileURLToPath(import.meta.url)), "..", ".env.local");

function askHidden(question) {
  return new Promise((resolve) => {
    const { stdin, stdout } = process;
    stdout.write(question);
    let value = "";
    stdin.setRawMode?.(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    const onData = (chunk) => {
      for (const ch of chunk) {
        if (ch === "\r" || ch === "\n") {
          stdin.setRawMode?.(false);
          stdin.pause();
          stdin.off("data", onData);
          stdout.write("\n");
          return resolve(value.trim());
        }
        if (ch === "\u0003") { stdout.write("\nCancelled.\n"); process.exit(1); }
        if (ch === "\u007f" || ch === "\b") { value = value.slice(0, -1); continue; }
        value += ch;
      }
    };
    stdin.on("data", onData);
  });
}

console.log("Paste the Brevo SMTP key and press Enter (nothing will show while you paste).");
const key = await askHidden("SMTP key: ");
if (!/^xsmtpsib-[A-Za-z0-9-]{20,}$/.test(key)) {
  console.log("That does not look like a Brevo SMTP key (it should start with 'xsmtpsib-'). Nothing was saved. Please run this again.");
  process.exit(1);
}
let env = existsSync(envPath) ? readFileSync(envPath, "utf8") : "";
const line = `BREVO_SMTP_KEY=${key}`;
env = /^BREVO_SMTP_KEY=.*$/m.test(env) ? env.replace(/^BREVO_SMTP_KEY=.*$/m, line) : env.replace(/\s*$/, "\n") + line + "\n";
writeFileSync(envPath, env);
console.log("Saved privately on this computer. You can go back to the chat now.");
