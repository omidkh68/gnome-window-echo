// SPDX-License-Identifier: GPL-3.0-or-later
export function isExcluded(window, exclusions) {
    const normalized = new Set(exclusions.map(x => x.trim().toLowerCase()).filter(Boolean));
    return [window.appId, ...(window.aliases ?? [])]
        .filter(Boolean).some(x => normalized.has(x.toLowerCase()));
}

export function pickSource(candidates, target, mode) {
    const same = target.appId ? candidates.find(w => w.appId === target.appId) : null;
    if (mode === 'same-app') return same ?? null;
    if (mode === 'hybrid') return same ?? candidates[0] ?? null;
    return candidates[0] ?? null;
}

function valid(rect) {
    return rect && [rect.x, rect.y, rect.width, rect.height].every(Number.isFinite)
        && rect.width > 0 && rect.height > 0;
}

export function placement(source, target, options, area) {
    if (!Object.values(options).some(Boolean) || ![source.rect, target.rect, source.area, target.area, area].every(valid))
        return null;
    const width = Math.min(options.size ? source.rect.width : target.rect.width, area.width);
    const height = Math.min(options.size ? source.rect.height : target.rect.height, area.height);
    const origin = options.position ? source : target;
    const x = Math.min(Math.max(area.x + origin.rect.x - origin.area.x, area.x), area.x + area.width - width);
    const y = Math.min(Math.max(area.y + origin.rect.y - origin.area.y, area.y), area.y + area.height - height);
    return {rect: {x, y, width, height}, maximized: options.maximized ? source.maximized : target.maximized};
}
