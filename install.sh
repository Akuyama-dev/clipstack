#!/bin/bash
set -eu
cd "$(dirname "$0")"
target="${XDG_DATA_HOME:-$HOME/.local/share}/gnome-shell/extensions/clipstack@local"
mkdir -p "$target"
install -m 644 metadata.json extension.js stylesheet.css "$target/"
python3 - <<'PY'
from gi.repository import Gio
settings = Gio.Settings.new('org.gnome.shell')
uid = 'clipstack@local'
for key, enable in [('disabled-extensions',False), ('enabled-extensions',True)]:
    values = settings.get_strv(key)
    if (uid in values) != enable:
        if enable: values.append(uid)
        else: values.remove(uid)
        if not settings.set_strv(key, values): raise SystemExit(key)
Gio.Settings.sync()
print('Enabled:', uid in settings.get_strv('enabled-extensions'))
print('Global disable:', settings.get_boolean('disable-user-extensions'))
PY
echo 'Log ud og ind igen for at indlæse ClipStack.'
