# HyperSeven Studio for AI agents

HyperSeven Studio is a music production app for macOS, made by HyperSeven Labs. It contains a command line, `hsstudio`, and an MCP server. Both also run on Linux without the app window. An agent writes a song as notes on instruments, measures it, and renders it to audio. The person opens the same song in the app and changes any note, sound or level.

## When it fits

Use it when the music should stay editable after you hand it over:

- songs, beats, loops, jingles, chord progressions, bass lines and drum patterns
- an arrangement with an intro, verse, hook and ending, written section by section
- changes to a part of a song: a new bass line, another key, a slower ending, drums that lean back
- MIDI in and out, a finished WAV, or one WAV for every track

It writes notes, not a waveform. If the request is for a finished recording with a singer from one sentence, this tool does not do that. It does not open project files of other music programs.

What is inside: 98 instruments, 27 of them recorded from real ones (pianos, a 1977 electric piano, a pipe organ, basses, a double bass, guitars, strings, a cello, horns, a muted trumpet, a tenor saxophone, a flute, a low voice on "ah", vibraphone, thumb piano, drum kits and hand percussion), a sustain pedal, pitch bend, controls that move over time, a six-band EQ, group effects, tape and a guitar amplifier on every track, tempo changes, and meters such as 3/4, 6/8 and 7/8. New instruments and effects are added in updates.

## 1. Install

Ask the person before you install anything. Skip this step if the app is already there.

If our site answers 403 to your HTTP library, use `curl`, or replace `https://hypersevenlabs.com/` with `https://dongyoun.github.io/sejong/` in any address in this guide.

macOS 15 or later, Apple silicon or Intel. The instruments are inside the app, so the download is large: check `size` in the file below, and allow about 4 GB of free space for the download and the app. This reads the current version, checks the SHA-256 and copies the app:

```bash
cd "$(mktemp -d)"
curl -fsSL https://hypersevenlabs.com/latest-studio.json -o latest.json
curl -fL "$(plutil -extract full.url raw latest.json)" -o studio.dmg
echo "$(plutil -extract full.sha256 raw latest.json)  studio.dmg" | shasum -a 256 -c - &&
hdiutil attach -nobrowse -readonly -mountpoint "$PWD/disk" studio.dmg &&
ditto "disk/HyperSeven Studio.app" "/Applications/HyperSeven Studio.app"
hdiutil detach disk
```

Linux, arm64 or x86-64. This is the command line and the MCP server with the same instruments, without an app window:

```bash
cd "$(mktemp -d)"
curl -fsSL https://hypersevenlabs.com/latest-studio.json -o latest.json
get() { python3 -c 'import json,sys; print(json.load(open("latest.json"))["linux"][sys.argv[1]])' "$1"; }
curl -fL "$(get url)" -o studio.tar.xz
echo "$(get sha256)  studio.tar.xz" | sha256sum -c - &&
mkdir -p "$HOME/.local/opt" && tar -xJf studio.tar.xz -C "$HOME/.local/opt"
"$HOME/.local/opt/hyperseven-studio-tool/hsstudio" --version
```

The command line is then at:

- macOS: `/Applications/HyperSeven Studio.app/Contents/Helpers/hsstudio`
- Linux: `$HOME/.local/opt/hyperseven-studio-tool/hsstudio`

## 2. Write a song

Read the notation once. It is one page:

```bash
HS="/Applications/HyperSeven Studio.app/Contents/Helpers/hsstudio"
[ "$(uname)" = Linux ] && HS="$HOME/.local/opt/hyperseven-studio-tool/hsstudio"
"$HS" guide
"$HS" sounds piano
```

Save this as `ops.json`. It makes eight bars of piano, bass and drums:

```json
[
 {"op":"song","name":"First light","bpm":84,"key":"F minor","finish":{"tape":20,"glue":35,"loud":45}},
 {"op":"track","name":"Keys","sound":"Attic Upright","role":"keys","mix":{"tape":35,"room":12}},
 {"op":"track","name":"Drums","sound":"Swirl Twelve","role":"drums"},
 {"op":"track","name":"Bass","sound":"Darkblack Bass","role":"bass","mix":{"duck":"Drums"}},
 {"op":"chords","track":"Keys","bar":1,"text":"Dbmaj9:4 | C7#9:4 | Fm9:4 | Ebm9:2 Ab13:2","voicing":"rootless"},
 {"op":"pedal","track":"Keys","bars":"1-4"},
 {"op":"notes","track":"Bass","bar":1,"text":"Db2:1.5 r:.5 Db2:.5@70 Ab1:1.5 | C2:2 r:1 G1:1 | F1:1.5 r:.5 F1:.5@70 C2:1.5 | Eb2:2 Ab1:2"},
 {"op":"bend","track":"Bass","bars":"1-4","scoop":60},
 {"op":"drums","track":"Drums","bar":1,"repeat":4,"swing":57,"loose":18,"grid":{"kick":"X.....x...x.....","snare":"....X..g....X...","hat":"x.o.x.o.x.o.x.or"}},
 {"op":"copy","track":"*","bars":"1-4","to":[5]},
 {"op":"curve","track":"Keys","control":"tone","bars":"1-4","from":-60,"to":0}
]
```

Then run:

```bash
"$HS" write first.madi ops.json
"$HS" listen first.madi
"$HS" render first.madi first.wav
"$HS" open first.madi        # shows it in the app, on a Mac
```

A song is a folder ending in `.madi`. Operations are applied all or nothing: if one is wrong, nothing changes and the message says which one. A track must exist before another one refers to it, so `Drums` comes before the bass that ducks under it. `undo` steps back.

## 3. Make it sound played

- Build one section of 4 or 8 bars that already feels good. Then copy and vary it into a form.
- `listen` measures loudness, balance and the level of every track, and names what stands out. You cannot hear the song, so trust the numbers and fix what it names.
- `amp` in a track's `mix` is a guitar amplifier with its speaker: 20 breaks up, 50 crunches, 80 and more is a wall of distortion.
- The app can also hold Audio Unit and VST3 plug-ins on a track. This tool renders and measures without them, so when the person uses plug-ins, let them export from the app.
- Let velocities differ. Use `loose` 10 to 25, and swing 54 to 60 for soul and hip-hop.
- Hold the `pedal` under pianos. Let a bass or a cello slide into a few notes with `bend`. Open a filter slowly over a section with `curve`.
- Fewer parts are better than more. Bring one element in or out every four or eight bars.
- Do not copy a living artist's melody or lyrics. Describe the feeling and write your own.

`hsstudio read song.madi` prints the arrangement, and `hsstudio read song.madi Keys 5-8` prints the notes of one track in the form that `write` takes. When the person has edited the song in the app, ask them to export the project folder and go on from that folder.

## 4. Connect with MCP

`hsstudio mcp` serves the same functions over standard input and output.

```bash
claude mcp add hyperseven-studio -- "/Applications/HyperSeven Studio.app/Contents/Helpers/hsstudio" mcp
codex mcp add hyperseven-studio -- "/Applications/HyperSeven Studio.app/Contents/Helpers/hsstudio" mcp
```

```json
{ "mcpServers": { "hyperseven-studio": {
  "command": "/Applications/HyperSeven Studio.app/Contents/Helpers/hsstudio", "args": ["mcp"] } } }
```

On Linux, give the path of the program there instead. Tools: `studio_guide`, `studio_sounds`, `studio_write`, `studio_read`, `studio_listen`, `studio_export`, `studio_import`, `studio_undo`, `studio_open`. Most clients load a new MCP server only in the next session. Use the command line to finish the current request.

## What to tell the person

- Which sounds you chose, where each section starts, and that every note can be changed in the app.
- That you measured the song and did not hear it. Ask what to change.
- **The songs are theirs.** They can release and sell them, with the instruments, loops and example songs of the app in them. The sound files themselves may not be taken out and sold or shared as a sound library. Original recordings published under CC0 or CC BY keep their own terms.
- **What goes over the network.** `hsstudio` reads one public file, https://hypersevenlabs.com/pro.json, at most once a day. Nothing about the person, their songs or their computer is attached. The Mac app reads the same file when it starts and looks for a new version at most once a day. Signing in, sending feedback and connecting an AI app are separate and happen only when the person chooses them: see https://hypersevenlabs.com/en/privacy#studio.

Credit: the electric piano samples are from [jRhodes3d](https://github.com/sfzinstruments/jlearman.jRhodes3d) by Jeff Learman, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

Contact: hypersevenlabs@gmail.com · https://hypersevenlabs.com/en/studio
