// Every section of Settings, one after another, for tests that only ask whether a control is there and what it says. Since 4.1.0
// some controls are a page further in (a section's sub-pages, SETTINGS_SUBS), so `allSettings` and `deep` read those pages too.
import {renderSettings, SETTINGS_PAGES, SETTINGS_SUBS} from '../src/ui/settings.js';
/** `plain`: the sections' own markup, as these tests were written for; the 4.1.0 presentation is checked in settings-shell.test.js. */
export const section = (ctx, id) => renderSettings({plain: true, find: {m: ctx.m, p: ctx.p, states: ctx.states || {}, registry: new Map()}, household: {hidden: []}, states: {}, synced: true, version: 't', browser: null, ...ctx, section: id, layout: {width: 900, height: 600, zoom: 1, ...ctx.layout}});
/** A section and every one of its sub-pages, as one string. */
export const deep = (ctx, id) => [section(ctx, id), ...Object.keys(SETTINGS_SUBS[id] || {}).map(sub => section({...ctx, setSub: sub}, id))].join('\n');
export const allSettings = ctx => Object.keys(SETTINGS_PAGES).map(id => deep(ctx, id)).join('\n');
/** renderSettings for one section, as before 4.1.0: its own markup, with each of its sub-pages after it. */
export const renderDeep = ctx => [renderSettings({plain: true, ...ctx}), ...(ctx.section ? Object.keys(SETTINGS_SUBS[ctx.section] || {}).map(sub => renderSettings({plain: true, ...ctx, setSub: sub})) : [])].join('\n');
