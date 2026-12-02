#!/usr/bin/env node
// 文書の検査: git に入れている文書（*.md。CLAUDE.md・README.md を含む）が、たどれない場所を指していないか・個人の絶対パスを書いていないかを見る。
// 落とすのは 2 つ: バッククォートかリンクで書いたリポの中のパスが実在しない／個人の絶対パス（/Users/…）を書いている。
// 落ちたら、文書の側を今ある場所に直すか、指すのをやめる。動かし方: node scripts/check-docs.mjs（依存なし）
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const git = (args) => execFileSync("git", ["-c", "core.quotepath=off", "-C", root, ...args], { encoding: "utf8" });

// 見本・写し取りの置き場は、文書の形をしていても見ない
const SKIP = /(^|\/)(node_modules|fixtures?|__fixtures__|__snapshots__|testdata|vendor)\//;
// 外から取って入れたスキル（skills-lock.json に有る物）は持ち主の配布物なので見ない
let locked = [];
try { locked = Object.keys(JSON.parse(fs.readFileSync(path.join(root, "skills-lock.json"), "utf8")).skills || {}); } catch {}
const lockedSkill = (f) => locked.some((n) => [".claude/skills/", ".agents/skills/", "skills/"].some((d) => f.startsWith(d + n + "/")));
// 台本や夜の処理が書く記録（.gitattributes で linguist-generated の印を付けた物）は、人が書く文書ではないので見ない
const generated = (list) => {
  if (!list.length) return new Set();
  const a = execFileSync("git", ["-c", "core.quotepath=off", "-C", root, "check-attr", "-z", "--stdin", "linguist-generated"], { input: list.join("\0") + "\0", encoding: "utf8", maxBuffer: 256 * 1024 * 1024 }).split("\0");
  const out = new Set();
  for (let i = 0; i + 2 < a.length; i += 3) if (a[i + 2] === "set" || a[i + 2] === "true") out.add(a[i]);
  return out;
};
const listed = git(["ls-files", "-z", "--", "*.md", "*.mdx"]).split("\0").filter((f) => f && !SKIP.test(f) && !lockedSkill(f));
const gen = generated(listed);
const docs = listed.filter((f) => !gen.has(f));
const top = new Set(fs.readdirSync(root));
// ひな形のパス（<名前>・*・…・{a,b}・$変数）は、実在を確かめない
const TEMPLATE = /[<>*…{}$]|\.\.\./;
// .gitignore で外している物（手元や NAS にだけ有る物）は、無くても落とさない
// 自動で作られる物の印（linguist-generated）が付いた場所も、台本やアプリが後で書き出す先なので、まだ無くても落とさない
function ignored(p) {
  const n = path.normalize(p);
  if (n.startsWith("..") || path.isAbsolute(n)) return false;   // リポの外を指す物は git に聞けない
  try { execFileSync("git", ["-C", root, "check-ignore", "-q", n], { stdio: "ignore" }); return true; } catch {}
  try { return generated([n]).has(n); } catch { return false; }
}
// コードの囲みの中は命令の例なので、パスを見ない（行の数は変えない）
const unfence = (t) => t.replace(/^[ \t]*```[\s\S]*?^[ \t]*```/gm, (b) => b.replace(/[^\n]/g, ""));

const missing = [], personal = [];
for (const doc of docs) {
  const raw = fs.readFileSync(path.join(root, doc), "utf8");
  // 個人の絶対パスは、コードの囲みの中も見る（命令の例でも、ほかの環境でたどれない）
  raw.split("\n").forEach((line, i) => { if (line.includes("/Users/")) personal.push(`${doc}:${i + 1}`); });
  const text = unfence(raw);
  text.split("\n").forEach((line, i) => {
    const spans = [...line.matchAll(/`([^`\n]+)`/g)].map((m) => m[1])
      .concat([...line.matchAll(/\]\(([^)\s]+)\)/g)].map((m) => m[1]));
    for (const span of spans) {
      for (let w of span.split(/\s+/)) {
        w = w.replace(/^[("'「]+|[)"'」。、,:;]+$/g, "").replace(/#.*$/, "").replace(/:\d+(-\d+)?$/, "").replace(/^\.\//, "");
        if (!w.includes("/") || TEMPLATE.test(w) || /^(https?:|mailto:|#|~|\/|@)/.test(w) || w.includes("://")) continue;
        const fromDoc = path.normalize(path.join(path.dirname(doc), w));
        if (w.startsWith("../")) {
          if (!fromDoc.startsWith("..") && !fs.existsSync(path.join(root, fromDoc)) && !ignored(fromDoc)) missing.push(`${doc}:${i + 1} ${w}`);
          continue;
        }
        const first = w.split("/")[0];
        // リポの中のパスに見えない語（ほかのリポ・URL の一部など）は見ない
        if (!top.has(first) && !fs.existsSync(path.join(root, path.dirname(doc), first))) continue;
        if (fs.existsSync(path.join(root, w)) || fs.existsSync(path.join(root, fromDoc))) continue;
        if (ignored(w) || ignored(fromDoc)) continue;
        // 「sql/07-」のように頭だけを書いた略記は、その頭で始まる実物があれば正しい
        const d = path.join(root, path.dirname(w)), b = path.basename(w);
        if (fs.existsSync(d) && fs.statSync(d).isDirectory() && fs.readdirSync(d).some((n) => n.startsWith(b))) continue;
        missing.push(`${doc}:${i + 1} ${w}`);
      }
    }
  });
}

if (missing.length || personal.length) {
  if (missing.length) console.error(`文書が今は無い場所を指しています（${missing.length} か所）。文書の側を今ある場所に直すか、指すのをやめてください:\n  ${missing.join("\n  ")}`);
  if (personal.length) console.error(`文書に個人の絶対パス（/Users/…）があります（${personal.length} 行）。リポからの相対か、置き場の名前に直してください:\n  ${personal.join("\n  ")}`);
  process.exit(1);
}
console.log(`文書の検査: ${docs.length} 本を見て、問題なし（README.md・CLAUDE.md を含む）`);
