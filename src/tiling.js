// SPDX-License-Identifier: GPL-3.0-or-later
// Each cell is expressed on a two-by-two logical grid. Large tile first.
export const LAYOUTS = Object.freeze({
    'two-columns': {count:2, label:'Left / right', cells:[[0,0,1,2],[1,0,1,2]]},
    'two-rows': {count:2, label:'Top / bottom', cells:[[0,0,2,1],[0,1,2,1]]},
    'three-top': {count:3, label:'Large top', cells:[[0,0,2,1],[0,1,1,1],[1,1,1,1]]},
    'three-bottom': {count:3, label:'Large bottom', cells:[[0,1,2,1],[0,0,1,1],[1,0,1,1]]},
    'three-left': {count:3, label:'Large left', cells:[[0,0,1,2],[1,0,1,1],[1,1,1,1]]},
    'three-right': {count:3, label:'Large right', cells:[[1,0,1,2],[0,0,1,1],[0,1,1,1]]},
    'four-grid': {count:4, label:'Four corners', cells:[[0,0,1,1],[1,0,1,1],[0,1,1,1],[1,1,1,1]]},
});

export function matchingRule(identity, rules) {
    const ids = new Set([identity.appId, ...(identity.aliases ?? [])].filter(Boolean).map(s=>s.toLowerCase()));
    return rules.map(s=>s.trim().toLowerCase()).find(s=>s && ids.has(s)) ?? null;
}

export function layoutRectangles(area, layout, requestedGap = 0) {
    if (!Object.hasOwn(LAYOUTS, layout) || !area ||
        ![area.x,area.y,area.width,area.height].every(Number.isFinite) ||
        area.width < 2 || area.height < 2) return [];
    const {x,y,width,height} = area;
    const gap = Math.max(0, Math.min(Math.floor(Number.isFinite(requestedGap) ? requestedGap : 0),
        Math.floor((Math.min(width,height)-2)/3)));
    // Inset each edge, with a single internal gap between adjacent cells.
    const axis = (start,length) => {
        const first = Math.floor((length - 3*gap)/2);
        return {starts:[start+gap,start+2*gap+first], ends:[start+gap+first,start+length-gap]};
    };
    const h=axis(x,width), v=axis(y,height);
    return LAYOUTS[layout].cells.map(([cx,cy,cw,ch]) => ({
        x:h.starts[cx], y:v.starts[cy], width:h.ends[cx+cw-1]-h.starts[cx],
        height:v.ends[cy+ch-1]-v.starts[cy],
    }));
}

export function tilePlan(windows, layout, gap) {
    if (!Object.hasOwn(LAYOUTS, layout) || windows.length !== LAYOUTS[layout].count) return null;
    const sorted = [...windows].sort((a,b)=>a.sequence-b.sequence);
    const first = sorted[0];
    const rectangles = layoutRectangles(first.area,layout,gap);
    if (rectangles.length !== sorted.length || !Number.isInteger(first.monitor) || first.monitor<0) return null;
    return {windows:sorted,rectangles,monitor:first.monitor};
}
