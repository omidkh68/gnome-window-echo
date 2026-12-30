// SPDX-License-Identifier: GPL-3.0-or-later
import Adw from 'gi://Adw';
import Gtk from 'gi://Gtk';
import Gio from 'gi://Gio';
import {LAYOUTS, layoutRectangles} from './src/tiling.js';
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
        const tiling = new Adw.PreferencesGroup({
            title:'Auto Tiling',
            description:'Automatically arrange 2–4 windows of each selected application on the first window’s monitor.'
        });
        page.add(tiling);
        addSwitch(tiling,'tiling-enabled','Enable Auto Tiling','Off by default; other applications keep normal Window Echo behavior.');
        const apps = new Adw.EntryRow({title:'Applications (desktop IDs or WM classes)',
            text:settings.get_strv('tiling-apps').join(', '), show_apply_button:true});
        apps.connect('apply',()=>settings.set_strv('tiling-apps',apps.text.split(',').map(s=>s.trim()).filter(Boolean)));
        tiling.add(apps);
        const previewIds = [];
        for (const count of [2,3,4]) {
            const key = 'tiling-layout-' + count;
            const presets = Object.entries(LAYOUTS).filter(([,layout])=>layout.count===count);
            const combo = new Adw.ComboRow({title:count+' windows',
                model:Gtk.StringList.new(presets.map(([,layout])=>layout.label)),
                selected:Math.max(0,presets.findIndex(([layout])=>layout===settings.get_string(key)))});
            tiling.add(combo);
            const preview = new Gtk.DrawingArea({content_width:120,content_height:70});
            preview.set_draw_func((_area, cr, width, height)=>{
                cr.setSourceRGB(0.12,0.15,0.18);
                cr.rectangle(0,0,width,height);
                cr.fill();
                const gap = Math.min(8,Math.round(settings.get_int('tiling-gap')/4));
                const rectangles = layoutRectangles({x:2,y:2,width:width-4,height:height-4},settings.get_string(key),gap);
                for (const [index,r] of rectangles.entries()) {
                    cr.setSourceRGB(index===0?0.34:0.23,index===0?0.63:0.40,index===0?0.53:0.48);
                    cr.rectangle(r.x,r.y,r.width,r.height);
                    cr.fill();
                }
            });
            // The preview is visible beside the selected native preset.
            const visual = new Adw.ActionRow({title:count+'-window preview'});
            visual.add_suffix(preview);
            tiling.add(visual);
            combo.connect('notify::selected',()=> {
                if (presets[combo.selected]) settings.set_string(key,presets[combo.selected][0]);
            });
            previewIds.push(settings.connect('changed::'+key,()=>{
                combo.selected = Math.max(0,presets.findIndex(([layout])=>layout===settings.get_string(key)));
                preview.queue_draw();
            }));
            previewIds.push(settings.connect('changed::tiling-gap',()=>preview.queue_draw()));
        }
        const gap = new Adw.ActionRow({title:'Window gap',subtitle:'Pixels between tiles and at work area edges'});
        const spin = new Gtk.SpinButton({adjustment:new Gtk.Adjustment({lower:0,upper:32,step_increment:1,value:settings.get_int('tiling-gap')}),numeric:true,valign:Gtk.Align.CENTER});
        spin.connect('value-changed',()=>settings.set_int('tiling-gap',spin.get_value_as_int()));
        previewIds.push(settings.connect('changed::tiling-gap',()=>spin.set_value(settings.get_int('tiling-gap'))));
        gap.add_suffix(spin);
        tiling.add(gap);
        window.connect('close-request',()=>{for(const id of previewIds) settings.disconnect(id); return false;});
        window.set_default_size(660,780);
    }
}
