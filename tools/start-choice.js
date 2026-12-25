// The first thing the published start page does when it offers both rides (tools/assemble-site.mjs, "both"): computers go on to the new ride in next/, phones and tablets stay with the first one.
// ?ride=first and ?ride=new choose by hand, and the browser remembers it. The rest of the address travels along.
(() => {
  const asked = new URLSearchParams(location.search), KEY = 'slopottawa.ride'; let choice = asked.get('ride');
  try { if (choice === 'first' || choice === 'new') localStorage.setItem(KEY, choice); else choice = localStorage.getItem(KEY); } catch { /* nothing is remembered then */ }
  if (choice !== 'first' && choice !== 'new') choice = matchMedia('(pointer: coarse)').matches ? 'first' : 'new';
  if (choice === 'new') { asked.delete('ride'); const rest = asked.toString(); location.replace('./next/' + (rest ? '?' + rest : '') + location.hash); }
})();
