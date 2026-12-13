// The three interactive tabs on the articles page. All examples are made up.
(function () {
  var root = document.getElementById('play'); if (!root) return;
  var $ = function (s, el) { return (el || root).querySelector(s); }, $$ = function (s, el) { return [].slice.call((el || root).querySelectorAll(s)); };
  var sent = {};
  function track(name, data) { if (window.posthog) window.posthog.capture(name, data || {}); }
  function once(name, data) { if (!sent[name]) { sent[name] = 1; track(name, data); } }
  function make(tag, text, parent) { var e = document.createElement(tag); e.textContent = text; if (parent) parent.appendChild(e); return e; }

  // tabs
  var tabs = $$('[role=tab]');
  function open(i, focus) {
    tabs.forEach(function (t, j) { var on = i === j; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; document.getElementById(t.getAttribute('aria-controls')).hidden = !on; });
    if (focus) tabs[i].focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { open(i); track('play_tab', { tab: t.getAttribute('aria-controls') }); });
    t.addEventListener('keydown', function (e) { var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) open((i + d + tabs.length) % tabs.length, true); });
  });

  // 1. What is your week made of?
  var W = {
    'Finance': [['Add up invoice lines','rule'],['Read supplier PDFs','ai'],['Approve payments','person'],['Match purchase order numbers','rule'],['Explain a variance in plain words','ai'],['Accept an exception','person'],['Chase overdue dates','rule']],
    'People and HR': [['Work out leave balances','rule'],['Pull details from starter forms','ai'],['Decide who gets hired','person'],['Send probation reminders','rule'],['Answer policy questions from the handbook','ai'],['Handle a grievance','person']],
    'Customer service': [['Send order updates','rule'],['Sort incoming emails','ai'],['Calm an upset customer','person'],['Apply the refund limit','rule'],['Draft replies to common questions','ai'],['Grant a goodwill exception','person']],
    'Operations': [['Reorder at the stock threshold','rule'],['Read handwritten job notes','ai'],['Sign off a safety issue','person'],['Check a delivery against the order','rule'],['Summarise the incident reports','ai'],['Choose a new supplier','person']]
  };
  var chips = $('.jobs'), roles = $('.roles'), donut = $('.donut');
  function draw() {
    var n = { rule: 0, ai: 0, person: 0 }, all = 0;
    $$('.on', chips).forEach(function (b) { n[b.dataset.k]++; all++; });
    var r = all ? n.rule / all * 100 : 0, a = all ? r + n.ai / all * 100 : 0;
    donut.style.background = all ? 'conic-gradient(#14907F 0 ' + r + '%,#8B5CC7 ' + r + '% ' + a + '%,#D98A2B ' + a + '% 100%)' : '#24395F';
    $('.count').textContent = all;
    ['rule', 'ai', 'person'].forEach(function (k) { $('.n-' + k).textContent = n[k]; });
    $('.verdict').textContent = !all ? 'Tap a job to start.' : n.rule >= n.ai && n.rule >= n.person ? 'Start with the rules. They are the easiest to hand over and to check.' : n.ai > n.person ? 'AI can help here, as long as it shows where each answer came from.' : 'Much of this needs you. Let the rest bring you the evidence.';
    if (all >= 3) once('week_used');
  }
  function role(name) {
    $$('button', roles).forEach(function (b) { b.setAttribute('aria-pressed', b.textContent === name); });
    chips.textContent = '';
    W[name].forEach(function (t) {
      var b = make('button', t[0], chips); b.type = 'button'; b.className = t[1]; b.dataset.k = t[1]; b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', function () { b.setAttribute('aria-pressed', b.classList.toggle('on')); draw(); });
    });
    draw();
  }
  Object.keys(W).forEach(function (n) { var b = make('button', n, roles); b.type = 'button'; b.addEventListener('click', function () { role(n); }); });
  role('Finance');

  // 2. Follow one request
  var F = [
    { n: 'A supplier invoice', t: 'Invoice', s: 'After-hours call-out', ask: 'The contract says 180. The invoice says:', d: ['Finds the charge and the contract clause, and shows both.', 'Compares the charge with the agreed rate.', 'Queries it or accepts it.'],
      v: [['180', '180', 'Matches the contract. It joins the list waiting for payment approval.', '#0F6E63'], ['240', '240', 'Flagged: 60 over the agreed rate. Query it, or accept a different rate for that night?', '#9A5200'], ['No rate shown', '?', 'No rate found. It says so, and a person looks. It does not guess.', '#C2500A']] },
    { n: 'A new starter', t: 'Starter form', s: 'Joining next Monday', ask: 'The form arrives:', d: ['Picks out the details from the form, however it was filled in.', 'Checks every required field and signature is there.', 'Approves their system access.'],
      v: [['Complete', 'Complete', 'Everything is there. The access request goes to the manager to approve.', '#0F6E63'], ['Signature missing', 'Unsigned', 'Stopped: no signature. It goes back with the exact gap named.', '#9A5200'], ['Start date unclear', 'Date?', 'It cannot tell the start date. It says so, and a person confirms it.', '#C2500A']] },
    { n: 'A customer refund', t: 'Customer email', s: 'My order arrived damaged', ask: 'The refund asked for is:', d: ['Works out what happened and what the customer wants.', 'Checks the amount against the refund limit.', 'Owns anything outside the policy.'],
      v: [['Within the limit', 'Within', 'Within policy. It is queued for the usual approval.', '#0F6E63'], ['Over the limit', 'Over', 'Over the limit. A person decides, with the email and order in front of them.', '#9A5200'], ['Story does not add up', '?', 'The email and the order record disagree. It shows both and asks a person.', '#C2500A']] }
  ];
  var flows = $('.flows'), pick = $('.options'), out = $('.outcome'), stations = $$('.st'), timers = [], flow = 0;
  function run(k, now) {
    var v = F[flow].v[k];
    timers.forEach(clearTimeout); timers = [];
    $$('button', pick).forEach(function (b, j) { b.setAttribute('aria-pressed', j === k); });
    $('.amt').textContent = v[1]; $('.amt').className = 'amt' + (k ? ' bad' : '');
    stations.forEach(function (s) { s.classList.remove('on', 'done'); });
    function end() { out.textContent = v[2]; out.style.borderColor = v[3]; }
    if (now) { stations[0].classList.add('done'); stations[1].classList.add('done'); stations[2].classList.add('on'); end(); return; }
    out.textContent = 'Working through it…'; out.style.borderColor = '#D5DBE4';
    stations.forEach(function (s, j) { timers.push(setTimeout(function () { if (j) stations[j - 1].classList.replace('on', 'done'); s.classList.add('on'); }, j * 800)); });
    timers.push(setTimeout(end, 2200));
  }
  function choose(i, user) {
    flow = i; var x = F[i];
    $$('button', flows).forEach(function (b, j) { b.setAttribute('aria-pressed', j === i); });
    $('.doc h3').textContent = x.t; $('.doc .sub').textContent = x.s; $('.ask').textContent = x.ask;
    $$('.st .what').forEach(function (p, j) { p.textContent = x.d[j]; });
    pick.textContent = '';
    x.v.forEach(function (v, k) { var b = make('button', v[0], pick); b.type = 'button'; b.addEventListener('click', function () { run(k); once('follow_used'); }); });
    run(1, !user);
  }
  F.forEach(function (x, i) { var b = make('button', x.n, flows); b.type = 'button'; b.addEventListener('click', function () { choose(i, true); once('follow_used'); }); });
  choose(0);

  // 3. Sort the work
  var T = [['Add up timesheet hours','rule','Same entries, same total.'],['Work out what a customer is complaining about','ai','People write in their own words.'],['Decide who gets hired','person','Someone must answer for that choice.'],['Reorder stock when it falls below a set level','rule','A clear threshold needs no judgement.'],['Find the renewal date in a long contract','ai','It can search messy text. Make it show the page.'],['Approve a refund outside the policy','person','An exception needs an owner.'],['Send a reminder three days before a due date','rule','A date and a timer are enough.'],['Sort incoming emails by what they are about','ai','Wording varies, and mistakes are easy to spot.'],['Release the pay run','person','Money leaves. Someone signs for it.']];
  var NAME = { rule: 'a rule', ai: 'AI', person: 'a person' }, i = 0, score = 0, busy = false, slip = $('.slip'), bins = $$('.bin'), msg = $('.msg'), again = $('.again');
  function show() { $('.slip .num').textContent = 'Task ' + (i + 1) + ' of ' + T.length; $('.task').textContent = T[i][0]; }
  bins.forEach(function (b) {
    b.addEventListener('click', function () {
      if (busy || i >= T.length) return; busy = true;
      var a = T[i][1], t = bins.filter(function (x) { return x.dataset.a === a; })[0], ok = b.dataset.a === a; if (ok) score++;
      var r = t.getBoundingClientRect(), q = slip.getBoundingClientRect();
      slip.style.transform = 'translate(' + (r.left + r.width / 2 - q.left - q.width / 2) + 'px,' + (r.top - q.top) + 'px) scale(.12) rotate(12deg)'; slip.style.opacity = 0;
      msg.textContent = (ok ? 'Right. ' : 'That one goes to ' + NAME[a] + '. ') + T[i][2];
      once('sort_start');
      setTimeout(function () { t.classList.add('hit'); var c = t.querySelector('i'); c.textContent = +c.textContent + 1; }, 380);
      setTimeout(function () {
        t.classList.remove('hit'); i++; slip.style.transition = 'none'; slip.style.transform = 'translateY(-30px)';
        if (i < T.length) show();
        else { $('.slip .num').textContent = 'Desk cleared'; $('.task').textContent = 'You sorted ' + score + ' of ' + T.length + ' correctly.'; again.hidden = false; track('sort_done', { score: score }); }
        void slip.offsetWidth; slip.style.transition = ''; slip.style.transform = ''; slip.style.opacity = 1; busy = false;
      }, 900);
    });
  });
  again.addEventListener('click', function () { i = 0; score = 0; msg.textContent = ''; again.hidden = true; bins.forEach(function (b) { b.querySelector('i').textContent = 0; }); show(); });
  show();
  open(0);
  root.hidden = false;
})();
