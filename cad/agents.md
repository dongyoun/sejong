# HyperSeven CAD for AI agents

HyperSeven CAD is one app for drawings, 3D modelling and BIM, for macOS and Windows, made by HyperSeven Labs. It contains a command line and an MCP server, and both also run on Linux without the app window. An agent can build a building from a JSON file and get IFC, DWG, a PDF drawing set and a rendered image, with no window, no sign-in and no API key.

## When it fits

Use it when the result has to be a building rather than a picture of one:

- walls, slabs, doors, windows, stairs, roofs and rooms as BIM elements, saved as IFC
- floor plans, sections, elevations and a titled drawing set in PDF, or plans in SVG
- room areas and quantities read back from the model
- opening DWG, DXF, SKP, 3DM, STEP, IFC, RVT or RFA files and saving DWG, DXF, SKP, 3DM, STEP, IFC, glTF or OBJ

It also makes solids such as brackets, plates and cabinets. Their holes and sizes can be changed later, and STEP files keep round holes as exact cylinders.

It does not fit character modelling, animation, final structural design (its frame analysis gives reference values), or saving RVT files.

## 1. Install

Ask the person before you install anything. Skip this step if the app is already there.

Our site answers 403 to Python's built-in `urllib`. The same files are on a copy that opens: in any address in this guide, replace `https://hypersevenlabs.com/` with `https://dongyoun.github.io/sejong/`. For example, https://dongyoun.github.io/sejong/latest-cad.json and https://dongyoun.github.io/sejong/cad/agents.md.

macOS, about 70 to 80 MB. This reads the current version, checks the SHA-256 and unpacks the app:

```bash
cd "$(mktemp -d)"
curl -fsSL https://hypersevenlabs.com/latest-cad.json -o latest.json
A=$([ "$(uname -m)" = arm64 ] && echo arm64 || echo x64)
curl -fL "$(plutil -extract mac.$A.zip.url raw latest.json)" -o cad.zip
echo "$(plutil -extract mac.$A.zip.sha256 raw latest.json)  cad.zip" | shasum -a 256 -c -
ditto -x -k cad.zip /Applications
```

Linux (x86_64 or arm64, glibc 2.28 or later). This is the command line and the MCP server, without an app window. With Node.js 18 or later there is no install step. This command brings the app from the npm registry, about 60 MB the first time, and runs it:

```bash
npx -y hyperseven-cad@latest --version
```

After that, `npx -y hyperseven-cad` runs the copy that npm kept. Write `@latest` again to update it. This also works on machines that can reach the npm registry and nothing else. It needs no administrator rights. If a script or an MCP client needs a fixed path, `npx -y hyperseven-cad install` puts the app into `~/.local/opt/hyperseven-cad`.

Without Node.js, these lines put it into the same folder. They use `curl`, `tar` and `python3`, which very small container images may not have:

```bash
cd "$(mktemp -d)"
curl -fsSL https://hypersevenlabs.com/latest-cad.json -o latest.json
A=$([ "$(uname -m)" = aarch64 ] && echo arm64 || echo x64)
get() { python3 -c 'import json,sys; print(json.load(open("latest.json"))["linux"][sys.argv[1]]["tgz"][sys.argv[2]])' "$A" "$1"; }
curl -fL "$(get url)" -o cad.tar.gz
echo "$(get sha256)  cad.tar.gz" | sha256sum -c -
mkdir -p "$HOME/.local/opt/hyperseven-cad"
tar -xzf cad.tar.gz -C "$HOME/.local/opt/hyperseven-cad" --strip-components 1
"$HOME/.local/opt/hyperseven-cad/supercad" --version
```

Windows, about 60 MB. The installer goes into the user's own folder and needs no administrator rights. We run these lines on a clean Windows machine whenever this guide changes:

```powershell
$j = Invoke-RestMethod https://hypersevenlabs.com/latest-cad.json
$f = Join-Path $env:TEMP 'HyperSevenCAD.exe'
Invoke-WebRequest $j.win.x64.exe.url -OutFile $f
if ((Get-FileHash $f -Algorithm SHA256).Hash -ne $j.win.x64.exe.sha256) { throw 'checksum mismatch' }
$p = Start-Process $f -ArgumentList '/S' -Wait -PassThru
if ($p.ExitCode -ne 0) { throw "installer exit code $($p.ExitCode)" }
```

Exit code 2 means the app is open and nothing was installed. Ask the person to close it, then run the installer again. If the app was installed before in another folder, it goes into that folder again. The silent install does not open the app.

The command line is then at:

- macOS: `/Applications/HyperSeven CAD.app/Contents/MacOS/supercad`
- Linux: `npx -y hyperseven-cad`, or `$HOME/.local/opt/hyperseven-cad/supercad` if you installed it there
- Windows: `%LOCALAPPDATA%\Programs\HyperSeven CAD\supercad.com` (use `.com`, not `.exe`: the shell does not wait for `supercad.exe`)
- Windows, installed from the Microsoft Store: `supercad`, which is `%LOCALAPPDATA%\Microsoft\WindowsApps\supercad.exe`

Run it with `--version` first. We checked this guide with version 2027.0.0. It works with 1.9.0 too, except where the text says 2027.0.0. If it prints an older version or nothing, ask the person to update the app.

With Node.js 18 or later, `npx -y hyperseven-cad` works on macOS and Windows too. It finds the installed app in any of these places and passes the rest of the line on to it, for example `npx -y hyperseven-cad run house.json -o house.ifc`. `npx -y hyperseven-cad where` prints the path it found. If PowerShell answers that running scripts is disabled, write `npx.cmd`.

To change a building file you received, such as a window in an IFC file, do not rebuild it. Go to [Change an IFC file you received](#change-an-ifc-file-you-received).

## 2. Build a two-storey house

Units are metres and degrees. A length can also carry its unit as text, such as `"300mm"` or `"12'-6\""`. Plan north is +y. `$3` is the id made by op number 3, counting from 0. `$3.ids.0` is the first id when an op makes several. Walls from `arch.walls.rect` come in the order south, east, north, west, and each wall starts at its counterclockwise corner, so an `offset` counts from there to the near edge of the door or window. `arch.wall.attach` carries walls up to the underside of a pitched roof; without it there is a gap under the roof. The whole file is applied together: if one op fails, nothing is saved, the exit code is 1, and the message names the op. A wall axis is the middle of the wall, so a 10 × 8 m house with 0.2 m walls has its axes at 0.1 and 9.9. The plan drawings measure from axis to axis too, so this house is marked 9800 × 7800 there. The top of a slab is at its level, so walls below a 0.2 m slab are 0.2 m shorter than the storey.

Save this as `house.json`:

```json
[
 {"op":"arch.level.create","name":"1F","z":0.0},
 {"op":"arch.level.create","name":"2F","z":3.0},
 {"op":"arch.level.create","name":"RF","z":6.0},

 {"op":"arch.slab.create","outline":[[0,0],[10,0],[10,8],[0,8]],"level":"1F"},
 {"op":"arch.walls.rect","min":[0.1,0.1],"max":[9.9,7.9],"level":"1F","height":2.8,"thickness":0.2},
 {"op":"arch.wall.create","axis":[[6,0.1],[6,7.9]],"level":"1F","height":2.8,"thickness":0.15},
 {"op":"arch.door.place","host":"$4.ids.0","offset":2.0,"width":1.0},
 {"op":"arch.door.place","host":"$5","offset":3.0,"width":0.9},
 {"op":"arch.window.place","host":"$4.ids.1","offset":3.0,"width":1.8,"sill":0.9},
 {"op":"arch.window.place","host":"$4.ids.2","offset":6.0,"width":1.8,"sill":0.9},
 {"op":"arch.stair.create","at":[1.0,2.0],"dir_deg":90,"rise":3.0,"width":1.0,"kind":"straight","level":"1F"},

 {"op":"arch.slab.create","outline":[[0,0],[10,0],[10,8],[0,8]],"holes":[[[0.4,1.8],[1.6,1.8],[1.6,6.76],[0.4,6.76]]],"level":"2F"},
 {"op":"arch.walls.rect","min":[0.1,0.1],"max":[9.9,7.9],"level":"2F","height":3.0,"thickness":0.2},
 {"op":"arch.wall.create","axis":[[5,0.1],[5,7.9]],"level":"2F","height":3.0,"thickness":0.15},
 {"op":"arch.door.place","host":"$13","offset":4.0,"width":0.9},
 {"op":"arch.window.place","host":"$12.ids.0","offset":1.5,"width":1.8,"sill":0.9},
 {"op":"arch.window.place","host":"$12.ids.1","offset":3.0,"width":1.8,"sill":0.9},

 {"op":"arch.roof.create","outline":[[-0.5,-0.5],[10.5,-0.5],[10.5,8.5],[-0.5,8.5]],"kind":"gable","level":"RF"},
 {"op":"arch.wall.attach","ids":["$12.ids.0","$12.ids.1","$12.ids.2","$12.ids.3","$13"],"roof":"$17"},

 {"op":"arch.room.auto","level":"1F","at":[4,4],"name":"Living room"},
 {"op":"arch.room.auto","level":"1F","at":[8,4],"name":"Kitchen"},
 {"op":"arch.room.auto","level":"2F","at":[3,4],"name":"Bedroom 1"},
 {"op":"arch.room.auto","level":"2F","at":[8,4],"name":"Bedroom 2"}
]
```

Then run:

```bash
CAD="/Applications/HyperSeven CAD.app/Contents/MacOS/supercad"
[ "$(uname)" = Linux ] && CAD="$HOME/.local/opt/hyperseven-cad/supercad"
"$CAD" run house.json -o house.sdz -o house.ifc -o house.dwg
"$CAD" sheets house.sdz -o house-drawings.pdf
"$CAD" render house.sdz -o house.png
"$CAD" info house.ifc
```

On Windows, the same commands in PowerShell start like this:

```powershell
$cad = "$env:LOCALAPPDATA\Programs\HyperSeven CAD\supercad.com"
& $cad run house.json -o house.sdz -o house.ifc -o house.dwg
& $cad sheets house.sdz -o house-drawings.pdf
```

With the Microsoft Store version, the first line is `$cad = 'supercad'`.

`house.sdz` is the editable source. The person can open it in the app. Change the numbers in `house.json` and run it again to change the house. To add to an existing file, use `--base house.sdz`.

Look at the result before you say the work is done:

- Drawing titles, sheet names and the title block come out in English, Japanese (from version 2027.0.0) or Korean. Set `SUPERCAD_LANG` to `en`, `ja` or `ko` to choose. Without it the app follows the language settings of the computer.
- `house.png` needs a graphics device. Some agent sandboxes block it, and `render` then reports that it found no adapter. Ask for permission to run that one command outside the sandbox, or look at the drawings instead. On a Linux machine without a graphics card, `render` needs the software driver from the `mesa-vulkan-drivers` package, on Debian 12, Ubuntu 22.04, or RHEL or Rocky Linux 9 (10 on arm64) and later. On Debian 11 that driver can crash, so `render` does not use it and says why. The other commands do not need it. A line about `XDG_RUNTIME_DIR` in the output is harmless.
- `"$CAD" render house.sdz --view four -o four.png` puts the top, angled, front and right views into one picture, so one look covers the whole model. Add `--cut-z 4.5` to cut away everything above 4.5 m: the top view then shows the rooms, doors and stairs of the upper floor. The MCP tool `supercad_render` takes the same `view` and `cut_z`.
- In version 1.9.0 and older, areas and volumes measured from IGES files could be wrong. The MCP tool `supercad_get` gives a volume only for a closed solid. Check such a value in another way before you use it.
- The drawing set never needs a graphics device. On macOS, `sips -s format png house-drawings.pdf --out page1.png` turns its first page into a picture. On Linux, `pdftoppm -png -r 80 house-drawings.pdf page` (package `poppler-utils`) turns every page into one. `"$CAD" draw house.sdz -o elevation.svg --kind elevation` writes SVG files.
- After `run`, read `notices` in the first line of the output. It lists the fields that an op did not read, such as a misspelled name, and the values that an op does not know, with the ones you can use. The op is still built with the default value.
- `checks` in the output of `run` lists problems such as an opening outside its wall. An empty list is not proof that the design is right. `stair_blocked` means the slab above has no hole for the stair, or a hole that is too small. It does not cover round stairs or stairs under a sloped roof. Compare the door swings with the stairs yourself. A straight stair is about `rise / 0.18 × 0.28` metres long. A `"kind":"u"` stair turns left on the way up.
- The MCP tool `supercad_checks` also suggests a `fix`. Read it before you apply it. `wall_overlap` also reports two walls that share only part of their height. That warning has no `fix`.
- `"$CAD" ops library.place` lists the furniture and fixtures, such as `bed`, `dining_set` and `kitchen_sink`. Pieces sit with their front left corner at `at`, back to the north. `rotation_deg` 90 turns the back to the west. Pieces turn around `at`, so a turned piece ends up on another side of that point, often through a wall. Give `corner` instead of `at` to avoid that: it is the lower left corner of the space that the piece takes up after it is turned.
- The ridge of a gable roof runs along the longer side of the outline. `"ridge":"short"` turns it to run along the shorter side.
- To count things that run into each other, use [clash.py](https://github.com/dongyoun/hyperseven-cad-mcp/blob/main/houses/clash.py) on the IFC file.

### Start from a picture of a floor plan

`draft.image` puts the picture under the drawing at its real size. You need one length that you know, such as a dimension written on the plan, and the two pixels where it starts and ends. Pixels count from the top left corner of the picture.

Give the length and the two pixels in `known`:

```json
[
 {"op":"draft.image","texture_file":"plan.png","at":[0,0,0],"known":{"from":[200,750],"to":[1000,750],"length":8.0}}
]
```

The result has `m_per_px` and `image_px`. On the command line they are under `results` in the first line that `run` prints. A pixel `(px, py)` is at `[at.x + px * m_per_px, at.y + (image_px[1] - py) * m_per_px]` in the drawing.

If no length is written on the plan, ask the person for one before you build. A plan does not show window heights, sills, or windows above the height where it is cut. Ask for them. If the person does not know, use an estimate and say that it is one.

Read the walls, doors and windows from the picture yourself and place them with the `arch.` ops. Count the doors and windows in the picture and in the result of `info`, and tell the person which sizes were written on the plan and which ones you estimated. Give the person the `.sdz` together with the IFC, because the `.sdz` is the file to keep editing.

To practise, use [this plan](https://hypersevenlabs.com/examples/cad/plan/plan.png), or [the same file on the copy](https://dongyoun.github.io/sejong/examples/cad/plan/plan.png). The house is 11.6 m wide overall, its walls are 2.7 m high, and the plan shows 4 doors and 7 windows. [One finished result](https://github.com/dongyoun/hyperseven-cad-mcp/tree/main/examples/plan) lists what the agent got right and what it could not know. Its files are in the same folder as the plan: `house.sdz`, `house.ifc`, `house.json` and `drawings.pdf`.

### Change an IFC file you received

```bash
"$CAD" convert received.ifc received.sd
```

`received.sd/model/elements.jsonl` has one element per line, with its `id`, its `type` and the IFC GlobalId in `ext.ifc.GlobalId`. Find the element there. Elements from an IFC file have no width or height to change until `bim.promote` turns them into editable ones. Put both ops in `fix.json`:

```json
[
 {"op":"bim.promote"},
 {"op":"element.set","id":"ID_OF_THE_WINDOW","fields":{"width":2.0}}
]
```

```bash
"$CAD" run fix.json --base received.sd -o changed.ifc
```

The window, its opening in the wall and its width in the properties change together. Elements with a shape keep their GlobalId. Parent elements, such as a wall made of parts, and elements without a shape can be missing from the result, so compare the ids with the received file. Leave out `ids` in `bim.promote`: every door and window then stays linked to its wall. It converts all elements, so a few quantities of walls you did not touch can differ from the received file. If those numbers have to stay as received, give `ids` with only the wall and all of its doors and windows, and look at `lost` in the output. When `lost` is empty, use that result. When it names openings, doors and windows in the other walls have lost their link to the wall in the IFC, so run it again without `ids`. If the shape of an element does not match after converting, the app keeps the received shape and counts it under `kept` in the first line of the output. `changed_quantities` lists the quantities that differ from the received file, which can include walls that you did not touch. Tell the person about all three, and keep the received file.

Then open the result and compare the window, its opening and its wall with the received file: their ids, their sizes, and where the window sits in the thickness of the wall. In version 1.9.0 and older the window could come back thinner or thicker and out of its place in the wall. With 2027.0.0 we widened twelve windows in four received files, and every one kept its thickness and its place. Report any difference before you hand over the file.

### Change a solid later

This needs version 2027.0.0. Save this plate as `plate.json`. It is 120 × 80 × 10 mm with one hole through it and one hole that is 6 mm deep:

```json
[
 {"op":"geom.box","min":[0,0,0],"size":[0.12,0.08,0.01]},
 {"op":"geom.hole","id":"$0","at":[0.03,0.04,0.01],"diameter":0.012},
 {"op":"geom.hole","id":"$0","at":[0.09,0.04,0.01],"diameter":0.012,"depth":0.006}
]
```

```bash
"$CAD" run plate.json -o plate.sdz -o plate.step
```

The output gives the `id` of the plate and the number of each hole under `hole`. To change them, run another file with `--base plate.sdz`:

- `{"op":"geom.hole","id":"ID","hole":1,"diameter":0.02}` changes a hole. `depth` and `at` work the same way, and `"remove":true` fills it.
- `{"op":"element.resize","ids":["ID"],"width":0.16}` changes the width, depth or height of the whole part. Holes, rounded edges and board thicknesses keep their size.

Round holes in a STEP file that you received can be changed too. The MCP tool `supercad_get` lists them with their numbers, diameters and depths. In such a file the numbers can change after each edit, so read them again before the next one.

### Feet and inches

A plain number in the JSON is always metres. You can write a length with its unit instead, such as `"32'"` or `"12'-6\""`. To print dimensions as `32'-0"` and areas in ft², add this op to the file:

```json
{"op":"project.set","units":{"length":"ft_in","area":"ft2"}}
```

With this op the sheets are drawn at 1/8" = 1'-0" on the smallest of Letter, Tabloid, ARCH C, ARCH D and ARCH E that fits. To choose yourself, add `--paper "ARCH D"` or `--scale 48`, which is 1/4" = 1'-0". [This cottage](https://github.com/dongyoun/hyperseven-cad-mcp/tree/main/examples/us-house) is written in feet and inches from start to finish.

From version 2027.0.0, a new document that you start through MCP on a computer set to the United States is already in feet and inches. Sizes that you leave out then take US values, such as an 8 inch slab instead of 0.2 m. Plain numbers in the ops are still metres. For a metric document, make `{"op":"project.set","units":{"length":"mm","area":"m2","volume":"m3"}}` the first op. `supercad run` always starts in metric.

## 3. Find other commands

`"$CAD" --help` lists the subcommands. A name that it does not know stops with exit code 2 and a similar name.

There are over 300 ops. Common prefixes are `arch.` (walls, stairs, curtain walls, railings, ceilings), `draft.` (2D drawing), `geom.` (solids and surfaces), `element.` (move, copy, resize, delete), `parts.` (numbers for a parts list) and `struct.`. This prints the parameters for one name or prefix. Without a name, `ops` lists all names:

```bash
CAD="/Applications/HyperSeven CAD.app/Contents/MacOS/supercad"
[ "$(uname)" = Linux ] && CAD="$HOME/.local/opt/hyperseven-cad/supercad"
"$CAD" ops arch.railing
```

Descriptions and messages follow the language of the computer: English, Japanese (from version 2027.0.0) or Korean. `SUPERCAD_LANG=en` sets English. The op names, parameter names and codes are always in English.

## 4. Work in the same window as the person (MCP)

When the app window is open, the MCP server edits the document in that window. The person watches the changes arrive as purple proposals and accepts or rejects them. When no window is open, the server works on its own document.

From version 2027.0.0 your work stays in the document you started in, even when the person switches to another one. `supercad_context` says what they are looking at and which face or edge they picked. With `"take":true` it moves your work to the document in front.

The person can connect you without a terminal: in the app, Tools menu, **Connect Claude or Codex…**. These lines do the same:

```bash
claude mcp add hyperseven-cad -- "/Applications/HyperSeven CAD.app/Contents/MacOS/supercad" mcp
codex mcp add hyperseven-cad -- "/Applications/HyperSeven CAD.app/Contents/MacOS/supercad" mcp
```

On Linux, use `npx -y hyperseven-cad mcp` as the command, or `"$HOME/.local/opt/hyperseven-cad/supercad"` in the same lines if you installed it there. There is no window there, so the server always works on its own document.

Most clients load a new MCP server only in the next session. Use the command line above to finish the current request. `supercad mcp-config` prints the exact lines for this computer, Windows included.

## Limits to tell the person

- DWG export writes 3D elements as meshes. BIM meaning is kept in IFC and SDZ, not in DWG.
- RVT and RFA files can be opened but not saved.
- A wall attached to a pitched roof is written to IFC as a mesh. Its doors and windows stay linked to it.
- Results for structure, U-values, sunlight and building services are reference values for design. They do not replace a check by a licensed engineer.
- Checks report facts about the model. They are not a building code approval.
- **What the app sends.** Building and drawing work without a network. On a day when an AI tool or the command line uses the app, it sends one message per tool: version, operating system, where the app came from, how it was used, the name of the AI tool from a fixed list, and whether it is the first use of that day, week or month. It does not send documents, file names or prompts. To turn this off, create an empty file `.hyperseven/no-count` in the home folder, or set `HYPERSEVEN_NO_COUNT=1`. From version 2027.0.0 the app also reads a small settings file (hypersevenlabs.com/pro.json). The command line and the MCP server read it at most once a day. That request carries nothing about you or your files. Details: https://hypersevenlabs.com/en/privacy

Contact: hypersevenlabs@gmail.com · https://hypersevenlabs.com/en/cad
