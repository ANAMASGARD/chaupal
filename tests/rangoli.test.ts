import { describe, expect, it } from "vitest";
import { resolveColor } from "@/lib/rangoli/colors";
import { REGIONS, generateRangoli } from "@/lib/rangoli/generator";

describe("rangoli colours", () => {
  it("understands Hindi, Hinglish and English colour names", () => {
    expect(resolveColor("पीला")).toBe("yellow");
    expect(resolveColor("laal")).toBe("red");
    expect(resolveColor("Green")).toBe("green");
    expect(resolveColor("गुलाबी")).toBe("pink");
  });

  it("rejects colours it does not have", () => {
    expect(resolveColor("sparkly gold")).toBeNull();
  });
});

describe("rangoli generator", () => {
  it("is deterministic and covers every named region", () => {
    const a = generateRangoli({ symmetry: 8, petal: "lotus" });
    const b = generateRangoli({ symmetry: 8, petal: "lotus" });
    expect(a).toEqual(b);
    expect(new Set(a.map((s) => s.region))).toEqual(new Set(REGIONS));
  });

  it("changes geometry with the design but keeps region names", () => {
    const six = generateRangoli({ symmetry: 6, petal: "leaf" });
    const twelve = generateRangoli({ symmetry: 12, petal: "leaf" });
    expect(six.find((s) => s.region === "petals")!.d).not.toEqual(twelve.find((s) => s.region === "petals")!.d);
  });
});
