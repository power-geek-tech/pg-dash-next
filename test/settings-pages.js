// Every section of Settings, one after another, for tests that only ask whether a control is there and what it says.
import {renderSettings, SETTINGS_PAGES} from '../src/ui/settings.js';
export const section = (ctx, id) => renderSettings({find: {m: ctx.m, p: ctx.p, states: ctx.states || {}, registry: new Map()}, household: {hidden: []}, states: {}, synced: true, version: 't', browser: null, ...ctx, section: id, layout: {width: 900, height: 600, zoom: 1, ...ctx.layout}});
export const allSettings = ctx => Object.keys(SETTINGS_PAGES).map(id => section(ctx, id)).join('\n');
