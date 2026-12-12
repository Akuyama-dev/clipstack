# ClipStack

GNOME Shell-udvidelse til de fem seneste tekstudklip. Testet på Ubuntu 26.04 med GNOME Shell 50 og Wayland. Historikken ligger kun i hukommelsen og kan indeholde følsom tekst.

## Installation på en ny PC

Kontrollér versionen med `gnome-shell --version`. Denne version understøtter GNOME Shell 50. Installationen kræver Bash, Python 3 og python3-gi.

Hent projektet fra GitHub med **Code → Download ZIP** og pak det ud, eller klon med Git. Åbn en terminal i mappen med install.sh og kør

```bash
bash install.sh
```

Log ud og ind igen. Kontrollér med `gnome-extensions info clipstack@local`. Hvis brugerudvidelser er slået fra, skal de aktiveres i Udvidelser. Gentag installationen efter en opdatering.

## Brug

- Kopiér med Ctrl+C. Tryk kort på Ctrl+V for at indsætte.
- Hold Ctrl+V i 300 ms for at åbne menuen.
- Klik, tryk 1–5 eller brug pile og Enter. Esc lukker menuen.
- Et valgt udklip bliver aktivt for næste hurtige indsætning. Historikkens rækkefølge ændres først ved ny kopiering.

Slå udvidelsen fra med `gnome-extensions disable clipstack@local`.
