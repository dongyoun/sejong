# HyperSeven

Desktop software for drawings, documents, page design and music, made by HyperSeven Labs.

- **HyperSeven CAD** opens DWG, SKP, 3DM and IFC files in one model and carries them from drawings to 3D, surfaces, nodes and BIM. macOS, Windows, and a command line for Linux.
- **HyperSeven Studio** takes a song from the first chord to the finished track. macOS, and a command line for Linux.
- **HyperSeven Design** does page layout, drawing and photo editing in one document, and exports print-ready PDF. macOS, Windows, and a command line for Linux.
- **HyperSeven Office** opens, edits and saves Word (DOCX), Excel (XLSX), PowerPoint (PPTX), PDF and Hangul (HWP, HWPX) files in one app. macOS and Windows.

Downloads and guides: **https://hypersevenlabs.com/en/** · [日本語](https://hypersevenlabs.com/ja/) · [한국어](https://hypersevenlabs.com/ko/)

## Connecting an outside AI app (MCP)

Each app includes an MCP server and a command line, so there is nothing extra to install. An agent reads the structure of a file first and then changes only the paragraphs, cells or elements it needs.

```sh
# HyperSeven CAD (macOS)
claude mcp add hyperseven-cad "--" "/Applications/HyperSeven CAD.app/Contents/MacOS/supercad" mcp

# HyperSeven Office (macOS)
claude mcp add hyperseven "--" "/Applications/HyperSeven Office.app/Contents/Resources/cli/hyperseven" mcp
```

On Windows, copy the command from the app: **Tools › Connect AI…** in Office, the **AI** tab in CAD. Commands for all four apps, the tool lists and the order to use them are in [llms.txt](https://hypersevenlabs.com/llms.txt).

## About this repository

It holds the Office installers ([Releases](../../releases)), a copy of the website, and the files the apps read to check for a new version (`latest.json` and others, served by GitHub Pages). Report a bug in [Issues](../../issues) or write to hypersevenlabs@gmail.com.

## 日本語

図面、文書、編集デザイン、音楽のためのデスクトップソフトです。HyperSeven CAD、Studio、Design、Office の4つがあります。ダウンロードと使い方は https://hypersevenlabs.com/ja/ にあります。不具合は [Issues](../../issues) または hypersevenlabs@gmail.com へお知らせください。

## 한국어

도면과 문서, 편집 디자인, 음악을 만드는 데스크톱 프로그램입니다.

- **하이퍼세븐 캐드**: DWG·SKP·3DM·IFC를 하나의 모델로 엽니다. 도면부터 3D·곡면·노드·BIM까지 한 흐름으로 이어집니다.
- **하이퍼세븐 스튜디오**: 첫 화음부터 완성곡까지 한 앱에서 만듭니다.
- **하이퍼세븐 디자인**: 편집 디자인과 드로잉, 사진 보정을 한 문서에서 하고 인쇄용 PDF로 냅니다.
- **하이퍼세븐 오피스**: 한글(HWP·HWPX)·워드(DOCX)·엑셀(XLSX)·파워포인트(PPTX)·PDF를 한 앱에서 열고, 고치고, 저장합니다.

내려받기와 사용법은 [홈페이지](https://hypersevenlabs.com/ko/)에, 외부 AI 앱을 연결하는 명령은 [llms.txt](https://hypersevenlabs.com/llms.txt)에 있습니다. 버그는 [Issues](../../issues)나 hypersevenlabs@gmail.com으로 알려 주세요. 이 저장소에는 오피스 설치 파일과 홈페이지 사본, 앱이 새 버전을 확인하는 안내문이 있습니다.

본 제품은 한글과컴퓨터의 한글 문서 파일(.hwp) 공개 문서를 참고하여 개발하였습니다. ‘한글’과 ‘HWP’는 한글과컴퓨터의 상표이며, 하이퍼세븐은 한글과컴퓨터와 관계가 없습니다. Other product names and file format names belong to their owners.

© 2026–2027 HyperSeven Labs (하이퍼세븐랩스)
