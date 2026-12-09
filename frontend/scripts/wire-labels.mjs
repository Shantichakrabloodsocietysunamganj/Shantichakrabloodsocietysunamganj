/**
 * One-shot codemod: give every orphan <label> an htmlFor and the control that
 * follows it a matching id. Ids are "<file-slug>-<line>", unique per file by
 * construction. Prints every edit so the diff can be reviewed by hand.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import ts from "typescript";

const CONTROL_TAGS = new Set(["input", "select", "textarea"]);
const files = process.argv.slice(2);
let total = 0;

for (const file of files) {
  const text = readFileSync(file, "utf8");
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const parts = file.split("/");
  const appAt = parts.indexOf("app");
  const compAt = parts.indexOf("components");
  const area =
    appAt === -1
      ? compAt === -1 ? "" : parts[compAt + 1]
      : parts[appAt + 1];
  const slugBase = (area === "dashboard" || area === "admin" ? parts[parts.indexOf(area) + 1] : area)
    .replace(/\.tsx$/, "")
    .replace(/[^a-zA-Z0-9]/g, "")
    .toLowerCase();

  /** @type {{start:number,end:number,insert:string}[]} */
  const edits = [];
  const used = new Set([...text.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));

  const visit = (node) => {
    const isLabel =
      (ts.isJsxElement(node) && node.openingElement.tagName.getText() === "label") ||
      (ts.isJsxSelfClosingElement(node) && node.tagName.getText() === "label");

    if (isLabel && ts.isJsxElement(node)) {
      const attrs = node.openingElement.attributes.properties;
      const hasFor = attrs.some((p) => ts.isJsxAttribute(p) && p.name.getText() === "htmlFor");
      const nested = node.children.some((child) =>
        ts.isJsxElement(child)
          ? CONTROL_TAGS.has(child.openingElement.tagName.getText())
          : ts.isJsxSelfClosingElement(child) && CONTROL_TAGS.has(child.tagName.getText()),
      );

      if (!hasFor && !nested) {
        // the control: next sibling after the label that is a control
        const siblings = /** @type {any} */ (node.parent)?.children ?? [];
        const idx = siblings.indexOf(node);
        let control;
        for (const sib of siblings.slice(idx + 1)) {
          if (ts.isJsxElement(sib)) {
            if (CONTROL_TAGS.has(sib.openingElement.tagName.getText())) { control = sib; break; }
            if (sib.openingElement.tagName.getText() === "div") break;
          } else if (ts.isJsxSelfClosingElement(sib)) {
            if (CONTROL_TAGS.has(sib.tagName.getText())) { control = sib; break; }
            break;
          }
        }
        if (!control) {
          console.log(`SKIP (no control found) ${file}:${node.getStart(source)}`);
        } else {
          const { line } = source.getLineAndCharacterOfPosition(node.getStart(source));
          const controlAttrs = ts.isJsxElement(control)
            ? control.openingElement.attributes.properties
            : control.attributes.properties;
          const getAttr = (name) => {
            const a = controlAttrs.find((p) => ts.isJsxAttribute(p) && p.name.getText() === name);
            return a && a.initializer ? a.initializer.getText().replace(/[{}"]/g, "").trim() : "";
          };
          const raw =
            getAttr("value").match(/\.([a-zA-Z0-9_]+)$/)?.[1] ||
            getAttr("name") || "";
          const fieldName = raw
            .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
            .toLowerCase()
            .replace(/_/g, "-");
          let id = fieldName ? `${slugBase}-${fieldName}` : `${slugBase}-${line + 1}`;
          let n = 2;
          while (used.has(id)) id = `${slugBase}-${line + 1}-${n++}`;
          used.add(id);

          const labelOpen = node.openingElement;
          const controlOpen = ts.isJsxElement(control) ? control.openingElement : control;
          // keep the file's own layout: a multi-line tag gets the attribute on a new line
          // with the same indent as its siblings, a single-line tag stays single-line.
          const attrText = (el) => {
            const base = ts.isJsxElement(el) ? el.openingElement : el;
            return source.text.slice(base.getStart(source), base.end);
          };
          const insert = (el, snippet) => {
            const txt = attrText(el);
            const m = txt.match(/\n([ \t]+)/);
            const at = (ts.isJsxElement(el) ? el.openingElement : el).tagName.end;
            return { start: at, end: at, insert: m ? `\n${m[1]}${snippet}` : ` ${snippet}` };
          };
          edits.push(insert(node, `htmlFor="${id}"`));
          edits.push(insert(control, `id="${id}"`));
          console.log(`${file}:${line + 1}  →  ${id}`);
          total++;
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);

  edits.sort((a, b) => b.start - a.start);
  let out = text;
  for (const e of edits) out = out.slice(0, e.start) + e.insert + out.slice(e.end);
  if (edits.length) writeFileSync(file, out);
}

console.log(`\n${total} label(s) wired in ${files.length} file(s)`);
