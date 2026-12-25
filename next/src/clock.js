// What time it is in the city, in seconds since midnight. Every light of the menu has its hour; from there the clock runs along with the ride.
/** key: the light and the season together, so that the clock only jumps when one of them changes; hour: 13.5 is half past one (season.js) */
export const city = { now: 8.5 * 3600, light: '', set(key, hour) { if (key !== this.light) { this.light = key; this.now = hour * 3600; } }, tick(dt) { this.now = (this.now + dt) % 86400; } };
