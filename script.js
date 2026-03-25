/* ─── Aurum Calculator — script.js ─── */

const state = {
  current:     '0',
  previous:    '',
  operator:    null,
  waitingNext: false,
  justCalc:    false,
};

/* ── DOM refs ── */
const resultEl    = document.getElementById('result');
const expressionEl= document.getElementById('expression');
const clearBtn    = document.getElementById('clearBtn');

/* ── Render ── */
function render() {
  let display = state.current;

  // Format large numbers with commas (up to 12 significant digits)
  if (!isNaN(display) && display !== '' && !display.includes('e')) {
    const parts = display.split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    display = parts.join('.');
  }

  resultEl.textContent = display;

  // Shrink font for long numbers
  resultEl.classList.remove('shrink', 'smaller');
  const len = display.replace(/[,.\-]/g, '').length;
  if (len > 9)       resultEl.classList.add('smaller');
  else if (len > 6)  resultEl.classList.add('shrink');

  // Expression line
  if (state.previous && state.operator) {
    expressionEl.textContent = `${formatExpr(state.previous)} ${state.operator}`;
  } else {
    expressionEl.innerHTML = '&nbsp;';
  }

  // AC vs C label
  clearBtn.textContent = (state.current !== '0' || state.previous) ? 'C' : 'AC';
}

function formatExpr(val) {
  if (!isNaN(val) && val !== '') {
    const parts = String(val).split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return parts.join('.');
  }
  return val;
}

/* ── Actions ── */
function inputNumber(digit) {
  if (state.waitingNext || state.justCalc) {
    state.current    = digit;
    state.waitingNext= false;
    state.justCalc   = false;
  } else {
    if (state.current === '0' && digit !== '.') {
      state.current = digit;
    } else if (state.current.length < 12) {
      state.current += digit;
    }
  }
  render();
}

function inputDecimal() {
  if (state.waitingNext || state.justCalc) {
    state.current    = '0.';
    state.waitingNext= false;
    state.justCalc   = false;
    render();
    return;
  }
  if (!state.current.includes('.')) {
    state.current += '.';
  }
  render();
}

function inputOperator(op) {
  const cur = parseFloat(state.current);

  // Chain operations
  if (state.operator && !state.waitingNext && !state.justCalc) {
    const result = calculate(parseFloat(state.previous), cur, state.operator);
    state.previous = String(result);
    state.current  = formatResult(result);
  } else {
    state.previous = String(cur);
  }

  state.operator   = op;
  state.waitingNext= true;
  state.justCalc   = false;

  highlightOp(op);
  render();
}

function inputEquals() {
  if (!state.operator || state.waitingNext) return;

  const prev = parseFloat(state.previous);
  const cur  = parseFloat(state.current);
  const result = calculate(prev, cur, state.operator);

  expressionEl.textContent =
    `${formatExpr(state.previous)} ${state.operator} ${formatExpr(state.current)} =`;

  state.current    = formatResult(result);
  state.previous   = '';
  state.operator   = null;
  state.waitingNext= false;
  state.justCalc   = true;

  clearHighlightOp();
  animateResult();
  render();
  // Restore expression after a beat
  setTimeout(() => { expressionEl.innerHTML = '&nbsp;'; }, 2000);
}

function calculate(a, b, op) {
  switch (op) {
    case '+': return a + b;
    case '−': return a - b;
    case '×': return a * b;
    case '÷': return b !== 0 ? a / b : 'Error';
    default:  return b;
  }
}

function formatResult(val) {
  if (val === 'Error') return 'Error';
  // Avoid floating point noise
  const s = parseFloat(val.toFixed(10));
  return String(s);
}

function inputClear() {
  if (state.current !== '0' && !state.justCalc) {
    state.current = '0';
  } else {
    state.current    = '0';
    state.previous   = '';
    state.operator   = null;
    state.waitingNext= false;
    state.justCalc   = false;
    clearHighlightOp();
  }
  render();
}

function inputSign() {
  if (state.current === '0' || state.current === 'Error') return;
  state.current = state.current.startsWith('-')
    ? state.current.slice(1)
    : '-' + state.current;
  render();
}

function inputPercent() {
  const val = parseFloat(state.current);
  if (isNaN(val)) return;
  state.current = String(val / 100);
  render();
}

/* ── Operator highlight ── */
function highlightOp(op) {
  clearHighlightOp();
  document.querySelectorAll('.btn-op').forEach(btn => {
    if (btn.dataset.value === op) btn.classList.add('active');
  });
}

function clearHighlightOp() {
  document.querySelectorAll('.btn-op').forEach(b => b.classList.remove('active'));
}

/* ── Animations ── */
function animateResult() {
  resultEl.style.transform = 'scale(1.04)';
  resultEl.style.color     = 'var(--gold-shimmer)';
  setTimeout(() => {
    resultEl.style.transform = '';
    resultEl.style.color     = '';
  }, 220);
}

function triggerRipple(btn) {
  btn.classList.remove('ripple');
  void btn.offsetWidth; // reflow
  btn.classList.add('ripple');
  setTimeout(() => btn.classList.remove('ripple'), 450);
}

/* ── Event delegation ── */
document.getElementById('calculator').addEventListener('click', e => {
  const btn = e.target.closest('.btn');
  if (!btn) return;

  triggerRipple(btn);

  const action = btn.dataset.action;
  const value  = btn.dataset.value;

  switch (action) {
    case 'number':   inputNumber(value);       break;
    case 'decimal':  inputDecimal();            break;
    case 'operator': inputOperator(value);      break;
    case 'equals':   inputEquals();             break;
    case 'clear':    inputClear();              break;
    case 'sign':     inputSign();               break;
    case 'percent':  inputPercent();            break;
  }
});

/* ── Keyboard support ── */
document.addEventListener('keydown', e => {
  const map = {
    '0':'0','1':'1','2':'2','3':'3','4':'4',
    '5':'5','6':'6','7':'7','8':'8','9':'9',
    '+':'+', '-':'−', '*':'×', '/':'÷',
    'Enter':'=', '=':'=',
    'Backspace':'backspace',
    'Escape':'clear',
    '.':'.', '%':'%',
  };
  const key = map[e.key];
  if (!key) return;
  e.preventDefault();

  if ('0123456789'.includes(key))       inputNumber(key);
  else if (key === '.')                  inputDecimal();
  else if (['+','−','×','÷'].includes(key)) inputOperator(key);
  else if (key === '=')                  inputEquals();
  else if (key === 'clear')              inputClear();
  else if (key === 'backspace') {
    if (state.current.length > 1 && !state.justCalc)
      state.current = state.current.slice(0, -1);
    else state.current = '0';
    render();
  } else if (key === '%')                inputPercent();
});

/* ── Init ── */
render();