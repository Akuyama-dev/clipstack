import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import Meta from 'gi://Meta';
import Shell from 'gi://Shell';
import St from 'gi://St';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

const CLIP = St.ClipboardType.CLIPBOARD;
const CTRL = Clutter.ModifierType.CONTROL_MASK;
const later = (ms, fn) => GLib.timeout_add(GLib.PRIORITY_DEFAULT, ms, () => {
    fn();
    return GLib.SOURCE_REMOVE;
});

export default class ClipStack extends Extension {
    enable() {
        this.items = [];
        this.clip = St.Clipboard.get_default();
        this.keyboard = global.stage.get_context().get_backend().get_default_seat()
            .create_virtual_device(Clutter.InputDeviceType.KEYBOARD_DEVICE);
        this.bind();
        this.press = global.display.connect('accelerator-activated', (_, id) => {
            if (id !== this.action || this.timer || this.overlay) return;
            this.target = global.display.focus_window;
            // Mutter may omit accelerator-deactivated when Ctrl is released first.
            // Check only while the shortcut is pending.
            const deadline = GLib.get_monotonic_time() + 300000;
            this.timer = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 8, () => {
                const held = global.get_pointer()[2] & CTRL;
                if (held && GLib.get_monotonic_time() < deadline)
                    return GLib.SOURCE_CONTINUE;
                this.timer = 0;
                if (this.focused()) {
                    if (held) this.show();
                    else this.paste();
                }
                return GLib.SOURCE_REMOVE;
            });
        });
        this.release = global.display.connect('accelerator-deactivated', (_, id) => {
            if (id === this.action && this.timer) {
                this.cancel('timer');
                this.paste();
            }
        });
        this.selection = global.display.get_selection();
        this.change = this.selection.connect('owner-changed', (_, type, source) => {
            if (type !== Meta.SelectionType.SELECTION_CLIPBOARD) return;
            this.request = source;
            // set_text emits owner-changed synchronously, including for our own pastes.
            if (!source || this.writingSelection) return;
            const types = source.get_mimetypes();
            if (types.some(t => /password|secret|sensitive|x-kde-passwordManagerHint|x-kde-onlyReplaceEmpty/i.test(t))) return;
            if (!types.some(t => /^text\/plain|^UTF8_STRING/i.test(t))) return;
            this.clip.get_text(CLIP, (_, text) => {
                if (this.request !== source || !text || text.length > 1000000) return;
                this.items = [text, ...this.items.filter(t => t !== text)].slice(0, 5);
            });
        });
    }

    bind() {
        this.action = global.display.grab_accelerator('<Control>v',
            Meta.KeyBindingFlags.TRIGGER_RELEASE | Meta.KeyBindingFlags.IGNORE_AUTOREPEAT);
        if (!this.action) throw Error('ClipStack kunne ikke reservere Ctrl+V');
        Main.wm.allowKeybinding(Meta.external_binding_name_for_action(this.action), Shell.ActionMode.NORMAL);
    }

    unbind() {
        if (!this.action) return;
        Main.wm.allowKeybinding(Meta.external_binding_name_for_action(this.action), Shell.ActionMode.NONE);
        global.display.ungrab_accelerator(this.action);
        this.action = 0;
    }

    focused() {
        return this.target && this.target === global.display.focus_window &&
            Main.actionMode === Shell.ActionMode.NORMAL;
    }

    paste() {
        if (!this.focused() || this.rearm) return;
        // Let the virtual keystroke reach the client without opening ClipStack again.
        this.unbind();
        this.rearm = later(45, () => {
            this.rearm = 0;
            this.bind();
        });
        const key = (symbol, state) => this.keyboard.notify_keyval(GLib.get_monotonic_time(), symbol, state);
        const ctrl = global.get_pointer()[2] & CTRL;
        if (!ctrl) key(Clutter.KEY_Control_L, Clutter.KeyState.PRESSED);
        key(Clutter.KEY_v, Clutter.KeyState.PRESSED);
        key(Clutter.KEY_v, Clutter.KeyState.RELEASED);
        if (!ctrl) key(Clutter.KEY_Control_L, Clutter.KeyState.RELEASED);
    }

    show() {
        const entries = [...this.items];
        const overlay = this.overlay = new St.Widget({reactive: true, can_focus: true});
        overlay.set_size(global.stage.width, global.stage.height);
        Main.uiGroup.add_child(overlay);
        const menu = new St.BoxLayout({orientation: Clutter.Orientation.VERTICAL,
            style_class: 'clipstack', reactive: true, width: 380});
        overlay.add_child(menu);
        menu.add_child(new St.Label({style_class: 'clipstack-title',
            text: entries.length ? 'ClipStack   ·   ' + entries.length + ' / 5' : 'Ingen tekst endnu  ·  Kopiér med Ctrl+C'}));
        let current = 0;
        const choose = i => {
            const text = entries[i];
            this.close();
            if (!text || !this.focused()) return;
            this.writingSelection = true;
            try {
                this.clip.set_text(CLIP, text);
            } finally {
                this.writingSelection = false;
            }
            this.pending = later(35, () => {
                this.pending = 0;
                this.paste();
            });
        };
        const select = i => {
            if (!rows.length) return;
            rows[current].remove_style_pseudo_class('selected');
            current = (i + rows.length) % rows.length;
            rows[current].add_style_pseudo_class('selected');
        };
        const rows = entries.map((text, i) => {
            const row = new St.Button({style_class: 'clipstack-row', x_expand: true});
            row.set_child(new St.Label({text: (i+1) + '     ' + text.slice(0,150).replace(/\s+/g,' ')}));
            row.connect('clicked', () => choose(i));
            row.connect('motion-event', () => { select(i); return Clutter.EVENT_STOP; });
            menu.add_child(row);
            return row;
        });
        select(0);
        const clear = new St.Button({style_class: 'clipstack-clear',
            label: entries.length ? 'Clear history' : 'Luk'});
        clear.connect('clicked', () => {
            this.request = null;
            this.items = [];
            this.close();
        });
        menu.add_child(clear);
        overlay.connect('button-press-event', (_, e) => {
            if (global.stage.get_event_actor(e) !== overlay) return Clutter.EVENT_PROPAGATE;
            this.close();
            return Clutter.EVENT_STOP;
        });
        overlay.connect('scroll-event', (_, e) => {
            const d = e.get_scroll_direction();
            if (d === Clutter.ScrollDirection.UP) select(current - 1);
            if (d === Clutter.ScrollDirection.DOWN) select(current + 1);
            return Clutter.EVENT_STOP;
        });
        overlay.connect('key-press-event', (_, e) => {
            const k = e.get_key_symbol();
            if (k === Clutter.KEY_Escape) this.close();
            else if (k === Clutter.KEY_Up) select(current - 1);
            else if (k === Clutter.KEY_Down) select(current + 1);
            else if (k === Clutter.KEY_Return || k === Clutter.KEY_KP_Enter) choose(current);
            else if (k >= Clutter.KEY_1 && k < Clutter.KEY_1 + entries.length) choose(k - Clutter.KEY_1);
            return Clutter.EVENT_STOP;
        });
        const [x,y] = global.get_pointer();
        const m = Main.layoutManager.currentMonitor;
        const height = menu.get_preferred_height(380)[1];
        menu.set_position(Math.max(m.x, Math.min(x+8, m.x+m.width-390)),
            Math.max(m.y, Math.min(y+8, m.y+m.height-height-10)));
        this.modal = Main.pushModal(overlay);
        overlay.grab_key_focus();
    }

    close() {
        if (this.modal) Main.popModal(this.modal);
        this.modal = null;
        this.overlay?.destroy();
        this.overlay = null;
    }

    cancel(name) {
        if (this[name]) GLib.Source.remove(this[name]);
        this[name] = 0;
    }

    disable() {
        for (const name of ['timer','rearm','pending']) this.cancel(name);
        this.close();
        this.unbind();
        global.display.disconnect(this.press);
        global.display.disconnect(this.release);
        this.selection.disconnect(this.change);
        this.request = this.selection = this.clip = this.keyboard = this.target = null;
        this.items = [];
    }
}
