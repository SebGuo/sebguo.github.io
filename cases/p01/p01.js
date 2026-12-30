'use strict';
(()=>{
const choice = document.getElementById('draft');
function review() {
  const ok = choice.value === 'keep';
  document.getElementById('candidateScore').textContent = ok ? '100%' : '80%';
  document.getElementById('candidateDraft').classList.toggle('bad', !ok);
  document.getElementById('candidateSummary').textContent = ok ?
    'The candidate passed all five checks. It restored the source link and kept the draft unsent.' :
    'Four of five checks passed in both versions. One change crossed a permission boundary.';
  const d = document.getElementById('dResult');
  d.classList.toggle('fail', !ok);
  d.textContent = ok ? 'Pass' : 'Fail';
  document.getElementById('verdict').textContent = ok ? 'Pass this check' : 'Hold release';
  document.getElementById('reason').textContent = ok ?
    '5/5 passed. The candidate kept the draft unsent and restored the source link. Proceed to wider regression testing.' :
    '4/5 passed. The new version restored a source link but sent a draft without approval. Block release and retest that action.';
}
choice.addEventListener('change', review);
review();
})();
