# HyperSeven Office for AI agents

HyperSeven Office is an office app for macOS and Windows, made by HyperSeven Labs. It opens, edits and saves Word, Excel, PowerPoint and PDF files, and Korean Hangul files (HWP and HWPX). The app contains a command line and an MCP server, so an agent can change part of a file and leave the rest as it was. It needs no Hancom Office or Microsoft Office, no sign-in and no API key.

## When it fits

- fill in a form in Word (`.docx`) or Korean Hangul (`.hwp`, `.hwpx`) and save it in the same format
- change a few paragraphs, table cells or fields without rebuilding the document
- handle HWP, HWPX, DOCX, XLSX, PPTX and PDF with one set of commands
- convert HWP to HWPX, DOCX, PDF, text or Markdown, and PDF to an editable file
- check an edited form against the original (`office_diff` in the MCP server)

It does not fit macros, documents locked for distribution (배포용 문서, which the command line and the MCP server do not open), saving old `.doc`, `.xls` or `.ppt` files in their old format, or Linux (there is no Linux build).

## 1. Install

Ask the person before you install anything. Skip this step if the app is already there.

Our site answers 403 to Python's built-in `urllib`. The version file is also at https://dongyoun.github.io/sejong/latest.json.

macOS. This reads the current version, checks the SHA-256 and unpacks the app:

```bash
cd "$(mktemp -d)"
curl -fsSL https://hypersevenlabs.com/latest.json -o latest.json
A=$([ "$(uname -m)" = arm64 ] && echo arm64 || echo x64)
curl -fL "$(plutil -extract mac.$A.zip.url raw latest.json)" -o office.zip
echo "$(plutil -extract mac.$A.zip.sha256 raw latest.json)  office.zip" | shasum -a 256 -c -
ditto -x -k office.zip /Applications
```

Windows: get the installer from https://hypersevenlabs.com/en/office. It goes into the user's own folder.

The command line is then at:

- macOS: `/Applications/HyperSeven Office.app/Contents/Resources/cli/hyperseven`
- Windows: `%LOCALAPPDATA%\Programs\hyperseven-office\resources\cli\hyperseven.cmd`
- Windows, installed from the Microsoft Store: `%USERPROFILE%\.hyperseven\hyperseven.cmd`. The app writes this file the first time it is opened.

This guide was tested with version 3.5.21 on macOS. Older versions have fewer commands. The output is in Korean when `LANG` is Korean and in English otherwise. Up to version 3.5.20 some labels, such as `문단` (paragraphs) and `표` (tables), stay in Korean. Commands and addresses are the same in every language.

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
OFFICE="/Applications/HyperSeven Office.app/Contents/Resources/cli/hyperseven"
"$OFFICE" new blank.hwpx
"$OFFICE" apply blank.hwpx content.json -o form.hwp
"$OFFICE" outline form.hwp
"$OFFICE" read form.hwp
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
OFFICE="/Applications/HyperSeven Office.app/Contents/Resources/cli/hyperseven"
"$OFFICE" apply form.hwp edits.json -o filled.hwp --dry
"$OFFICE" apply form.hwp edits.json -o filled.hwp
"$OFFICE" convert filled.hwp filled.docx
"$OFFICE" convert filled.hwp filled.pdf
"$OFFICE" image filled.hwp -o pages
```

Do not send formatting. New text takes the look that is already in that spot. If the person's file has a field (누름틀), use `{"op":"fill_field","field":"성명","text":"홍길동"}`.

Look at the page pictures before you say the work is done. Text that is too long for its cell pushes the table down and can add a page. From version 3.5.21, `apply` also prints the page count, for example `Pages: 1 → 3`. If it grew and the person did not ask for that, look at the pages and tell the person. Up to version 3.5.20, a table made with `insert_table` whose rows wrap to several lines can run off the bottom of the page in HWP and HWPX files. The text stays in the file but the last rows are not drawn. If a page picture shows this, make two shorter tables instead of one.

`convert` to PDF, `image` and reading a PDF start the installed app for a moment without a window. A sandbox that blocks apps stops them with `The app cannot start inside a sandbox` or, in version 3.5.20 and on Windows, `The app ended without an answer`. Ask for permission to run that one command outside the sandbox, or check the result with `read` and `outline` instead. If you could not make the page pictures, tell the person that the page layout was not checked. In version 3.5.20 the page count that the MCP tools print can differ from the real one, so do not rely on it.

## 3. Excel, PowerPoint and PDF

```bash
OFFICE="/Applications/HyperSeven Office.app/Contents/Resources/cli/hyperseven"
"$OFFICE" new book.xlsx
echo '[{"op":"set_cells","sheet":"Sheet1","cells":{"A1":"Rent","B1":1200,"A2":"Power","B2":90,"A3":"Total","B3":"=SUM(B1:B2)"}}]' > cells.json
"$OFFICE" apply book.xlsx cells.json -o budget.xlsx
"$OFFICE" read budget.xlsx --sheet Sheet1 --range A1:B3
"$OFFICE" new deck.pptx --title "Weekly report"
"$OFFICE" outline deck.pptx
"$OFFICE" read filled.pdf
"$OFFICE" pdf filled.pdf:1 filled.pdf:1 -o joined.pdf
```

`"$OFFICE" guide doc`, `guide sheet` and `guide slides` print every edit command with its fields. Read the one you need before a larger job.

## 4. Connect it as a tool (MCP)

From version 3.5.21 the person can do this in the app: Tools › Connect AI…, then Connect. It finds Claude Code, Claude Desktop and Codex on this computer, adds the MCP server, and gives Claude Code and Codex a short skill. Disconnect removes both. If the app came from the Microsoft Store, Claude Desktop is the exception: copy the settings shown in that window instead.

Or from the command line on macOS:

```bash
claude mcp add --scope user hyperseven -- "/Applications/HyperSeven Office.app/Contents/Resources/cli/hyperseven" mcp
codex mcp add hyperseven -- "/Applications/HyperSeven Office.app/Contents/Resources/cli/hyperseven" mcp
```

On Windows, copy the line under "Connect it yourself" in the same window. Most clients load a new MCP server only in the next session, so use the command line to finish the current request. When you have the `office_*` tools, prefer them: they run outside your command sandbox, so page pictures and PDF work even where the command line cannot start the app.

## Limits to tell the person

- `apply` writes to the file you name with `-o`. Keep the original.
- Page breaks can differ from Hancom Office or Microsoft Office when a font is missing on this computer.
- Documents may hold personal data. The command line works on this computer, but what `read` prints goes to the AI service you run on.

Contact: hypersevenlabs@gmail.com · https://hypersevenlabs.com/en/office
