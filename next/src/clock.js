// What time it is in the city, in seconds since midnight. Every light of the menu has its hour; from there the clock runs along with the ride.
const HOURS = { morning: 8.5, noon: 12.5, golden: 18.25, night: 21.5 };
export const city = { now: HOURS.morning * 3600, light: '', set(light) { if (light !== this.light && HOURS[light]) { this.light = light; this.now = HOURS[light] * 3600; } }, tick(dt) { this.now = (this.now + dt) % 86400; } };
