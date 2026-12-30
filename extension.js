// SPDX-License-Identifier: GPL-3.0-or-later
import GLib from 'gi://GLib';
import Meta from 'gi://Meta';
import Shell from 'gi://Shell';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import {pickSource, placement, isExcluded} from './src/policy.js';
import {matchingRule, tilePlan} from './src/tiling.js';

const plainRect = r => ({x:r.x, y:r.y, width:r.width, height:r.height});

export default class WindowEcho extends Extension {
    enable() {
        this._settings = this.getSettings();
        this._tracker = Shell.WindowTracker.get_default();
        this._pending = new Map();
        this._jobs = new Set();
        this._recent = [];
        this._tileJobs = new Map();
        this._tileMembers = new Map();
        this._closing = new WeakSet();
        this._tileSettingsId = this._settings.connect('changed', (_settings, key) => {
            if (key === 'active' || key === 'excluded-apps' || key.startsWith('tiling-'))
                this._refreshTiling();
        });
        this._remember(global.display.focus_window);
        this._focusId = global.display.connect('notify::focus-window', () => this._remember(global.display.focus_window));
        this._createdId = global.display.connect('window-created', (_display, win) => this._created(win));
        this._mapId = global.window_manager.connect('map', (_manager, actor) => this._mapped(actor));
        this._destroyId = global.window_manager.connect('destroy', (_manager, actor) => {
            const win = actor.meta_window;
            if (win) {
                const previous = this._tileMembers.get(win);
                const workspace = previous?.workspace ?? win.get_workspace();
                const key = previous?.key ?? this._tileRule(win);
                this._closing.add(win);
                this._tileMembers.delete(win);
                if (key && workspace) this._queueTiling(key, workspace);
            }
            this._forget(win);
        });
    }

    disable() {
        global.display.disconnect(this._focusId);
        global.display.disconnect(this._createdId);
        global.window_manager.disconnect(this._mapId);
        global.window_manager.disconnect(this._destroyId);
        this._settings.disconnect(this._tileSettingsId);
        for (const id of this._jobs) GLib.source_remove(id);
        this._jobs.clear();
        this._pending.clear();
        this._tileJobs.clear();
        this._tileMembers.clear();
        this._recent = [];
        this._settings = null;
        this._tracker = null;
    }

    _identity(win) {
        const wm = win.get_wm_class();
        const instance = win.get_wm_class_instance();
        const app = this._tracker.get_window_app(win);
        const appId = app && !app.is_window_backed() ? app.get_id() : (wm || instance || '').toLowerCase();
        return {appId, aliases: [wm, instance].filter(Boolean)};
    }

    _eligible(win) {
        if (!win || !win.get_workspace() || win.is_override_redirect() || win.is_skip_taskbar()
            || win.get_transient_for() || win.is_attached_dialog() || win.is_fullscreen())
            return false;
        const type = win.get_window_type();
        if (type !== Meta.WindowType.NORMAL &&
            (this._settings.get_boolean('ignore-dialogs') || type !== Meta.WindowType.DIALOG))
            return false;
        return !isExcluded(this._identity(win), this._settings.get_strv('excluded-apps'));
    }

    _remember(win) {
        if (!win || this._pending.has(win)) return;
        this._recent = [win, ...this._recent.filter(w => w !== win)].slice(0, 128);
    }

    _forget(win) {
        const entry = this._pending.get(win);
        if (entry) {
            if (entry.expire) this._cancel(entry.expire);
            if (entry.job) this._cancel(entry.job);
            this._pending.delete(win);
        }
        this._recent = this._recent.filter(w => w !== win);
    }

    _cancel(id) {
        if (this._jobs.delete(id)) GLib.source_remove(id);
    }

    _snapshot(win) {
        const monitor = win.get_monitor();
        if (monitor < 0) return null;
        return {...this._identity(win), rect:plainRect(win.get_frame_rect()),
            area:plainRect(win.get_work_area_for_monitor(monitor)),
            monitor, maximized:win.is_maximized()};
    }

    _created(win) {
        if (!this._settings.get_boolean('active')) return;
        const workspace = global.workspace_manager.get_active_workspace();
        const windows = [...new Set([...this._recent,
            ...global.display.get_tab_list(Meta.TabList.NORMAL_ALL, workspace)])];
        const candidates = [];
        for (const candidate of windows) {
            if (candidate === win || this._pending.has(candidate) || candidate.minimized ||
                !candidate.located_on_workspace(workspace) || !this._eligible(candidate)) continue;
            const snapshot = this._snapshot(candidate);
            if (snapshot && snapshot.rect.width > 0 && snapshot.rect.height > 0) candidates.push(snapshot);
        }
        const entry = {candidates, expire:0, job:0};
        this._pending.set(win, entry);
        // Windows that never map must not remain in memory indefinitely.
        entry.expire = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 15000, () => {
            this._jobs.delete(entry.expire);
            this._pending.delete(win);
            return GLib.SOURCE_REMOVE;
        });
        this._jobs.add(entry.expire);
    }

    _mapped(actor) {
        const win = actor.meta_window;
        const entry = this._pending.get(win);
        if (!entry || entry.job) return;
        this._cancel(entry.expire);
        entry.expire = 0;
        entry.job = GLib.idle_add(GLib.PRIORITY_DEFAULT_IDLE, () => {
            this._jobs.delete(entry.job);
            this._pending.delete(win);
            try {
                if (this._settings.get_boolean('active') && this._eligible(win)) {
                    const key = this._tileRule(win);
                    if (key) {
                        const workspace = win.get_workspace();
                        this._tileMembers.set(win, {key, workspace});
                        this._queueTiling(key, workspace);
                    } else {
                        this._apply(win, entry.candidates);
                    }
                }
            } catch (error) {
                console.error('Window Echo: placement failed', error);
            } finally {
                if (global.display.focus_window === win) this._remember(win);
            }
            return GLib.SOURCE_REMOVE;
        });
        this._jobs.add(entry.job);
    }

    _tileRule(win) {
        if (!this._settings.get_boolean('active') || !this._settings.get_boolean('tiling-enabled') ||
            !this._eligible(win) || win.get_window_type() !== Meta.WindowType.NORMAL)
            return null;
        return matchingRule(this._identity(win), this._settings.get_strv('tiling-apps'));
    }

    _refreshTiling() {
        for (const id of this._tileJobs.values()) this._cancel(id);
        this._tileJobs.clear();
        this._tileMembers.clear();
        const workspace = global.workspace_manager.get_active_workspace();
        for (const actor of global.get_window_actors()) {
            const win = actor.meta_window;
            if (!win || this._closing.has(win) || this._pending.has(win) ||
                win.minimized || !win.located_on_workspace(workspace)) continue;
            const key = this._tileRule(win);
            if (key) {
                this._tileMembers.set(win, {key, workspace});
                this._queueTiling(key, workspace);
            }
        }
    }

    _queueTiling(key, workspace) {
        if (!workspace || !this._settings.get_boolean('active') ||
            !this._settings.get_boolean('tiling-enabled')) return;
        // Coalesce rapid opens/closes; never repeatedly fight manual window moves.
        const existing = this._tileJobs.get(key);
        if (existing) this._cancel(existing);
        const id = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 120, () => {
            this._jobs.delete(id);
            this._tileJobs.delete(key);
            try {
                if (workspace === global.workspace_manager.get_active_workspace())
                    this._reflow(key, workspace);
            } catch (error) {
                console.error('Window Echo: tiling failed', error);
            }
            return GLib.SOURCE_REMOVE;
        });
        this._tileJobs.set(key,id);
        this._jobs.add(id);
    }

    _reflow(key, workspace) {
        const windows = [];
        for (const actor of global.get_window_actors()) {
            const win = actor.meta_window;
            if (!win || this._closing.has(win) || this._pending.has(win) ||
                win.minimized || !win.located_on_workspace(workspace) ||
                this._tileRule(win) !== key)
                continue;
            const snapshot = this._snapshot(win);
            if (!snapshot) return;
            this._tileMembers.set(win, {key, workspace});
            windows.push({...snapshot, win, sequence:win.get_stable_sequence()});
        }
        if (windows.length < 2 || windows.length > 4) return;
        // If a client cannot be moved/resized, do not rearrange a partial group.
        if (windows.some(({win})=> !win.allows_move() || !win.allows_resize())) return;
        const plan = tilePlan(windows, this._settings.get_string('tiling-layout-' + windows.length),
            this._settings.get_int('tiling-gap'));
        if (!plan) return;
        for (let i=0; i<plan.windows.length; i++) {
            const {win} = plan.windows[i];
            const {x,y,width,height} = plan.rectangles[i];
            if (win.is_maximized()) win.unmaximize();
            if (win.get_monitor() !== plan.monitor) win.move_to_monitor(plan.monitor);
            win.move_resize_frame(true,x,y,width,height);
        }
    }

    _apply(win, candidates) {
        const target = this._snapshot(win);
        if (!target) return;
        const source = pickSource(candidates.filter(c => !isExcluded(c, this._settings.get_strv('excluded-apps'))),
            target, this._settings.get_string('mode'));
        if (!source) return;
        const options = Object.fromEntries(['size','position','monitor','maximized']
            .map(key => [key, this._settings.get_boolean('inherit-' + key)]));
        const monitor = options.monitor && source.monitor < global.display.get_n_monitors()
            ? source.monitor : target.monitor;
        const area = plainRect(win.get_work_area_for_monitor(monitor));
        const plan = placement(source, target, options, area);
        if (!plan) return;
        if (options.maximized && target.maximized && !plan.maximized) win.unmaximize();
        if (options.monitor && monitor !== target.monitor && win.allows_move()) win.move_to_monitor(monitor);
        if (!plan.maximized) {
            const {x,y,width,height} = plan.rect;
            if (options.size && win.allows_resize() && win.allows_move())
                win.move_resize_frame(true, x, y, width, height);
            else if (options.position && win.allows_move()) win.move_frame(true, x, y);
        }
        if (options.maximized && plan.maximized && win.can_maximize() && !win.is_maximized()) win.maximize();
    }
}
