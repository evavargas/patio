import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { expect, it } from "vitest";

// Radix Select inyecta un <style> en linea; la CSP lo permite solo por hash. Si Radix cambia el texto, esta prueba falla.
it("el hash de style-src coincide con el <style> de Radix Select", () => {
  const dist = readFileSync(createRequire(import.meta.url).resolve("@radix-ui/react-select").replace(/index\.js$/, "index.mjs"), "utf8");
  const css = /__html: `([^`]+)`/.exec(dist)?.[1] ?? "";
  const hash = createHash("sha256").update(css).digest("base64");
  expect(readFileSync(new URL("../public/_headers", import.meta.url), "utf8")).toContain(`'sha256-${hash}'`);
});
