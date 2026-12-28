import { existsSync, globSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

import ts from "typescript";
import { expect, test } from "vite-plus/test";

import { DEFAULT_LOCALE } from "@/i18n/config";
import resources from "@/locales/all.server";

const SRC = fileURLToPath(new URL("..", import.meta.url));
const NAMESPACES = new Set<string>(Object.keys(resources[DEFAULT_LOCALE]));
// 打包時會從路由檔移除的匯出，連同只有它們用到的匯入
const SERVER_EXPORTS = new Set(["loader", "action", "middleware", "headers"]);

const FAQ_SECTION = join(SRC, "components/faq-section.tsx");

interface Module {
  imports: string[];
  /** 用到的分類與所在位置 */
  uses: { namespace: string; position: string }[];
}

/** 將匯入路徑轉為檔案路徑；套件、樣式與只在伺服器執行的檔案回傳 null */
function resolveImport(specifier: string, from: string): string | null {
  if (!/^(@\/|\.)/.test(specifier) || /\.server$|\?|\.css$/.test(specifier)) return null;

  const base = specifier.startsWith("@/")
    ? join(SRC, specifier.slice(2))
    : join(dirname(from), specifier);
  const path = [base, `${base}.ts`, `${base}.tsx`, join(base, "index.ts")].find(
    (candidate) => existsSync(candidate) && statSync(candidate).isFile(),
  );
  if (!path) throw new Error(`${relative(SRC, from)} 匯入的 ${specifier} 不存在`);
  return path;
}

function parse(path: string): ts.SourceFile {
  return ts.createSourceFile(path, readFileSync(path, "utf8"), ts.ScriptTarget.Latest, true);
}

function isServerExport(node: ts.Statement): boolean {
  if (!ts.canHaveModifiers(node)) return false;
  if (!ts.getModifiers(node)?.some(({ kind }) => kind === ts.SyntaxKind.ExportKeyword))
    return false;
  if (ts.isFunctionDeclaration(node)) return SERVER_EXPORTS.has(node.name?.text ?? "");
  return (
    ts.isVariableStatement(node) &&
    node.declarationList.declarations.every((item) => SERVER_EXPORTS.has(item.name.getText()))
  );
}

function getImportedNames({ importClause }: ts.ImportDeclaration): string[] {
  const { name, namedBindings } = importClause ?? {};
  const names = name ? [name.text] : [];
  if (namedBindings && ts.isNamedImports(namedBindings)) {
    names.push(...namedBindings.elements.map((element) => element.name.text));
  } else if (namedBindings) {
    names.push(namedBindings.name.text);
  }
  return names;
}

function findVariable(source: ts.SourceFile, name: string): ts.Expression | undefined {
  for (const statement of source.statements) {
    if (!ts.isVariableStatement(statement)) continue;
    const found = statement.declarationList.declarations.find(
      (item) => item.name.getText() === name,
    );
    if (found) return found.initializer;
  }
  return undefined;
}

function readModule(path: string, source = parse(path)): Module {
  const isRoute = path.startsWith(join(SRC, "routes")) || path === join(SRC, "root.tsx");
  const statements = source.statements.filter((item) => !(isRoute && isServerExport(item)));
  const imports = new Set<string>();
  const uses: Module["uses"] = [];
  let resourcesName: string | undefined;

  function getPosition(node: ts.Node) {
    const { line } = source.getLineAndCharacterOfPosition(node.getStart());
    return `${relative(SRC, path)}:${line + 1}`;
  }

  function fail(node: ts.Node): never {
    throw new Error(`${getPosition(node)} 無法判斷用到哪個分類，請改用這份測試看得懂的寫法`);
  }

  function addUse(namespace: string, node: ts.Node) {
    if (!NAMESPACES.has(namespace)) fail(node);
    uses.push({ namespace, position: getPosition(node) });
  }

  function addImport(specifier: string) {
    const resolved = resolveImport(specifier, path);
    if (resolved) imports.add(resolved);
  }

  /** useTranslation 等函式的分類參數：字串、陣列，或指向它們的常數 */
  function addNamespaces(expression: ts.Expression, position: ts.Node, file = source) {
    if (ts.isAsExpression(expression)) {
      addNamespaces(expression.expression, position, file);
    } else if (ts.isStringLiteralLike(expression)) {
      addUse(expression.text, position);
    } else if (ts.isArrayLiteralExpression(expression)) {
      for (const element of expression.elements) addNamespaces(element, position, file);
    } else if (ts.isIdentifier(expression)) {
      const variable = findVariable(file, expression.text);
      const declaration = file.statements
        .filter(ts.isImportDeclaration)
        .find((item) => getImportedNames(item).includes(expression.text));
      const importedPath =
        declaration &&
        resolveImport((declaration.moduleSpecifier as ts.StringLiteral).text, file.fileName);
      if (variable) {
        addNamespaces(variable, position, file);
      } else if (importedPath) {
        const imported = parse(importedPath);
        addNamespaces(
          findVariable(imported, expression.text) ?? fail(position),
          position,
          imported,
        );
      } else if (path !== FAQ_SECTION || expression.text !== "namespace") {
        // FaqSection 的分類由 props 傳入，在使用它的地方收集
        fail(position);
      }
    } else {
      fail(position);
    }
  }

  function addBindings(pattern: ts.BindingName) {
    if (!ts.isObjectBindingPattern(pattern)) fail(pattern);
    for (const { dotDotDotToken, propertyName, name } of pattern.elements) {
      const key = propertyName ?? name;
      if (dotDotDotToken || !(ts.isIdentifier(key) || ts.isStringLiteral(key))) fail(pattern);
      addUse(key.text, pattern);
    }
  }

  /** resources[locale].分類、解構，或 Object.values(resources).flatMap(({ 分類 }) => …) */
  function addResourcesUse(node: ts.Identifier) {
    const texts = node.parent;
    if (ts.isShorthandPropertyAssignment(texts)) return; // 交給 i18next 初始化
    if (ts.isCallExpression(texts) && texts.expression.getText() === "Object.values") {
      const call = texts.parent.parent;
      const callback = ts.isCallExpression(call) ? call.arguments[0] : fail(node);
      if (!ts.isArrowFunction(callback)) fail(node);
      return addBindings(callback.parameters[0].name);
    }
    if (!ts.isElementAccessExpression(texts) && !ts.isPropertyAccessExpression(texts)) fail(node);

    const { parent } = texts;
    if (ts.isPropertyAccessExpression(parent)) return addUse(parent.name.text, node);
    if (ts.isElementAccessExpression(parent)) {
      return addNamespaces(parent.argumentExpression, node);
    }
    if (ts.isVariableDeclaration(parent)) return addBindings(parent.name);
    fail(node);
  }

  /** t() 或 i18nKey 的鍵；冒號前面必須是寫明的分類，不可為 `${ns}:${key}`、ns + ":title" */
  function checkKey(node: ts.Node) {
    if (ts.isTemplateExpression(node)) {
      const hasColon = node.templateSpans.some(({ literal }) => literal.text.includes(":"));
      if (hasColon && !node.head.text.includes(":")) fail(node);
    } else if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken) {
      const hasColon = (item: ts.Node) => ts.isStringLiteralLike(item) && item.text.includes(":");
      if (hasColon(node.right) && !node.left.getText().includes(":")) fail(node);
    }
    ts.forEachChild(node, checkKey);
  }

  function visit(node: ts.Node) {
    if (ts.isTypeNode(node)) return;

    if (ts.isCallExpression(node)) {
      const [first, second] = node.arguments;
      const name = ts.isPropertyAccessExpression(node.expression)
        ? node.expression.name.text
        : node.expression.getText();
      if (node.expression.kind === ts.SyntaxKind.ImportKeyword) {
        addImport((first as ts.StringLiteral).text);
      } else if (name === "useTranslation") {
        if (first) addNamespaces(first, node);
        else addUse("common", node);
      } else if (name === "getFixedT") {
        if (second) addNamespaces(second, node);
        else addUse("common", node);
      } else if (name === "t" && first) {
        checkKey(first);
      }
    } else if (ts.isJsxAttribute(node) && node.name.getText() === "i18nKey") {
      if (node.initializer) checkKey(node.initializer);
    } else if (ts.isJsxSpreadAttribute(node)) {
      if (node.parent.parent.tagName.getText() === "FaqSection") fail(node);
    } else if (ts.isJsxAttribute(node) && /^(ns|namespace)$/.test(node.name.getText())) {
      const value = node.initializer;
      if (!value) fail(node);
      if (ts.isStringLiteral(value)) addNamespaces(value, node);
      else if (ts.isJsxExpression(value) && value.expression) addNamespaces(value.expression, node);
      else fail(node);
    } else if (ts.isPropertyAssignment(node) && node.name.getText() === "ns") {
      addNamespaces(node.initializer, node);
    } else if (ts.isShorthandPropertyAssignment(node) && node.name.text === "ns") {
      addNamespaces(node.name, node);
    } else if (ts.isStringLiteralLike(node) || ts.isTemplateHead(node)) {
      // 「分類:鍵」，後半可以是動態的，例如 `sky:planets.${id}`
      const [, prefix] = /^([a-z-]+):(?!\s)/.exec(node.text) ?? [];
      if (NAMESPACES.has(prefix)) addUse(prefix, node);
      // 分類本身是動態的，例如 `${namespace}:title`
      if (ts.isTemplateHead(node) && node.text === "") {
        const [{ literal }] = (node.parent as ts.TemplateExpression).templateSpans;
        if (/^:[a-z]/i.test(literal.text)) fail(node);
      }
    } else if (ts.isIdentifier(node) && node.text === resourcesName) {
      addResourcesUse(node);
    }
    ts.forEachChild(node, visit);
  }

  const identifiers = new Set<string>();
  function collectIdentifiers(node: ts.Node) {
    if (ts.isIdentifier(node)) identifiers.add(node.text);
    ts.forEachChild(node, collectIdentifiers);
  }
  statements.filter((item) => !ts.isImportDeclaration(item)).forEach(collectIdentifiers);

  for (const statement of statements) {
    if (ts.isImportDeclaration(statement)) {
      const { text } = statement.moduleSpecifier as ts.StringLiteral;
      const names = getImportedNames(statement);
      const isUsed = names.length === 0 || names.some((name) => identifiers.has(name));
      if (statement.importClause?.isTypeOnly || !isUsed) continue;
      addImport(text);
      if (text === "@/locales") resourcesName = statement.importClause?.name?.text;
    } else if (ts.isExportDeclaration(statement)) {
      if (statement.moduleSpecifier && !statement.isTypeOnly) {
        addImport((statement.moduleSpecifier as ts.StringLiteral).text);
      }
    } else {
      visit(statement);
    }
  }
  return { imports: [...imports], uses };
}

const modules = new Map<string, Module>();
const TEXTS = join(SRC, "locales/texts/");

/** 沿著匯入關係收集瀏覽器會執行的檔案用到的分類（附上一個位置），以及登記的分類 */
function collect(entries: string[]) {
  const used = new Map<string, string>();
  const registered = new Set<string>();
  const queue = entries.map((entry) => join(SRC, entry));
  const visited = new Set(queue);

  for (const path of queue) {
    if (path.startsWith(TEXTS)) {
      registered.add(path.slice(TEXTS.length).replace(/\.ts$/, ""));
      continue;
    }
    if (/locales\/(zh-TW|en)\//.test(path)) {
      throw new Error(`${entries[0]} 直接匯入了 ${relative(SRC, path)}，請改用 locales/texts`);
    }
    const { imports, uses } = modules.get(path) ?? readModule(path);
    modules.set(path, { imports, uses });
    for (const { namespace, position } of uses) {
      if (!used.has(namespace)) used.set(namespace, position);
    }
    for (const item of imports) {
      if (!visited.has(item)) {
        visited.add(item);
        queue.push(item);
      }
    }
  }
  return { used, registered };
}

/** 有畫面的路由；只有 loader 的（API、小工具等）不會在瀏覽器執行 */
const ROUTES = globSync(["routes/*.{ts,tsx}", "routes/*/route.tsx"], { cwd: SRC })
  .filter((path) => /^export default /m.test(readFileSync(join(SRC, path), "utf8")))
  .sort();

test("routes_register_every_text_they_use", () => {
  expect(ROUTES.length).toBeGreaterThan(30);

  // 根版面在每一頁都會執行，用到的由進入點登記
  const shared = collect(["entry.client.tsx", "root.tsx"]);
  const problems: string[] = [];

  function check(name: string, { used, registered }: ReturnType<typeof collect>) {
    const available = new Set([...registered, ...shared.registered]);
    for (const [namespace, position] of used) {
      if (!available.has(namespace)) {
        problems.push(`${name} 沒有匯入 "@/locales/texts/${namespace}"（${position} 用到）`);
      }
    }
    for (const namespace of registered) {
      if (!used.has(namespace)) {
        problems.push(`${name} 匯入了用不到的 "@/locales/texts/${namespace}"`);
      }
    }
  }

  check("entry.client.tsx", shared);
  for (const route of ROUTES) check(route, collect([route]));

  expect(problems).toEqual([]);
});

test("unclear_namespaces_are_rejected", () => {
  function read(code: string, file = "routes/example.tsx") {
    const path = join(SRC, file);
    return () =>
      readModule(
        path,
        ts.createSourceFile(path, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX),
      ).uses.map(({ namespace }) => namespace);
  }

  for (const code of [
    "useTranslation(namespace);",
    "resources[locale][namespace];",
    "<FaqSection namespace={namespace} />;",
    "<FaqSection {...props} />;",
    "t(`${ns}:${key}`);",
    "t(isShort ? `${ns}:${key}` : key);",
    'i18n.t(ns + ":title");',
    't(ns + ":" + key);',
    "t(key, { ns });",
    "<Trans t={t} i18nKey={`${ns}:${key}`} />;",
  ]) {
    expect.soft(read(`import resources from "@/locales";\n${code}`), code).toThrow("無法判斷");
  }

  expect(read("useTranslation(namespace);", "components/faq-section.tsx")()).toEqual([]);
  expect(read('const ns = "sky"; t(key, { ns });')()).toEqual(["sky"]);
  expect(
    read('t("sky:planets." + id); t(`list.${id}`, { time: `${hours}:${minutes}` });')(),
  ).toEqual(["sky"]);
});

test("each_text_file_registers_its_own_namespace", () => {
  const files = globSync("*.ts", { cwd: TEXTS }).map((file) => file.replace(/\.ts$/, ""));
  expect(files.sort()).toEqual([...NAMESPACES].sort());

  for (const name of files) {
    expect.soft(readFileSync(join(TEXTS, `${name}.ts`), "utf8"), `locales/texts/${name}.ts`)
      .toBe(`import { registerTexts } from "..";
import en from "../en/${name}";
import zhTW from "../zh-TW/${name}";

registerTexts("${name}", { "zh-TW": zhTW, en });
`);
  }
});
