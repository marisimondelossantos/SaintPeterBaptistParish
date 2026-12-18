import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const AUTHENTICATED_ADMIN_PAGES = [
  "src/app/admin/page.tsx",
  "src/app/admin/giving/page.tsx",
  "src/app/admin/offertory/page.tsx",
  "src/app/admin/finance/page.tsx",
  "src/app/admin/sacraments/page.tsx",
  "src/app/admin/sacraments/registers/page.tsx",
  "src/app/admin/masses/page.tsx",
  "src/app/admin/livestreams/page.tsx",
  "src/app/admin/blogs/page.tsx",
  "src/app/admin/facilities/page.tsx",
  "src/app/admin/registry/page.tsx",
  "src/app/admin/staff/page.tsx",
  "src/app/admin/priests/page.tsx",
  "src/app/admin/audit/page.tsx",
  "src/app/admin/sync/page.tsx",
] as const;

describe("Admin semantic page headings (QA-006)", () => {
  it("declares exactly one page-level h1 source on all 15 authenticated admin routes", () => {
    for (const relPath of AUTHENTICATED_ADMIN_PAGES) {
      const content = fs.readFileSync(path.resolve(process.cwd(), relPath), "utf8");
      const workspaceBars = (content.match(/<AdminWorkspaceBar\b/g) ?? []).length;
      const cardH1s = (content.match(/titleAs="h1"/g) ?? []).length;
      const rawH1s = (content.match(/<h1\b/g) ?? []).length;
      const total = workspaceBars + cardH1s + rawH1s;
      expect(total, `${relPath} should define exactly one page-level h1`).toBe(1);
    }
  });
});
