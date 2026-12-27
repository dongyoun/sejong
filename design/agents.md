# HyperSeven Design for AI agents

HyperSeven Design is a page layout, drawing and photo editing app for macOS and Windows, made by HyperSeven Labs. It contains a command line and an MCP server, and both also run on Linux without the app window. An agent can build a poster, a brochure or a book from a JSON list and get a print PDF, with no window, no sign-in and no API key.

## When it fits

- posters, cards, leaflets, brochures, magazines and books, exported as PDF/X-4, PDF/X-1a, PDF/A or PDF/UA
- vector drawings, charts and tables that stay editable
- photo work with layers, masks and adjustment layers
- opening IDML, AI, PSD, PDF, SVG, EPS, HWP, HWPX, DOCX or XLSX files (on macOS also HEIC and camera RAW), and exporting PDF, PSD, IDML, SVG, EPUB, PNG, JPG, TIFF or GIF

It does not make video, 3D models, generated images or PDF forms. It cannot open INDD files: ask for an IDML copy.

## 1. Install

Ask the person before you install anything. Skip this step if the app is already there.

macOS 12 or later, Apple silicon and Intel. This reads the current version, checks the SHA-256 and unpacks the app:

```bash
cd "$(mktemp -d)"
curl -fsSL https://hypersevenlabs.com/latest-design.json -o latest.json
curl -fL "$(plutil -extract mac.universal.zip.url raw latest.json)" -o design.zip
echo "$(plutil -extract mac.universal.zip.sha256 raw latest.json)  design.zip" | shasum -a 256 -c - && ditto -x -k design.zip /Applications
```

On Linux with Node.js 18 or later there is nothing to install: `npx -y hyperseven-design --version` brings the program from npm (about 30 MB), and every command below works with `npx -y hyperseven-design` in place of `"$D"`.

Linux without Node.js, x86_64 or arm64. One static program: no glibc version, fonts or graphics driver to look after. These lines use `curl`, `tar` and `python3`:

```bash
cd "$(mktemp -d)"
curl -fsSL https://hypersevenlabs.com/latest-design.json -o latest.json
A=$([ "$(uname -m)" = aarch64 ] && echo arm64 || echo x64)
get() { python3 -c 'import json,sys; print(json.load(open("latest.json"))["linux"][sys.argv[1]]["tgz"][sys.argv[2]])' "$A" "$1"; }
curl -fL "$(get url)" -o design.tar.gz
echo "$(get sha256)  design.tar.gz" | sha256sum -c - && mkdir -p "$HOME/.local/opt/hyperseven-design" &&
  tar -xzf design.tar.gz -C "$HOME/.local/opt/hyperseven-design" --strip-components 1 &&
  "$HOME/.local/opt/hyperseven-design/hyperseven-design" --version
```

Windows 10 or 11, x64, in PowerShell. It installs for the current user, without administrator rights:

```powershell
cd (New-Item -ItemType Directory (Join-Path $env:TEMP ([guid]::NewGuid())))
$v = (Invoke-RestMethod https://hypersevenlabs.com/latest-design.json).win.x64.exe
curl.exe -fL $v.url -o design-setup.exe
if ((Get-FileHash design-setup.exe).Hash -ne $v.sha256) { throw "SHA-256 does not match" }
Start-Process .\design-setup.exe /S -Wait
& "$env:LOCALAPPDATA\Programs\HyperSeven Design\hyperseven-design.exe" --version
```

The command line is then at:

- macOS: `/Applications/HyperSeven Design.app/Contents/MacOS/hyperseven-design`
- Linux: `$HOME/.local/opt/hyperseven-design/hyperseven-design`
- Windows: `%LOCALAPPDATA%\Programs\HyperSeven Design\hyperseven-design.exe`

## 2. Make a poster

`x` and `y` start at the top-left corner of the page and grow right and down. `$0` is what op number 0 made, counting from 0. Save this as `poster.json`:

```json
[
 {"op":"add_swatch","name":"Ink","color":"cmyk(90,70,20,40)"},
 {"op":"add_swatch","name":"Accent","color":"cmyk(0,85,100,20)"},
 {"op":"add_para_style","name":"Body","size":"15pt","leading":"24pt","space_after":"9pt","text_fill":"$0"},
 {"op":"add_para_style","name":"Label","size":"15pt","leading":"24pt","weight":700,"text_fill":"$1"},
 {"op":"add_rect","x":"-3mm","y":"-3mm","w":"216mm","h":"203mm","fill":"$0","stroke":"none","name":"Band"},
 {"op":"add_text","x":"20mm","y":"104mm","w":"170mm","h":"84mm","paras":["Open","library day"],"size":"88pt","leading":"94pt","weight":800,"fill":"cmyk(0,0,0,0)","name":"Title"},
 {"op":"add_text","x":"20mm","y":"216mm","w":"60mm","h":"40mm","para_style":"$3","paras":["Saturday 13 March","10:00 to 17:00"],"name":"When"},
 {"op":"add_text","x":"90mm","y":"216mm","w":"100mm","h":"60mm","para_style":"$2","paras":["Tours leave from the front desk at ten and two.","Bring a book and take another one home."],"name":"About"}
]
```

```bash
D="/Applications/HyperSeven Design.app/Contents/MacOS/hyperseven-design"
"$D" new poster.ond --board A4
"$D" apply poster.ond "$(cat poster.json)" -o look.png
"$D" preflight poster.ond
"$D" export poster.ond -o poster.pdf --standard x4
```

In PowerShell, set `$D = "$env:LOCALAPPDATA\Programs\HyperSeven Design\hyperseven-design.exe"`, start each line with `& $D`, and give op lists as a file (`& $D apply poster.ond poster.json -o look.png`): Windows PowerShell drops the quotes inside inline JSON.

Look at `look.png` before you go on. Answers are JSON. Read `warnings`: text that does not fit, missing fonts and weak contrast are told there, not as errors.

## 3. Find the op you need

```bash
"$D" ops                      # every op name, grouped by what it does
"$D" help add_text            # fields and an example
"$D" help "drop shadow"       # search by what you want to do
"$D" export --help            # options of a command
```

Do not guess field names. An error names every op that could not be read and changes nothing, so fix them all and send the list again.

## 4. Read and change an existing file

```bash
"$D" import brochure.idml -o brochure.ond
"$D" outline brochure.ond
"$D" text brochure.ond --find "2025"
"$D" preview brochure.ond '[{"op":"replace_text","find":"2025","with":"2026"}]' -o after.png
"$D" apply brochure.ond '[{"op":"replace_text","find":"2025","with":"2026"}]'
```

`preview` writes nothing to the document. `apply` changes the file, so keep a copy if the person may want the old one. A file that is open in the app is refused: ask the person to close it, or connect to the open document as below.

## 5. Connect over MCP

```bash
claude mcp add --scope user hyperseven-design "--" "/Applications/HyperSeven Design.app/Contents/MacOS/hyperseven-design" mcp
codex mcp add hyperseven-design "--" "/Applications/HyperSeven Design.app/Contents/MacOS/hyperseven-design" mcp
```

On Windows give the path of `hyperseven-design.exe` from step 1 instead. On Linux with Node.js:

```bash
claude mcp add --scope user hyperseven-design "--" npx -y hyperseven-design mcp
codex mcp add hyperseven-design "--" npx -y hyperseven-design mcp
```

For the document the person has open, end the line with `mcp --app`. The person allows the connection in the app, and each change appears as a proposal card that they accept or decline.

## 6. Before you say it is done

- Run `preflight` and settle what it finds, or tell the person why it can stay.
- Look at a render of every page.
- For a print shop export with `--standard x4`: the bleed is added for you.
- Say which fonts were replaced, if any.
