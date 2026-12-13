import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { DICT } from "./i18n";
import { toBangla, toEnglish } from "./i18n-dict";

/**
 * বাংলা UI-তে ইংরেজি লেখা।
 *
 * সাইটের ডিফল্ট ভাষা বাংলা। কোনো লেবেল/শিরোনাম/বাটন সরাসরি ইংরেজিতে লেখা
 * থাকলে বাংলা ব্যবহারকারী সেটা পড়তে পারেন না — আর স্ক্রিন-রিডারও বাংলা
 * উচ্চারণে ইংরেজি পড়ে, যা বোধগম্য নয়।
 *
 * এখানে শুধু *দৃশ্যমান লেখা* ধরা হয় (`>Some text<`), বিকল্প হিসেবে
 * `lang === "en" ? … : …` বা `tx("…")` দিয়ে অনূদিত হলে ছেড়ে দেওয়া হয়।
 */

const SRC = join(process.cwd(), "src");

function files(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (entry === "node_modules") continue;
    try {
      if (readdirSync(full)) {
        files(full, out);
        continue;
      }
    } catch {
      /* not a directory */
    }
    if (entry.endsWith(".tsx") && !entry.endsWith(".test.tsx")) out.push(full);
  }
  return out;
}

/** ইচ্ছাকৃতভাবে ইংরেজি রাখা শব্দ — ব্র্যান্ড, প্রোটোকল, মান */
const ALLOWED = new Set([
  "Facebook", "YouTube", "Instagram", "WhatsApp", "Messenger", "Twitter", "Google",
  "Bangladesh", "Sylhet", "Sunamganj", "Shantichakra", "SMS", "OTP", "ID", "URL",
  "PDF", "CSV", "FAQ", "SEO", "AI", "USD", "N/A",
]);

describe("the Bangla UI does not fall back to English", () => {
  it("visible text is translated through tx()/t()/tr()", () => {
    const bad: string[] = [];
    const VISIBLE = />\s*([A-Za-z][A-Za-z0-9 ,.'&()/+-]{5,60})\s*</g;

    for (const file of files(SRC)) {
      // social/metadata files render outside the UI shell
      if (file.includes("opengraph-image") || file.includes("icon")) continue;
      const src = readFileSync(file, "utf8");
      src.split("\n").forEach((line, i) => {
        // ⚠️ আগে শুধু `/\bt\(/` ছিল, ফলে "tracking-tight"/"font-bold t…"
        // একই class-এর `t(`-ও মিলে যেত — আর ওই লাইনে থাকা অনূদিত না-হওয়া
        // ইংরেজি লেখা (যেমন "User & Role Management") চোখ এড়িয়ে যেত।
        // এখন শুধু আসল ফাংশন-কল ধরা হয়: `t("…")` / `tx("…")` / `tr("…")`।
        if (
          /\b(?:tx|tr|t)\s*\(\s*["'`]/.test(line) ||
          /lang ===|en \?|placeholder|title=|alt=/.test(line)
        )
          return;
        let m: RegExpExecArray | null;
        VISIBLE.lastIndex = 0;
        while ((m = VISIBLE.exec(line))) {
          const text = m[1].trim();
          const words = text.split(/\s+/);
          // এক-শব্দের ব্র্যান্ড নাম বাদ; একাধিক ইংরেজি শব্দ = অনূদিত হয়নি
          if (words.length < 2) continue;
          if (words.every((w) => ALLOWED.has(w.replace(/[^\w]/g, "")))) continue;
          if (!/^[A-Za-z]/.test(text)) continue;
          // `{new Date(x).getTime()}` — কোড, লেখা নয়
          if (/[(){}.\[\]=;]/.test(text)) continue;
          bad.push(`${relative(process.cwd(), file)}:${i + 1} → "${text}"`);
        }
      });
    }

    expect(bad.join("\n"), `\n${bad.length} untranslated string(s):\n${bad.join("\n")}\n`).toBe("");
  });

  it("the page-level lang attribute follows the chosen language", () => {
    // WCAG 3.1.1 — ভুল lang হলে স্ক্রিন-রিডার পুরো পাতা ভুল উচ্চারণে পড়ে
    const layout = readFileSync(join(SRC, "app/layout.tsx"), "utf8");
    expect(layout, "<html> should take lang from the resolved language").toMatch(/<html[^>]*lang=\{lang\}/);
    const server = readFileSync(join(SRC, "lib/i18n-server.ts"), "utf8");
    expect(server, "getLang should read the cookie").toMatch(/cookie/i);
  });
});

function translationFiles(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules") continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      translationFiles(full, out);
    } else if (/\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

/** Return values only when a translator argument is a literal or literal-only ternary. */
function literalTranslationAlternatives(expression: ts.Expression): string[] | null {
  if (ts.isStringLiteralLike(expression) || ts.isNoSubstitutionTemplateLiteral(expression)) {
    return [expression.text];
  }
  if (ts.isParenthesizedExpression(expression)) {
    return literalTranslationAlternatives(expression.expression);
  }
  if (ts.isConditionalExpression(expression)) {
    const whenTrue = literalTranslationAlternatives(expression.whenTrue);
    const whenFalse = literalTranslationAlternatives(expression.whenFalse);
    return whenTrue && whenFalse ? [...new Set([...whenTrue, ...whenFalse])] : null;
  }
  return null;
}

/** Collect imported key-based `t` names and tiny local wrappers that forward to them. */
function keyTranslatorAliases(sourceFile: ts.SourceFile): {
  aliases: Set<string>;
  forwardingCalls: Set<ts.CallExpression>;
} {
  const aliases = new Set<string>();
  const forwardingCalls = new Set<ts.CallExpression>();
  const collectImports = (node: ts.Node) => {
    if (
      ts.isImportDeclaration(node) &&
      ts.isStringLiteral(node.moduleSpecifier) &&
      node.moduleSpecifier.text === "@/lib/i18n" &&
      node.importClause &&
      !node.importClause.isTypeOnly &&
      node.importClause.namedBindings &&
      ts.isNamedImports(node.importClause.namedBindings)
    ) {
      for (const specifier of node.importClause.namedBindings.elements) {
        const imported = specifier.propertyName?.text ?? specifier.name.text;
        if (!specifier.isTypeOnly && imported === "t") aliases.add(specifier.name.text);
      }
    }
    ts.forEachChild(node, collectImports);
  };
  collectImports(sourceFile);

  const forwardedCall = (body: ts.ConciseBody | undefined): ts.CallExpression | null => {
    if (!body) return null;
    let expression: ts.Expression;
    if (ts.isBlock(body)) {
      if (body.statements.length !== 1) return null;
      const statement = body.statements[0];
      if (!ts.isReturnStatement(statement) || !statement.expression) return null;
      expression = statement.expression;
    } else {
      expression = body;
    }
    return ts.isCallExpression(expression) && ts.isIdentifier(expression.expression)
      ? expression
      : null;
  };

  // Follow only direct aliases and one-expression forwarding helpers. Keeping
  // these names separate from `tx`/`tr` prevents `t as tr` from being treated
  // as the value-based `tr(text, lang)` API.
  let changed = true;
  while (changed) {
    changed = false;
    const collectAliases = (node: ts.Node) => {
      let localName: string | null = null;
      let targetName: string | null = null;
      let forwarding: ts.CallExpression | null = null;

      if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) {
        localName = node.name.text;
        if (ts.isIdentifier(node.initializer)) {
          targetName = node.initializer.text;
        } else if (ts.isArrowFunction(node.initializer) || ts.isFunctionExpression(node.initializer)) {
          forwarding = forwardedCall(node.initializer.body);
          targetName =
            forwarding && ts.isIdentifier(forwarding.expression) ? forwarding.expression.text : null;
        }
      } else if (ts.isFunctionDeclaration(node) && node.name) {
        localName = node.name.text;
        forwarding = forwardedCall(node.body);
        targetName =
          forwarding && ts.isIdentifier(forwarding.expression) ? forwarding.expression.text : null;
      }

      if (targetName && aliases.has(targetName)) {
        if (forwarding) forwardingCalls.add(forwarding);
        if (localName && !aliases.has(localName)) {
          aliases.add(localName);
          changed = true;
        }
      }
      ts.forEachChild(node, collectAliases);
    };
    collectAliases(sourceFile);
  }

  return { aliases, forwardingCalls };
}

describe("application literal translation calls", () => {
  it("has a runtime dictionary entry in the correct language direction", () => {
    const bad: string[] = [];
    const checked = new Set<string>();

    for (const file of translationFiles(SRC)) {
      const relativePath = relative(SRC, file).split(sep).join("/");
      // Dictionary declarations describe translations, not application callsites.
      if (relativePath.startsWith("lib/i18n-dict/")) continue;

      const source = readFileSync(file, "utf8");
      const scriptKind = file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
      const sourceFile = ts.createSourceFile(
        file,
        source,
        ts.ScriptTarget.Latest,
        true,
        scriptKind,
      );
      const { aliases: keyTranslators } = keyTranslatorAliases(sourceFile);
      const translators = new Set(["tx", "tr"]);
      // useTr() exposes the same value-based translator as `t`, sometimes
      // renamed to `tx` or another local identifier.
      const collectUseTrAliases = (node: ts.Node) => {
        if (
          ts.isVariableDeclaration(node) &&
          ts.isObjectBindingPattern(node.name) &&
          node.initializer &&
          ts.isCallExpression(node.initializer) &&
          ts.isIdentifier(node.initializer.expression) &&
          node.initializer.expression.text === "useTr"
        ) {
          for (const element of node.name.elements) {
            const property = element.propertyName
              ? ts.isIdentifier(element.propertyName)
                ? element.propertyName.text
                : null
              : ts.isIdentifier(element.name)
                ? element.name.text
                : null;
            if (
              property === "t" &&
              ts.isIdentifier(element.name) &&
              !keyTranslators.has(element.name.text)
            ) {
              translators.add(element.name.text);
            }
          }
        }
        ts.forEachChild(node, collectUseTrAliases);
      };
      collectUseTrAliases(sourceFile);
      // Imported key-based names win if a local identifier overlaps a legacy
      // value-based name such as `tr`.
      for (const name of keyTranslators) translators.delete(name);

      const visit = (node: ts.Node) => {
        if (
          ts.isCallExpression(node) &&
          ts.isIdentifier(node.expression) &&
          translators.has(node.expression.text) &&
          node.arguments.length > 0
        ) {
          const alternatives = literalTranslationAlternatives(node.arguments[0]);
          if (alternatives !== null) {
            for (const key of alternatives) {
              checked.add(`${relativePath}|${key}`);
              const mapped = /[ঀ-৿]/.test(key)
                ? toEnglish(key)
                : toBangla(key);
              if (!mapped) {
                const line = sourceFile.getLineAndCharacterOfPosition(node.getStart()).line + 1;
                bad.push(`${relativePath}:${line} → ${JSON.stringify(key)}`);
              }
            }
          }
        }
        ts.forEachChild(node, visit);
      };
      visit(sourceFile);
    }

    const rendered = bad.join(" | ");
    expect(rendered, `Found ${bad.length} application literal translation gap(s): ${rendered}`).toBe("");
    expect(
      checked.has("app/donors/DonorsClient.tsx|donor found") &&
        checked.has("app/donors/DonorsClient.tsx|donors found"),
      "Should check both literal branches of the donor-result count",
    ).toBe(true);
  });

  it("checks imported key-based t() calls against the runtime dictionary", () => {
    const bad: string[] = [];
    const dynamic: string[] = [];
    const checked: Array<{ file: string; key: string }> = [];

    for (const file of translationFiles(SRC)) {
      const relativePath = relative(SRC, file).split(sep).join("/");
      if (relativePath.startsWith("lib/i18n-dict/")) continue;

      const source = readFileSync(file, "utf8");
      const sourceFile = ts.createSourceFile(
        file,
        source,
        ts.ScriptTarget.Latest,
        true,
        file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
      );
      const { aliases: keyTranslators, forwardingCalls } = keyTranslatorAliases(sourceFile);
      if (keyTranslators.size === 0) continue;

      const visit = (node: ts.Node) => {
        if (
          ts.isCallExpression(node) &&
          ts.isIdentifier(node.expression) &&
          keyTranslators.has(node.expression.text) &&
          node.arguments.length > 0
        ) {
          const arg = node.arguments[0];
          const key =
            ts.isStringLiteralLike(arg) || ts.isNoSubstitutionTemplateLiteral(arg)
              ? arg.text
              : null;
          if (key !== null) {
            checked.push({ file: relativePath, key });
            if (!Object.prototype.hasOwnProperty.call(DICT, key)) {
              const line = sourceFile.getLineAndCharacterOfPosition(node.getStart()).line + 1;
              bad.push(`${relativePath}:${line} → unknown runtime DICT key ${JSON.stringify(key)}`);
            }
          } else if (!forwardingCalls.has(node)) {
            const line = sourceFile.getLineAndCharacterOfPosition(node.getStart()).line + 1;
            dynamic.push(`${relativePath}:${line} → non-literal key argument ${arg.getText(sourceFile)}`);
          }
        }
        ts.forEachChild(node, visit);
      };
      visit(sourceFile);
    }

    const rendered = bad.join(" | ");
    expect(rendered, `Found ${bad.length} key-based translation gap(s): ${rendered}`).toBe("");
    expect(
      dynamic.join(" | "),
      `Found ${dynamic.length} unsupported non-literal key argument(s): ${dynamic.join(" | ")}`,
    ).toBe("");
    expect(checked.length, "Expected literal key-based t() calls to be checked").toBeGreaterThan(0);
    expect(
      checked.some((call) => call.file === "components/nav/MobileMenu.tsx"),
      "Should follow MobileMenu's aliased import and local forwarding helper without confusing `tr` with value-based tr()",
    ).toBe(true);
  });
});

describe("application accessibility labels", () => {
  it("does not hardcode untranslated aria-label values", () => {
    const bad: string[] = [];
    // Brand names and the intentionally bilingual language selector are language-neutral.
    const allowedLabels = new Set(["Facebook", "WhatsApp", "ভাষা / Language"]);

    for (const file of translationFiles(SRC)) {
      const relativePath = relative(SRC, file).split(sep).join("/");
      // Dictionary declarations are not rendered application callsites.
      if (relativePath.startsWith("lib/i18n-dict/")) continue;

      const source = readFileSync(file, "utf8");
      const sourceFile = ts.createSourceFile(
        file,
        source,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX,
      );
      const visit = (node: ts.Node) => {
        if (
          ts.isJsxAttribute(node) &&
          ts.isIdentifier(node.name) &&
          node.name.text === "aria-label"
        ) {
          const initializer = node.initializer;
          const value =
            initializer && ts.isStringLiteralLike(initializer)
              ? initializer.text
              : initializer &&
                  ts.isJsxExpression(initializer) &&
                  initializer.expression &&
                  ts.isStringLiteralLike(initializer.expression)
                ? initializer.expression.text
                : null;
          if (value && !allowedLabels.has(value)) {
            const line = sourceFile.getLineAndCharacterOfPosition(node.getStart()).line + 1;
            bad.push(`${relativePath}:${line} → ${JSON.stringify(value)}`);
          }
        }
        ts.forEachChild(node, visit);
      };
      visit(sourceFile);
    }

    const rendered = bad.join(" | ");
    expect(rendered, `Found ${bad.length} hardcoded application aria-label(s): ${rendered}`).toBe("");
  });
});

describe("page titles follow the chosen language", () => {
  it("no page uses a static metadata title", () => {
    // `export const metadata` স্ট্যাটিক — কুকি পড়তে পারে না, তাই ইংরেজি
    // বেছে নিলেও ব্রাউজার ট্যাব/বুকমার্ক/সার্চে বাংলা শিরোনামই থাকত।
    const bad: string[] = [];
    const walk = (dir: string) => {
      for (const entry of readdirSync(dir)) {
        const full = join(dir, entry);
        try {
          readdirSync(full);
          walk(full);
          continue;
        } catch {
          /* file */
        }
        if (!entry.endsWith(".tsx")) continue;
        const src = readFileSync(full, "utf8");
        if (/export const metadata: Metadata = \{/.test(src)) {
          bad.push(relative(process.cwd(), full));
        }
      }
    };
    walk(join(SRC, "app"));
    expect(bad.join("\n"), `\n${bad.length} static metadata export(s) — use generateMetadata():\n${bad.join("\n")}\n`).toBe("");
  });

  it("the root title template is not duplicated into page titles", () => {
    // বাংলা ও ইংরেজি দুই মোডে দেখা গেছে: টেমপ্লেটে ব্র্যান্ড নাম দুবার বসে গিয়েছিল
    const layout = readFileSync(join(SRC, "app/layout.tsx"), "utf8");
    const m = /template:\s*(`[^`]*`|"[^"]*")/.exec(layout);
    expect(m, "root layout should define a title template").not.toBeNull();
    const tpl = m![1];
    const brandCount = (tpl.match(/Shantichakra Blood Society Sunamganj/g) ?? []).length;
    expect(brandCount, `template repeats the brand ${brandCount}×: ${tpl}`).toBe(1);
  });
});
