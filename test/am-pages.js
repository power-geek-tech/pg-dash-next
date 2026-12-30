// The Action Menu (4.1.0) puts Appearance, Move and Hide on pages of their own. For checks that a row is offered somewhere in an
// item's menu: the menu and each of those pages, one after another.
import {menuSheet} from '../src/ui/sheets.js';

export const menuAll = (ctx, s) => ['', 'appearance', 'move', 'hide'].map(sub => menuSheet(ctx, {...s, sub: sub || undefined})).join('\n');
