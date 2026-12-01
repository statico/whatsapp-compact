// Split WhatsApp's "[9:07 PM, 10/27/2026] Name: " prefix into attributes
// that compact.css renders as Discord-style "time  Name  message" lines.
// Non-contacts arrive as phone numbers; WhatsApp shows their profile name
// ("~ Alex") next to the number on the first message of a group, so we
// remember that pairing and use the name instead.
const names = new Map();

const learn = pair => {
  const [name, phone] = pair.querySelectorAll('[data-testid=author]');
  if (name && phone) names.set(phone.textContent.trim(), name.textContent.trim());
};

const paint = (el, name, time) => {
  el.dataset.wrName = name;
  if (!time) return;
  el.dataset.wrTime = time;
  let hue = 0;
  for (const c of name) hue = (hue * 31 + c.charCodeAt(0)) % 360;
  el.style.setProperty('--wr-hue', hue);
};

const tag = el => {
  const m = el.dataset.prePlainText.match(/^\[([^,]+),[^\]]*\] (.*): $/);
  paint(el, m ? names.get(m[2]) || m[2] : '', m?.[1]);
};

// Uncaptioned media has no data-pre-plain-text, only WhatsApp's author header
// (first author = display name) and the time in msg-meta.
const tagHead = head => {
  const msg = head.closest('[data-testid=msg-container]');
  const name = head.querySelector('[data-testid=author]').textContent.trim();
  paint(head, names.get(name) || name, msg.querySelector('[data-testid=msg-meta]')?.textContent.trim());
  head.dataset.wrHead = '';
};

// Reaction chips go under the text, which starts after the name, so its x varies per sender.
const indent = a => {
  const text = a.closest('[role=row]')?.querySelector('.copyable-text[data-wr-name] > div:last-child')?.getBoundingClientRect();
  const box = a.getBoundingClientRect();
  if (!text?.width || !box.width) return; // not laid out yet; the next mutation retries
  const shift = (text.left - box.left) * a.offsetWidth / box.width; // undo WhatsApp's open/scale animations
  a.style.setProperty('--wr-indent', parseFloat(getComputedStyle(a).marginLeft) + shift + 'px');
  a.dataset.wrIndent = '';
};

new MutationObserver(() => {
  document.querySelectorAll('[data-testid=msg-container] div:has(> [data-testid=author] + [data-testid=author])').forEach(learn);
  document.querySelectorAll('[data-pre-plain-text]:not([data-wr-name])').forEach(tag);
  document.querySelectorAll('[data-testid=msg-container]:not(:has([data-pre-plain-text])) div:has(> div > [data-testid=author]):not([data-wr-name])').forEach(tagHead);
  document.querySelectorAll('#main [data-testid=addon-bubble-container]:not([data-wr-indent])').forEach(indent);
}).observe(document.documentElement, { childList: true, subtree: true });
