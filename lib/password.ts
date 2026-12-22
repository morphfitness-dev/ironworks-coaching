import { randomInt } from "crypto";

// Excludes visually ambiguous characters (0/O, 1/l/I) since these passwords
// get relayed by the coach over text/email/in person, not copy-pasted by the
// person who generated them.
const CHARSET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";

export function generatePassword(length = 12): string {
  let out = "";
  for (let i = 0; i < length; i++) {
    out += CHARSET[randomInt(CHARSET.length)];
  }
  return out;
}
