# Kabaddi Fixtures Engine — Windows launcher V1

This folder contains the Windows x64 self-setup launcher source, updater and vMix shortcut scripts. It uses the original AI Studio fixture engine from this repository, not recreated graphics. The main application files are unchanged. The compiled EXE is not checked into Git.

## Build the EXE

With Go 1.23 or newer installed, open CMD in the vmix folder and run Build-Windows.cmd. It creates Fixtures-Engine.exe next to the updater. The executable is unsigned.

## Run and configure

- Double-click Fixtures-Engine.exe. Internet access is required for first setup and updates. The launcher obtains portable Node.js, downloads main, patches esbuild to ^0.28.0 in its local copy, restricts the server to localhost and builds the original Vite frontend. No GitHub Actions are required.
- When READY FOR VMIX appears, the studio opens at http://127.0.0.1:3001/. Leave the console open; Ctrl+C stops it.
- Edit your fixtures, choose 16:9 and transparent background if needed, and push live changes. Saved visibility is retained: hide the board before taking it live.
- In vMix add a Web Browser input at http://127.0.0.1:3001/vmix, 1920 x 1080 (or your production size). Name it Fixtures Engine, use an unused overlay channel, and keep the overlay enabled. The separate raid FX engine can stay on port 3000.

## vMix shortcuts

Create each script from vMix-Scripts under Settings > Scripting. Under Settings > Shortcuts choose ScriptStart and the matching script name.

| Key | Script | Action |
|---|---|---|
| Ctrl+F6 | Fixture_Show | in |
| Ctrl+F7 | Fixture_Hide | out |
| Ctrl+F8 | Fixture_Replay | replay |

The board stays visible until hidden. Push edits before using the shortcuts; refresh the editor before further editing if its draft is stale. Do not use the reset API to hide the board, because reset erases fixture state.

For vMix editions without scripting, add a separate OFF AIR browser input at http://127.0.0.1:3001/vmix-command.html and use BrowserNavigate with URL suffix ?action=in, ?action=out or ?action=replay. Test repeated triggers in your vMix version.

## Updates and backups

Close the EXE, then run Update-from-GitHub.cmd. The launcher stages the latest build and preserves data/fixture-state.json; the previous app becomes a timestamped backup. Back up important fixture data before updating. Active state is at %LOCALAPPDATA%\KabaddiFixturesLauncher-v1\app\data\fixture-state.json. Port 3101 is used as a local setup lock.

## Testing

Run go test main.go main_test.go and node test-commands.cjs from this folder. Unit and mock tests do not replace a full Windows/vMix live-output test. The original project may load external resources.
