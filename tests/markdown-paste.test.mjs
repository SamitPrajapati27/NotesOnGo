import test from "node:test";
import assert from "node:assert/strict";
import { createEditor, Editor, Node, Transforms } from "slate";
import { withHistory } from "slate-history";
import { withLinks } from "../src/scripts/links.ts";
import { withTables } from "../src/scripts/tables.ts";
import { pasteMarkdown } from "../src/scripts/markdownPaste.ts";
import { parseMarkdown } from "../src/scripts/importing.ts";
import { serializeNote } from "../src/scripts/exporting.ts";
import { isDocument } from "../src/scripts/dataBase.ts";

function setup(source = "", start = 0, end = start) {
  const editor = withTables(withLinks(withHistory(createEditor())));
  editor.children = parseMarkdown(source);
  const point = Editor.start(editor, []);
  Transforms.select(editor, {
    anchor: { ...point, offset: start },
    focus: { ...point, offset: end },
  });
  return editor;
}

const clipboard = (text, type = "text/plain") => ({getData: key => key === type ? text : ""});

test("inline paste at the caret preserves surrounding text and undoes in one step", () => {
  const editor = setup("Before after", 7);
  assert.ok(pasteMarkdown(editor, clipboard("**middle**")));
  assert.equal(Node.string(editor), "Before middleafter");
  assert.equal(editor.children[0].children[1].bold, true);
  editor.undo();
  assert.equal(Node.string(editor), "Before after");
});

test("block paste replaces only the selection and exports editable Markdown", () => {
  const editor = setup("left old right", 5, 8);
  const text = "#### Title\n\n> ~~gone~~ ==key== `value`\n\n```ts\nconst x = 1;\n```\n\n- [x] done";
  assert.ok(pasteMarkdown(editor, clipboard(text, "text/markdown")));
  assert.ok(isDocument(editor.children));
  assert.deepEqual(editor.children.map(n => n.type),
    ["paragraph", "heading-four", "quote", "code-block", "task-list", "paragraph"]);
  assert.equal(Node.string(editor.children[0]), "left ");
  assert.equal(Node.string(editor.children.at(-1)), " right");
  const md = serializeNote({ data: editor.children }, "md");
  assert.match(md, /> ~~gone~~ <mark>key<\/mark> `value`/);
  assert.match(md, /```ts\nconst x = 1;/);
  editor.undo();
  assert.equal(Node.string(editor), "left old right");
});

test("plain text and internal Slate fragments stay on the default paste path", () => {
  const editor = setup();
  assert.equal(pasteMarkdown(editor, clipboard("some_word_here")), false);
  assert.equal(pasteMarkdown(editor, clipboard("a == b == c")), false);
  assert.equal(pasteMarkdown(editor, { getData: () => "**internal**" }), false);
  assert.equal(Node.string(editor), "");
});

test("nested list content and tables survive normalization, cell paste keeps the grid intact", () => {
  const editor = setup();
  assert.ok(pasteMarkdown(editor, clipboard("- parent\n  - child\n\n| A | B |\n|---|---|\n| 1 | 2 |")));
  assert.match(Node.string(editor), /parentchild/);
  assert.ok(pasteMarkdown(editor, clipboard("one\ntwo")));
  assert.ok(isDocument(editor.children));
  assert.equal(editor.children.at(-1).children[1].children.length, 2);
});

test("code stays literal and pasted links do not absorb the next word", () => {
  const code = setup("```js\nx\n```");
  pasteMarkdown(code, clipboard("**literal**\n"));
  assert.equal(Node.string(code), "**literal**\nx");
  const editor = setup();
  pasteMarkdown(editor, clipboard("[site](https://example.com)"));
  editor.insertText(" next");
  assert.equal(Node.string(editor.children[0].children.find(n => n.type === "link")), "site");
  assert.equal(Node.string(editor), "site next");
});
