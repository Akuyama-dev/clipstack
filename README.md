# ClipStack

ClipStack is a GNOME Shell extension that keeps your five most recent text clips in memory. **Tap Ctrl+V** to paste as usual, or **hold Ctrl+V** for 300 ms to choose an earlier clip from a menu near your pointer.

## How to use ClipStack

| Action | Shortcut or gesture |
| --- | --- |
| Copy text | Ctrl+C |
| Paste the current clipboard contents | Tap Ctrl+V |
| Open clipboard history | Hold Ctrl+V for 300 ms |
| Browse clips | Scroll the mouse wheel or press ↑ or ↓ |
| Paste a clip | Click it, press 1–5, or press Enter on the highlighted clip |
| Close the menu without pasting | Esc |

Choosing a clip makes it the current clipboard value without changing the order of your history. For example, if you paste clip 5, it stays in slot 5. Tap Ctrl+V again to paste the same text. Copying that text again moves it to slot 1.

ClipStack stores history in memory only. Logging out clears the history. To clear it during a session, open the menu and select **Clear history**. Some menu labels and installer messages are still in Danish.

## Installation

ClipStack supports **GNOME Shell 50** and has been tested on Ubuntu 26.04 with Wayland. The installer uses Bash and `gsettings`, both included with Ubuntu Desktop 26.04. It runs under your user account without `sudo`.

Check your GNOME Shell version first.

```bash
gnome-shell --version
```

Clone the repository and run the installer.

```bash
git clone https://github.com/Akuyama-dev/clipstack.git
cd clipstack
bash install.sh
```

Alternatively, select **Code → Download ZIP** on GitHub, extract the archive, and run `bash install.sh` from the folder containing `install.sh`.

**Log out and back in** to load ClipStack. If user extensions are turned off, enable them in the GNOME Extensions app. To check whether ClipStack is active, run the following command.

```bash
gnome-extensions info clipstack@local
```

## Updating or disabling ClipStack

To update, download the latest version or run `git pull --ff-only` in your cloned repository. Run `bash install.sh` again, then log out and back in.

To disable ClipStack, run the following command.

```bash
gnome-extensions disable clipstack@local
```
