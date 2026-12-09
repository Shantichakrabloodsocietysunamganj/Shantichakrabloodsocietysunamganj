import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";

/**
 * ফর্মের প্রতিটি `<label>` কোন না কোনভাবে একটা কন্ট্রোলের সাথে বাঁধা থাকতে হবে,
 * নাহলে স্ক্রিন-রিডার শুধু "edit text" পড়ে — কোন ঘরে কী লিখতে হবে বোঝা যায় না।
 *
 * দুটো বৈধ উপায়:
 *   1. `<label htmlFor="x">` + `<input id="x">`
 *   2. `<label>নাম <input /></label>` — ইনপুট লেবেলের ভেতরে (wrapping)
 *
 * কেন সোর্স টেস্ট, রেন্ডার করা HTML নয়: `/dashboard` ও `/admin` লগইন ছাড়া
 * ৩০৭ দিয়ে সরে যায়, তাই `scripts/a11y-audit.mjs` ওগুলো মাপতে পারে না। আর
 * `eslint-plugin-jsx-a11y`-এর নিয়মটা এই কোডবেসে অনির্ভরযোগ্য প্রমাণিত হয়েছে
 * (`assert: "both"` ঠিক wrapping লেবেলকেও দোষ দেয়, `"either"` কিছুই ধরে না)।
 */

const SRC = join(process.cwd(), "src");
const CONTROL_TAGS = new Set(["input", "select", "textarea"]);

function tsxFiles(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      if (entry === "node_modules") continue;
      tsxFiles(full, out);
    } else if (entry.endsWith(".tsx") && !entry.endsWith(".test.tsx")) {
      out.push(full);
    }
  }
  return out;
}

type Finding = { file: string; line: number; text: string };

/** `<label>` এর ভেতরে (যেকোনো গভীরে) সরাসরি কন্ট্রোল আছে কি না। */
function hasNestedControl(label: ts.JsxElement | ts.JsxSelfClosingElement): boolean {
  let found = false;
  const visit = (node: ts.Node) => {
    if (found) return;
    if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tag = ts.isJsxElement(node) ? node.openingElement.tagName : node.tagName;
      const name = tag.getText();
      if (CONTROL_TAGS.has(name)) {
        found = true;
        return;
      }
    }
    ts.forEachChild(node, visit);
  };
  ts.forEachChild(label, visit);
  return found;
}

/**
 * `{children}` বা `{...props}` এর মতো কিছু পাস হলে লেবেলটা হয়তো র‍্যাপার
 * কম্পোনেন্ট — সোর্স দেখে বলা যায় না, তাই বাদ দেওয়া হয় (ভুল রিপোর্টের চেয়ে
 * চুপ থাকা ভালো; বাস্তবে এমন লেবেল এই কোডবেসে নেই)।
 */
function isIndeterminate(label: ts.JsxElement | ts.JsxSelfClosingElement): boolean {
  let indeterminate = false;
  const visit = (node: ts.Node) => {
    if (indeterminate) return;
    if (ts.isJsxExpression(node) && node.expression) {
      const text = node.expression.getText();
      if (text === "children" || text.startsWith("...")) {
        indeterminate = true;
        return;
      }
    }
    if (ts.isJsxSpreadAttribute(node)) {
      indeterminate = true;
      return;
    }
    ts.forEachChild(node, visit);
  };
  ts.forEachChild(label, visit);
  return indeterminate;
}

function scan(file: string): Finding[] {
  const source = ts.createSourceFile(
    file,
    readFileSync(file, "utf8"),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const findings: Finding[] = [];

  const visit = (node: ts.Node) => {
    const isLabel =
      (ts.isJsxElement(node) && node.openingElement.tagName.getText() === "label") ||
      (ts.isJsxSelfClosingElement(node) && node.tagName.getText() === "label");

    if (isLabel) {
      const attrs = ts.isJsxElement(node) ? node.openingElement.attributes : node.attributes;
      const hasHtmlFor = attrs.properties.some(
        (p) => ts.isJsxAttribute(p) && p.name.getText() === "htmlFor",
      );
      const linked =
        hasHtmlFor || hasNestedControl(node as ts.JsxElement) || isIndeterminate(node as ts.JsxElement);
      if (!linked) {
        const { line } = source.getLineAndCharacterOfPosition(node.getStart(source));
        findings.push({
          file: relative(process.cwd(), file),
          line: line + 1,
          text: node.getText(source).replace(/\s+/g, " ").slice(0, 60),
        });
      }
    }
    ts.forEachChild(node, visit);
  };

  visit(source);
  return findings;
}

describe("form labels are wired to their control", () => {
  it("every <label> has htmlFor or wraps its input", () => {
    const findings = tsxFiles(SRC).flatMap(scan);
    const report = findings.map((f) => `${f.file}:${f.line} → ${f.text}`).join("\n");
    expect(report, `\n${findings.length} label(s) with no control:\n${report}\n`).toBe("");
  });
});

/**
 * ডুপ্লিকেট id: কার্ড লিস্টে একই ফর্ম কম্পোনেন্ট বারবার বসলে বা কপি-পেস্টে
 * id দুইবার থাকলে `htmlFor`, `aria-describedby` আর অ্যাঙ্কর — সবই প্রথমটাতেই
 * আটকে যায়। আগের নিয়মের মতোই সোর্স থেকে মাপা, রেন্ডার ছাড়াই।
 */
describe("ids stay unique", () => {
  function collectIds(file: string): Map<string, number[]> {
    const source = ts.createSourceFile(
      file,
      readFileSync(file, "utf8"),
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX,
    );
    const ids = new Map<string, number[]>();

    const record = (attr: ts.JsxAttribute) => {
      if (attr.name.getText() !== "id") return;
      const init = attr.initializer;
      // only literal ids can be compared; `id={something}` might be unique at runtime
      if (!init || !ts.isStringLiteral(init)) return;
      const line = source.getLineAndCharacterOfPosition(attr.getStart(source)).line + 1;
      ids.set(init.text, [...(ids.get(init.text) ?? []), line]);
    };

    const visit = (node: ts.Node) => {
      // `id` on a component (<Field id="x">) is a prop, not a DOM id — skip it
      if (ts.isJsxAttribute(node) && node.name.getText() === "id") {
        const opening = node.parent.parent; // attributes -> opening element
        const tag = ts.isJsxOpeningElement(opening) || ts.isJsxSelfClosingElement(opening)
          ? opening.tagName.getText()
          : "";
        if (tag && tag[0] === tag[0].toLowerCase()) record(node);
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
    return ids;
  }

  it("no file declares the same id twice", () => {
    const findings: string[] = [];
    for (const file of tsxFiles(SRC)) {
      for (const [id, lines] of collectIds(file)) {
        if (lines.length > 1) {
          findings.push(`${relative(process.cwd(), file)}: "${id}" at lines ${lines.join(", ")}`);
        }
      }
    }
    const report = findings.join("\n");
    expect(report, `\n${findings.length} duplicated id(s):\n${report}\n`).toBe("");
  });
});
