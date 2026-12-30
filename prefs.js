// SPDX-License-Identifier: GPL-3.0-or-later
import Adw from 'gi://Adw';
import Gtk from 'gi://Gtk';
import Gio from 'gi://Gio';
import {ExtensionPreferences} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

export default class WindowEchoPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();
        const page = new Adw.PreferencesPage({title:'Window Echo', icon_name:'preferences-system-windows-symbolic'});
        window.add(page);
        const matching = new Adw.PreferencesGroup({title:'Window matching', description:'Choose the reference window for new windows.'});
        page.add(matching);
        const addSwitch = (group,key,title,subtitle='') => {
            const row = new Adw.SwitchRow({title,subtitle});
            settings.bind(key,row,'active',Gio.SettingsBindFlags.DEFAULT);
            group.add(row);
        };
        addSwitch(matching,'active','Enable Window Echo');
        const mode = new Adw.ComboRow({title:'Matching mode',model:Gtk.StringList.new([
            'Last active window','Same application only','Same application, then last active window'
        ]),selected:settings.get_enum('mode')});
        matching.add(mode);
        mode.connect('notify::selected',()=>settings.set_enum('mode',mode.selected));
        const modeId = settings.connect('changed::mode',()=>{mode.selected=settings.get_enum('mode');});
        window.connect('close-request',()=>{settings.disconnect(modeId); return false;});
        const geometry = new Adw.PreferencesGroup({title:'Window properties'});
        page.add(geometry);
        addSwitch(geometry,'inherit-size','Inherit window size');
        addSwitch(geometry,'inherit-position','Inherit window position');
        addSwitch(geometry,'inherit-monitor','Inherit monitor');
        addSwitch(geometry,'inherit-maximized','Inherit maximized state');
        const exclusions = new Adw.PreferencesGroup({title:'Exceptions'});
        page.add(exclusions);
        addSwitch(exclusions,'ignore-dialogs','Ignore standalone dialogs','Attached dialogs and popups are always protected.');
        const row = new Adw.EntryRow({title:'Excluded applications (comma-separated)',text:settings.get_strv('excluded-apps').join(', '),show_apply_button:true});
        row.connect('apply',()=>settings.set_strv('excluded-apps',row.text.split(',').map(s=>s.trim()).filter(Boolean)));
        exclusions.add(row);
        window.set_default_size(620,620);
    }
}
