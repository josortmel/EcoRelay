import { describe, expect, test } from "bun:test";
import * as fs from "node:fs";
import * as path from "node:path";

// What package.json promises (engines.bun) is what CI tests (setup-bun's bun-version):
// the minimum we promise is the version we run the suite on. Raise both in the same PR.
const root = path.resolve(import.meta.dir, "..");
const read = (file: string): string => fs.readFileSync(path.join(root, file), "utf8");
const pkg = JSON.parse(read("package.json")) as { engines?: { bun?: string } };

describe("engines", () => {
    test("package.json promises a minimum bun version", () => {
        expect(pkg.engines?.bun).toMatch(/^>=\d+\.\d+\.\d+$/);
    });

    test("CI tests exactly the promised minimum", () => {
        const minimum = pkg.engines?.bun?.slice(2);
        const pinned = [
            ...read(".github/workflows/ci.yml").matchAll(/bun-version:\s*([\w.]+)/g),
        ].map((m) => m[1]);
        expect(pinned.length).toBeGreaterThan(0);
        for (const v of pinned) expect(v).toBe(minimum);
    });
});
