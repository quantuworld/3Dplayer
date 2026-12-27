const paths = {
  keys: '<rect x="1.5" y="5" width="21" height="14" rx="2"/><path d="M5 9h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1M5 12h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1M8 15.2h8"/>',
  sound: '<path d="M3 9h4l5-5v16l-5-5H3z" fill="currentColor"/><path d="M16 8q4 4 0 8M19 5q7 7 0 14"/>',
  mute: '<path d="M3 9h4l5-5v16l-5-5H3z" fill="currentColor"/><path d="M16 9l6 6m-6 0 6-6"/>',
  full: '<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/>',
  exit: '<path d="M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5"/>',
  bars: '<path fill="currentColor" stroke="none" d="M2 21v-6h5v6zm7 0V9h5v12zm7 0V3h5v18z"/>',
  pause: '<path fill="currentColor" stroke="none" d="M5 4h5v16H5zm9 0h5v16h-5z"/>',
  close: '<path d="M6 6l12 12M6 18 18 6"/>',
  go: '<path stroke-width="3.3" stroke-linejoin="miter" d="M4 5l6 7-6 7m9-14 6 7-6 7"/>',
}
export const icon = (name) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`
const blade = `<path fill="#edeff1" d="M21 30Q58 32 81 24L75 30Q51 39 21 37Z"/><path fill="#8695a5" d="M21 30Q58 32 81 24Q56 35 21 34Z"/><path fill="#fff" d="M21 36Q45 37 73 30Q46 39 21 37Z"/>
<path fill="#dba96a" d="M0 30h25v7H0z"/><path fill="#211919" d="M2 30h16v7H2z"/>
<path stroke="#eab97b" stroke-width="2.1" d="M4 31l2 5 3-5 3 5 3-5"/>
<ellipse fill="#ecc584" cx="21" cy="33" rx="2.5" ry="9"/><ellipse fill="#a5662b" cx="22" cy="33" rx="1" ry="7"/>`
const spear = `<path fill="#be8549" d="M0 31h59v4H0z"/><path stroke="#ffe8ba" d="M0 31h55"/>
<path fill="#e22d1b" d="M56 31Q49 24 38 24L46 28 34 29 52 32Q41 38 39 44L54 37 48 44 58 36Z"/>
<path fill="#ffc573" d="M46 30h15v6H46zM42 31h2v4h-2z"/>
<path fill="#fffbf4" d="M57 33l8-7 20 7-20 7Z"/><path fill="#939baa" d="M57 33h28l-20 7Z"/><path fill="#36363f" d="M57 33l10-2 8 2-8 2Z"/>`
export function art(id) {
  const g =
    id === 1
      ? `<g transform="translate(6 5) scale(.84)">${blade}</g><g transform="translate(77 4) scale(-.84 .84) rotate(-84 41 33)">${blade}</g>`
      : id === 2
        ? spear
        : blade
  return `<svg aria-hidden="true" viewBox="0 0 84 78"><g transform="translate(0 6) rotate(-39 42 33)">${g}</g></svg>`
}
