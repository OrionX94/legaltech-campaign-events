import assert from "node:assert/strict";
import { matterIntake } from "./campaign_service.ts";

const accepted = matterIntake.safeParse({ matterId: "M-42", clientName: "Avery", clientEmail: "avery@example.com", deadline: "2026-12-15" });
assert.equal(accepted.success, true);
const rejected = matterIntake.safeParse({ matterId: "M-42", clientName: "Avery", clientEmail: "not-an-email", deadline: "15/12/2026" });
assert.equal(rejected.success, false);
console.log("matter intake boundary: accepted valid case, rejected malformed email and date");
