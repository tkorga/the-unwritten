// Lets the menu and the hero search set the opportunity filters, even before the data has loaded.
let pending = null;
let handler = null;

export function requestFilter(filter) {
  if (handler) handler(filter);
  else pending = { ...(pending || {}), ...filter };
}

export function onFilter(fn) {
  handler = fn;
  if (pending) { const f = pending; pending = null; fn(f); }
}
