import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

const botRoot =
  process.env.SAMY_BOT_SOURCE || path.resolve(process.cwd(), "../samy");
const dir = path.join(botRoot, "src/interaction/commands");
if (!fs.existsSync(dir)) throw new Error(`Bot source not found at ${dir}`);
function files(folder: string): string[] {
  return fs
    .readdirSync(folder, { withFileTypes: true })
    .flatMap((e) =>
      e.isDirectory()
        ? files(path.join(folder, e.name))
        : e.name.endsWith(".ts")
          ? [path.join(folder, e.name)]
          : [],
    );
}
function prop(
  object: ts.ObjectLiteralExpression,
  name: string,
): ts.Expression | undefined {
  return object.properties.find(
    (p): p is ts.PropertyAssignment =>
      ts.isPropertyAssignment(p) &&
      p.name.getText().replaceAll(/["']/g, "") === name,
  )?.initializer;
}
function string(node: ts.Expression | undefined) {
  return node && ts.isStringLiteralLike(node) ? node.text : "";
}
const commands = [] as Array<{
  name: string;
  description: string;
  category: string;
  options: Array<{
    name: string;
    description: string;
    type: number;
    required: boolean;
  }>;
  permissions: null;
  cooldown: null;
}>;
for (const file of files(dir)) {
  const source = ts.createSourceFile(
    file,
    fs.readFileSync(file, "utf8"),
    ts.ScriptTarget.Latest,
    true,
  );
  let found: ts.ObjectLiteralExpression | undefined;
  function visit(node: ts.Node) {
    if (
      ts.isNewExpression(node) &&
      node.expression.getText(source) === "Command" &&
      node.arguments?.[0] &&
      ts.isObjectLiteralExpression(node.arguments[0])
    )
      found = node.arguments[0];
    ts.forEachChild(node, visit);
  }
  visit(source);
  if (!found) continue;
  const name = string(prop(found, "name")),
    description = string(prop(found, "description"));
  if (!name || name === "debug") continue;
  const rawOptions = prop(found, "options");
  const options =
    rawOptions && ts.isArrayLiteralExpression(rawOptions)
      ? rawOptions.elements
          .filter(ts.isObjectLiteralExpression)
          .map((o) => ({
            name: string(prop(o, "name")),
            description: string(prop(o, "description")),
            type: Number(
              prop(o, "type")?.getText(source).match(/\d+/)?.[0] || 0,
            ),
            required: prop(o, "required")?.getText(source) === "true",
          }))
          .filter((o) => o.name)
      : [];
  commands.push({
    name,
    description,
    category: path.basename(path.dirname(file)),
    options,
    permissions: null,
    cooldown: null,
  });
}
commands.sort((a, b) => a.name.localeCompare(b.name));
fs.writeFileSync(
  path.join(process.cwd(), "src/content/commands.json"),
  JSON.stringify(commands, null, 2) + "\n",
);
console.log(`Exported ${commands.length} commands`);
