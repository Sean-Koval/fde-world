// Ways into a conversation when the box is empty: a starter fills the box, and the player edits it before asking.
import { $, $$ } from '../dom.js';

const leads = {
  process: ['Walk through a case', 'Can you walk me through the last case you handled?'],
  delay: ['Find a bottleneck', 'Where does a case spend the most time waiting?'],
  error: ['Trace a mistake', 'What happened the last time something went wrong?'],
  measure: ['Check the baseline', 'How do you measure that today?'],
};
export function bindLeads(C) {
  const q = $('#q', C.main);
  if (!q) return;
  q.closest('.compose').insertAdjacentHTML('beforebegin', `<div class="eng-leads"><small>Try a question · edit before asking</small>
    ${Object.entries(leads).map(([id, [label]]) => `<button data-lead="${id}">${label}</button>`).join('')}</div>`);
  $$('[data-lead]', C.main).forEach(el => el.onclick = () => {
    if (q.disabled || C.busy) return;
    const text = leads[el.dataset.lead][1];
    if (q.value.trim() && !Object.values(leads).some(([, v]) => v === q.value)) {
      C.toast('Your question is still here. Clear it to try a suggestion.'); q.focus(); return;
    }
    q.value = text; q.dispatchEvent(new Event('input', { bubbles: true })); q.focus();
  });
}
