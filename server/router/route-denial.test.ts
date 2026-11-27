import { describe, expect, it } from "vitest";
import { routeDenial } from "@/server/router/route-denial";
import type { EOBDocument } from "@/shared/types/eob";

function doc(lines: EOBDocument["lines"]): EOBDocument {
  return {
    docType: "eob",
    lines,
    extractionConfidence: 1,
    extractionMode: "demo",
  };
}

describe("routeDenial", () => {
  it("routes CO-4 to resubmit, not appeal", () => {
    const result = routeDenial(
      doc([
        {
          lineNumber: 1,
          carc: ["CO-4"],
          prCodes: [],
        },
      ]),
    );

    expect(result.route.fixType).toBe("resubmit");
    expect(result.route.actor).toBe("provider");
    expect(result.route.fixType).not.toBe("appeal");
  });

  it("prioritizes admin resubmit over CO-50 appeal when both present", () => {
    const result = routeDenial(
      doc([
        {
          lineNumber: 1,
          carc: ["CO-50"],
          prCodes: [],
        },
        {
          lineNumber: 2,
          carc: ["CO-16"],
          prCodes: [],
        },
      ]),
    );

    expect(result.route.fixType).toBe("resubmit");
    expect(result.route.carcMatched).toBe("CO-16");
  });

  it("routes CO-50 to appeal when it is the only denial code", () => {
    const result = routeDenial(
      doc([
        {
          lineNumber: 1,
          carc: ["CO-50"],
          prCodes: [],
        },
      ]),
    );

    expect(result.route.fixType).toBe("appeal");
    expect(result.route.actor).toBe("member");
  });

  it("gives every resubmit code its own next steps", () => {
    for (const code of ["CO-4", "CO-11", "CO-16", "CO-22"]) {
      const result = routeDenial(doc([{ lineNumber: 1, carc: [code], prCodes: [] }]));
      expect(result.route.fixType).toBe("resubmit");
      expect(result.route.nextSteps?.length).toBe(3);
    }

    const co22 = routeDenial(doc([{ lineNumber: 1, carc: ["CO-22"], prCodes: [] }]));
    expect(co22.route.nextSteps?.[0].title).toMatch(/primary/i);
  });

  it("returns fallback when no codes are found", () => {
    const result = routeDenial(
      doc([
        {
          lineNumber: 1,
          patientResponsibility: 0,
        },
      ]),
    );

    expect(result.route.primary).toBe("request_written_reason");
  });
});
