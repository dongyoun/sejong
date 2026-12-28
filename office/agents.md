# HyperSeven Office for AI agents

HyperSeven Office opens, edits and saves Word, Excel, PowerPoint and PDF files, and Korean Hangul files (HWP and HWPX). It is made by HyperSeven Labs. An agent can use it through a command line or an MCP server to change the paragraphs and cells you name without rebuilding the file. It needs no Hancom Office or Microsoft Office, no sign-in and no API key.

There are two ways to get it:

- **npm package `hyperseven-office`**: the command line and the MCP server, on macOS, Windows and Linux. It needs Node.js 20 or later and nothing else.
- **the app**, on macOS and Windows: the same command line, and the parts that draw pages: saving as PDF, reading a PDF and page pictures.

## When it fits

- fill in a form in Word (`.docx`) or Korean Hangul (`.hwp`, `.hwpx`) and save it in the same format
- change a few paragraphs, table cells or fields without rebuilding the document
- handle HWP, HWPX, DOCX, XLSX and PPTX with one set of commands
- convert HWP to HWPX, DOCX, text or Markdown, and with the app to PDF
- check an edited form against the original (`office_diff` in the MCP server, or `diff` on the command line from version 3.5.23)

It does not fit macros, documents locked for distribution (배포용 문서, which the command line and the MCP server do not open), or saving old `.doc`, `.xls` or `.ppt` files in their old format.

## 1. Get it

Check for Node.js with `node --version`. With version 20 or later there is nothing to install. `npx` downloads the package from npm (1.2 MB) the first time and keeps it in its cache, so ask the person first:

```bash
npx -y hyperseven-office help
```

Every command below starts with `npx -y hyperseven-office`. The lines are the same in bash, zsh, PowerShell and the Windows command prompt. If PowerShell answers `running scripts is disabled on this system`, write `npx.cmd` in place of `npx`.

Without Node.js, or when the person needs a PDF or page pictures, use the app. Ask before you install it, and skip this if it is already there. Windows: get the installer from https://hypersevenlabs.com/en/office. macOS: this reads the current version, checks the SHA-256 and unpacks the app.

```bash
cd "$(mktemp -d)"
curl -fsSL https://hypersevenlabs.com/latest.json -o latest.json
A=$([ "$(uname -m)" = arm64 ] && echo arm64 || echo x64)
curl -fL "$(plutil -extract mac.$A.zip.url raw latest.json)" -o office.zip
echo "$(plutil -extract mac.$A.zip.sha256 raw latest.json)  office.zip" | shasum -a 256 -c -
ditto -x -k office.zip /Applications
```

Our site answers 403 to Python's built-in `urllib`. The same files are on a copy that opens: in any address in this guide, replace `https://hypersevenlabs.com/` with `https://dongyoun.github.io/sejong/`. For example, https://dongyoun.github.io/sejong/latest.json and https://dongyoun.github.io/sejong/office/agents.md.

The npm command finds the app by itself, except when it came from the Microsoft Store. The app also has the command line inside. Without Node.js, use this path in place of `npx -y hyperseven-office`:

- macOS: `"/Applications/HyperSeven Office.app/Contents/Resources/cli/hyperseven"`
- Windows: `"%LOCALAPPDATA%\Programs\hyperseven-office\resources\cli\hyperseven.cmd"`
- Windows, installed from the Microsoft Store: `"%USERPROFILE%\.hyperseven\hyperseven.cmd"`. The app writes this file the first time it is opened.

Versions: PDF and page pictures need the app in version 3.5.20 or later, and Connect AI needs 3.5.21 or later. If the person has an app older than 3.5.21, use the npm command or ask them to update. With the older command line, page counts can be wrong, and a long table made with `insert_table` can run off the bottom of the page in HWP and HWPX files. From version 3.5.23 there is also a `diff` command, `apply` prints how much an edited table grew, and a Word table keeps its style. The npm package and the app can be at different versions, so check with `npx -y hyperseven-office --version` or the same option of the app's command line.

We ran the commands in sections 2 and 3 on macOS with the app (3.5.23), and as written on Windows (PowerShell) and Linux (Ubuntu) with the npm package (3.5.22). The output is in Korean when `LANG` is Korean and in English otherwise. Commands and addresses are the same in every language.

## 2. Edit part of a document

The order is always the same: look at the structure, read only what you need, try the change, save a copy, compare.

To try it without a file of your own, save this as `content.json`:

```json
[
 {"op":"insert_markdown","markdown":"# Request form\n\n| Item | Entry |\n|---|---|\n| Name |  |\n| Department |  |\n| Date |  |\n\nPlease submit this form by Friday."}
]
```

and make a form out of it:

```bash
npx -y hyperseven-office new blank.hwpx
npx -y hyperseven-office apply blank.hwpx content.json -o form.hwp
npx -y hyperseven-office outline form.hwp
npx -y hyperseven-office read form.hwp
```

`outline` prints the address of every table and field. `read` prints paragraphs with theirs. A paragraph is `p<section>.<number>`, a table is `t<section>.<paragraph>.<number>`, and a field is `f<number>` or its name. Table rows and columns count from 0.

Save the edits as `edits.json`. Use the table address that `outline` printed:

```json
[
 {"op":"set_cell","table":"TABLE","row":1,"col":1,"text":"Jane Doe"},
 {"op":"set_cell","table":"TABLE","row":2,"col":1,"text":"Planning"},
 {"op":"replace_text","find":"Friday","replace":"Monday"}
]
```

```bash
npx -y hyperseven-office apply form.hwp edits.json -o filled.hwp --dry
npx -y hyperseven-office apply form.hwp edits.json -o filled.hwp
npx -y hyperseven-office read filled.hwp
npx -y hyperseven-office convert filled.hwp filled.docx
```

Do not send formatting. New text takes the look that is already in that spot. If the person's file has a field (누름틀), use `{"op":"fill_field","field":"성명","text":"홍길동"}`.

`apply` prints the page count, for example `Pages: 1 → 3`. Text that is too long for its cell pushes the table down and can add a page. The count also works without the app. If it grew and the person did not ask for that, tell the person.

If `apply` ends with exit code 1, at least one edit failed and the result is incomplete. Correct the edit that it names and run `apply` on the original again.

From version 3.5.23, `diff form.hwp filled.hwp` lists what changed between two Hangul or Word files: text, table structure and styles.

### See the page (needs the app)

With the app on this computer, save a PDF and look at the page pictures before you say the work is done:

```bash
npx -y hyperseven-office convert filled.hwp filled.pdf
npx -y hyperseven-office image filled.hwp -o pages
npx -y hyperseven-office read filled.pdf
```

These three start the app for a moment without a window. A sandbox that blocks apps stops them with `The app cannot start inside a sandbox` or `The app ended without an answer`. Ask for permission to run that one command outside the sandbox. If you could not make the page pictures, tell the person that the page layout was not checked.

## 3. Excel and PowerPoint

Save this as `cells.json`:

```json
[
 {"op":"set_cells","sheet":"Sheet1","cells":{"A1":"Rent","B1":1200,"A2":"Power","B2":90,"A3":"Total","B3":"=SUM(B1:B2)"}}
]
```

```bash
npx -y hyperseven-office new book.xlsx
npx -y hyperseven-office apply book.xlsx cells.json -o budget.xlsx
npx -y hyperseven-office read budget.xlsx --sheet Sheet1 --range A1:B3
npx -y hyperseven-office new deck.pptx --title "Weekly report"
npx -y hyperseven-office outline deck.pptx
```

`guide doc`, `guide sheet` and `guide slides` print every edit command with its fields. Read the one you need before a larger job. `pdf a.pdf b.pdf:1-3 -o joined.pdf` joins PDF files or takes pages out of them, and works without the app.

A finished example: the 59.84 m² floor area of [studio.ifc](https://hypersevenlabs.com/examples/office/studio/studio.ifc) times a sample rate of KRW 85,000, as an [Excel sheet](https://hypersevenlabs.com/examples/office/studio/finish-85000.xlsx) and a [Hangul memo](https://hypersevenlabs.com/examples/office/studio/memo-85000.hwpx) with the same total. The rate is a sample, not a quote. If those do not open, the same files are at https://dongyoun.github.io/sejong/examples/office/studio/studio.ifc, https://dongyoun.github.io/sejong/examples/office/studio/finish-85000.xlsx and https://dongyoun.github.io/sejong/examples/office/studio/memo-85000.hwpx.

## 4. Connect it as a tool (MCP)

On macOS, Windows or Linux with Node.js 20 or later:

```bash
claude mcp add --scope user hyperseven "--" npx -y hyperseven-office mcp
codex mcp add hyperseven "--" npx -y hyperseven-office mcp
```

Keep the quotes around `--`. PowerShell can drop it otherwise. For other clients:

```json
{ "mcpServers": { "hyperseven": { "command": "npx", "args": ["-y", "hyperseven-office", "mcp"] } } }
```

A person who has the app (3.5.21 or later) can use Tools › Connect AI… in the app instead. It finds Claude Code, Claude Desktop and Codex on this computer, adds the MCP server, and gives Claude Code and Codex a short skill. Disconnect removes both. If the app came from the Microsoft Store, Claude Desktop is the exception: copy the settings shown in that window.

Most clients load a new MCP server only in the next session, so use the command line to finish the current request. When you have the `office_*` tools, prefer them: they run outside your command sandbox, so page pictures and PDF work even where the command line cannot start the app. Without the app the page picture tool is not in the list.

## Limits to tell the person

- `apply` writes to the file you name with `-o`. Keep the original.
- In version 3.5.22 and earlier, editing one cell of a Word (`.docx`) table can drop the link between the table and its style and change automatic column widths to fixed ones. The borders are kept on each cell, and `office_diff` still answers `Table structure: same`. Compare how the table looks with the original, and tell the person about the change. Version 3.5.23 keeps the style and the widths.
- In version 3.5.22 and earlier, saving a Hangul file as HWPX, DOCX or PDF can turn on a strikethrough that the original does not have. Of 347 public Korean forms that we converted to HWPX, 16 were affected, among them the business registration form. Saving as `.hwp` is safe. Version 3.5.23 fixes it. With an earlier version, keep the file in `.hwp`, or look for struck-through text in the result.
- Page breaks can differ from Hancom Office or Microsoft Office when a font is missing on this computer.
- Documents may hold personal data. The command line works on this computer, but what `read` prints goes to the AI service you run on.
- **What HyperSeven Office sends.** From version 3.5.23, on a day when an AI tool or the command line uses it, it sends one message per tool: version, operating system, where it came from, how it was used, the name of the AI tool from a fixed list, and whether it is the first use of that day, week or month. It does not send documents, file names or prompts. To turn this off, create an empty file `.hyperseven/no-count` in the home folder, or set `HYPERSEVEN_NO_COUNT=1`. Details: https://hypersevenlabs.com/en/privacy

Contact: hypersevenlabs@gmail.com · https://hypersevenlabs.com/en/office
