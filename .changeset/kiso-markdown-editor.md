---
"@momoi-labs/kiso": minor
"@momoi-labs/kiso-react": minor
---

Add MarkdownEditor: a FormField control for short Markdown with a format toolbar, `{` variable completion, a Variable menu, a line counter and a live preview that the product renders. Kiso ships no Markdown parser.

The toolbar has seven features by default: bold, italic, code, code block (`Ctrl/Cmd+Shift+E`), bullet list (`Ctrl/Cmd+Shift+8`), numbered list (`Ctrl/Cmd+Shift+7`) and link. The new `codeBlock`, `bulletList` and `orderedList` labels default to "Code block", "Bullet list" and "Numbered list". Pass `features={["bold", "italic", "code", "link"]}` for inline-only text.
