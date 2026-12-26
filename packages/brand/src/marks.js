// The Plots mark, geometry copied from the brand canvas. Don't redraw it.
// A 3x3 map of plots seen from above: 60px plots with 10px paths on a 200x200 grid.

/** Small mark: solid plots, outlined open plots. For sizes under 48px. */
export function smallMarkSvg({ ink = "#15120F", heart = "#E5481B", size = 34 } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="${size}" height="${size}" aria-hidden="true"><g fill="${ink}"><rect width="60" height="60"/><rect x="70" width="60" height="60"/><rect x="140" width="60" height="60"/><rect y="70" width="60" height="60"/><rect x="140" y="70" width="60" height="60"/><rect y="140" width="60" height="60"/></g><rect x="70" y="70" width="60" height="60" fill="${heart}"/><g fill="none" stroke="${ink}" stroke-width="8"><rect x="74" y="144" width="52" height="52"/><rect x="144" y="144" width="52" height="52"/></g></svg>`;
}
