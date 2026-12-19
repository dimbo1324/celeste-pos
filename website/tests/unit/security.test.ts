import { describe, expect, it } from "vitest";
import en from "../../src/i18n/dict/en-US";
import { STOP_AT, gateStates } from "../../src/scripts/security";

describe("try to fool it", () => {
  it("has a stop for every try and a verdict for each", () => {
    expect(STOP_AT).toHaveLength(en.security.tries.length);
    expect(en.security.verdicts).toHaveLength(en.security.tries.length);
    expect(en.security.hints).toHaveLength(en.security.gates.length);
  });

  it("lets a real customer through every gate", () => {
    expect(gateStates(0)).toEqual(["pass", "pass", "pass", "pass"]);
  });

  it("stops a photo at the first gate and dims the rest", () => {
    expect(gateStates(1)).toEqual(["stop", "missed", "missed", "missed"]);
  });

  it("stops a face without a smile at the smile, and an empty account at the money", () => {
    expect(gateStates(2)).toEqual(["pass", "pass", "stop", "missed"]);
    expect(gateStates(3)).toEqual(["pass", "pass", "pass", "stop"]);
  });

  it("treats an unknown try as a real customer", () => {
    expect(gateStates(99)).toEqual(["pass", "pass", "pass", "pass"]);
  });
});
