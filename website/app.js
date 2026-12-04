'use strict';
const $=id=>document.getElementById(id);
const key='clear-step-cbt-v1';
const fresh=()=>({plans:{},states:[],sessions:[],thoughts:[],distractions:[],starts:[]});
let data=fresh();
try{const raw=JSON.parse(localStorage.getItem(key)||'null'); if(raw&&typeof raw==='object'){data={...fresh(),...raw}; for(const n of ['states','sessions','thoughts','distractions'])if(!Array.isArray(data[n]))data[n]=[]; if(!data.plans||typeof data.plans!=='object')data.plans={};}}catch(e){}
const normalizeStarts = value => Array.isArray(value)
  ? value.map(ClearStepStart.normalize).filter(Boolean)
  : [];
data.starts = normalizeStarts(data.starts);
data.guideDraft = ClearStepStart.normalizeDraft(data.guideDraft);
const {normalizeCurrentTask, estimateMinutes} = ClearStepBackup;
if (data.currentTask) data.currentTask = normalizeCurrentTask(data.currentTask);
function readLocal() {
  const value = localStorage.getItem(key);
  try {
    const raw = JSON.parse(value || 'null');
    return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : null;
  } catch { return null; }
}
const dayKey=(date=new Date())=>[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
const now=()=>new Date().toISOString();
const today=()=>dayKey();
const uid=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);
let noticeHandle;
function notify(message) {
  const notice = $('notice');
  const entering = notice.hidden;
  notice.textContent = message;
  notice.hidden = false;
  if (entering) motion.swap(null, notice, { channel: 'notice', y: 7, time: motion.milliseconds.feedback });
  clearTimeout(noticeHandle);
  noticeHandle = setTimeout(() => {
    motion.exit(notice, { channel: 'notice', y: 7 });
    motion.stop(notice);
    notice.hidden = true;
  }, 4300);
}
function persist({ clear = false, updateTask } = {}) {
  try {
    const stored = clear ? null : readLocal();
    if (stored) {
      data.starts = normalizeStarts(stored.starts);
      data.guideDraft = ClearStepStart.normalizeDraft(stored.guideDraft);
    }
    const task = normalizeCurrentTask((stored || data).currentTask);
    const next = updateTask ? updateTask(task) : task;
    const payload = {...data};
    if (next || (!clear && (updateTask || Object.hasOwn(stored || data, 'currentTask')))) payload.currentTask = next;
    else delete payload.currentTask;
    localStorage.setItem(key, JSON.stringify(payload));
    if (Object.hasOwn(payload, 'currentTask')) data.currentTask = next;
    else delete data.currentTask;
    return true;
  } catch {
    notify('本机存储不可用，本次更改可能无法保留。');
    return false;
  }
}
function saved(message){if(persist()){notify(message);}}
function el(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;}
function saveCurrentTask(update) {
  try {
    const stored = readLocal() || data;
    const next = update(normalizeCurrentTask(stored.currentTask));
    const payload = {...stored};
    payload.currentTask = next;
    localStorage.setItem(key, JSON.stringify(payload));
    data.currentTask = next;
    renderCurrentTask();
    return true;
  } catch {
    notify('未能记下任务停点。请保留这个页面并重试。');
    return false;
  }
}
function taskCue(name, {progress = '', next = ''} = {}, previous = null) {
  return {version: 1, id: previous?.id || uid(), at: now(), name, progress, next};
}
function renderCurrentTask() {
  const task = data.currentTask;
  $('currentTaskCard').hidden = !task || !$('startTraining').hidden;
  $('homeRecovery').hidden = $('currentTaskCard').hidden && $('guideResume').hidden;
  $('currentTaskName').textContent = task?.name || '';
  $('currentTaskProgress').textContent = task?.progress ? '已做到：' + task.progress : '';
  $('currentTaskProgress').hidden = !task?.progress;
  $('currentTaskNext').textContent = task?.next ? '下一步：' + task.next : '';
  $('currentTaskNext').hidden = !task?.next;
  const preview = $('taskPreview');
  preview.replaceChildren();
  const plan = data.plans[today()];
  if (!task) preview.textContent = plan ? '今日目标：' + plan.goal : '可以在下方写本轮任务。';
  else {
    preview.append(el('b', task.name));
    if (task.progress) preview.append(el('p', '已做到：' + task.progress));
    preview.append(el('p', task.next ? '下一步：' + task.next : '先找到刚才停的位置，再做紧挨着的一点。'));
  }
  $('clearTaskCue').hidden = !task;
}
// A guide result and its progress commit together.
function writeGuide(draft, record, expected, remove = false) {
  try {
    const stored = readLocal() || data;
    const current = ClearStepStart.normalizeDraft(stored.guideDraft);
    if (draft !== undefined && JSON.stringify(current) !== JSON.stringify(ClearStepStart.normalizeDraft(expected))) {
      data.guideDraft = current;
      data.starts = normalizeStarts(stored.starts);
      showGuide(null, true);
      notify('这个练习已在另一个页面更新。可以继续最新进度。');
      return false;
    }
    const starts = normalizeStarts(stored.starts);
    const next = { ...fresh(), ...stored, starts };
    if (record) {
      const index = starts.findIndex(item => item.id === record.id);
      if (remove) { if (index >= 0) starts.splice(index, 1); }
      else if (index >= 0) starts[index] = record;
      else starts.push(record);
    }
    if (draft !== undefined) next.guideDraft = draft;
    const removedDraft = remove && current?.report?.id === record.id;
    if (removedDraft) next.guideDraft = null;
    localStorage.setItem(key, JSON.stringify(next));
    data.starts = starts;
    data.guideDraft = ClearStepStart.normalizeDraft(next.guideDraft);
    if (record) reviewDirty = true;
    if (removedDraft) showGuide(null);
    return true;
  } catch {
    notify('未能保存在本机。请保留此页面并再试一次。');
    return false;
  }
}

const views = ['thought', 'review', 'today', 'focus', 'learn'];
const nav = $('nav');
const toolsMenu = $('extraNav');
const toolAnchor = toolsMenu.querySelector('summary');
const navMarker = nav.querySelector('.nav-marker');
let activeView;
let reviewDirty = true;
let reviewDay;

function placeNav(before) {
  const selected = nav.querySelector('#nav > button[aria-current]');
  motion.track(navMarker, selected || toolAnchor, before);
  nav.classList.add('has-marker');
}
function go(view, { focus = false, navigation = 'push', previousView } = {}) {
  if (!views.includes(view)) view = 'thought';
  const previous = activeView;
  const changed = previous && previous !== view;
  const before = changed ? navMarker.getBoundingClientRect() : null;
  const previousNode = previous === 'review' && $('history').children.length > 32
    ? $('review').querySelector('.page-intro') : $(previous);
  const outgoingView = changed ? (previousView || motion.capture(previousNode)) : null;
  if (changed) {
    dismissConfirmation();
    motion.clear({ keepExit: 'route' });
  }
  activeView = view;
  document.querySelectorAll('.view').forEach(section => section.classList.toggle('active', section.id === view));
  nav.querySelectorAll('button').forEach(button => {
    if (button.dataset.view === view) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  toolsMenu.classList.toggle('tool-active', !nav.querySelector('#nav > button[aria-current]'));
  setTools(false);
  if (view === 'review' && (reviewDirty || reviewDay !== today())) renderReview();
  if (view === 'focus') {
    showPlan(false);
    if (timerBusy()) $('focusOptions').open = true;
  }
  if (navigation === 'push' && location.hash !== '#' + view) history.pushState(null, '', '#' + view);
  if (navigation === 'replace' && location.hash !== '#' + view) history.replaceState(null, '', '#' + view);
  if (changed || navigation === 'replace') window.scrollTo({ top: 0, behavior: 'instant' });
  if (focus) {
    const heading = $(view).querySelector('h1:not([hidden] h1)');
    if (heading) {
      heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
    }
  }
  placeNav(before);
  if (changed) {
    const offset = Math.sign(views.indexOf(view) - views.indexOf(previous));
    motion.swap(outgoingView, $(view), { channel: 'route', x: offset * 13, y: 0, time: motion.milliseconds.route });
  }
}
document.querySelectorAll('[data-view]').forEach(button => button.addEventListener('click', () => {
  if (button.dataset.view === 'focus') $('focusOptions').open = true;
  go(button.dataset.view, { focus: !button.matches('#nav > button') });
}));
const menuContents = toolsMenu.querySelector('.nav-more');
function setTools(open) {
  if (toolsMenu.open === open) return;
  const previous = open ? null : motion.capture(menuContents);
  toolsMenu.open = open;
  if (open) motion.swap(null, menuContents, { channel: 'tools', y: -7, time: motion.milliseconds.feedback });
  else {
    motion.stop(menuContents);
    motion.depart(previous, { channel: 'tools', y: -7 });
  }
}
toolAnchor.addEventListener('click', event => {
  event.preventDefault();
  setTools(!toolsMenu.open);
});
document.addEventListener('pointerdown', event => {
  if (toolsMenu.open && !toolsMenu.contains(event.target)) setTools(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && toolsMenu.open && !$('confirmAction').open) {
    setTools(false);
    toolAnchor.focus();
  }
});
function followHistory() {
  const view = location.hash.slice(1) || 'thought';
  if (view !== activeView) go(view, { focus: true, navigation: 'history' });
}
addEventListener('popstate', followHistory);
addEventListener('hashchange', followHistory);
addEventListener('resize', () => placeNav());
document.querySelector('.brand').addEventListener('click', event => {
  event.preventDefault();
  go('thought', { focus: true });
});

const confirmation = $('confirmAction');
let confirmCallback;
function dismissConfirmation() {
  confirmCallback = null;
  if (confirmation.open) confirmation.close();
}
function confirmAction(message, label, callback, danger = false) {
  if (!confirmation.showModal) {
    if (window.confirm(message)) callback();
    return;
  }
  if (confirmation.open) return;
  $('confirmMessage').textContent = message;
  $('confirmAccept').textContent = label;
  $('confirmAccept').className = danger ? 'danger' : 'primary';
  confirmCallback = callback;
  confirmation.showModal();
}
confirmation.querySelector('form').addEventListener('submit', event => {
  event.preventDefault();
  const callback = event.submitter?.value === 'accept' ? confirmCallback : null;
  dismissConfirmation();
  callback?.();
});
confirmation.addEventListener('cancel', event => {
  event.preventDefault();
  dismissConfirmation();
});
confirmation.addEventListener('click', event => {
  if (event.target !== confirmation) return;
  const bounds = confirmation.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) {
    dismissConfirmation();
  }
});

const val=id=>$(id).value.trim();
function showPlan(fill = true) {
  const plan = data.plans[today()];
  if (fill) ['goal', 'step', 'measure'].forEach(id => $(id).value = plan?.[id] || '');
  $('savedPlan').hidden = !plan;
  $('savedPlan').textContent = plan ? '今日已保存：' + plan.step + (plan.measure ? ' · 验证：' + plan.measure : '') : '';
  if (!$('focusTask').value) $('focusTask').value = data.currentTask?.name || (!Object.hasOwn(data, 'currentTask') ? plan?.step : '') || '';
  renderCurrentTask();
}
$('fillExample').addEventListener('click',()=>{$('goal').value='把需要寄出的包裹准备好';$('step').value='找一只合适的盒子，先装好一件要寄的东西';$('measure').value='东西放好，收件地址已核对';});
$('planForm').addEventListener('submit', event => {
  event.preventDefault();
  const name = val('goal');
  const next = val('step');
  if (!name || !next) {
    notify('请先写下任务和一个可以立即开始的动作。');
    $(name ? 'step' : 'goal').focus();
    return;
  }
  const previous = data.plans;
  data.plans = {...data.plans, [today()]: {goal: name, step: next, measure: val('measure'), at: now()}};
  if (!persist({updateTask: current => current?.name === name ? taskCue(name, {...current, next}, current) : taskCue(name, {next})})) {
    data.plans = previous;
    return;
  }
  notify('已记下当前任务和下一步。');
  showPlan(false);
  motion.reveal($('savedPlan'));
  openFocus(name, 5);
});
function fillTaskCue() {
  const task = data.currentTask;
  $('taskCueName').value = task?.name || val('focusTask');
  $('taskCueProgress').value = task?.progress || '';
  $('taskCueNext').value = task?.next || '';
}
$('taskEdit').addEventListener('toggle', () => { if ($('taskEdit').open) fillTaskCue(); });
$('taskCueForm').addEventListener('submit', event => {
  event.preventDefault();
  const name = val('taskCueName');
  if (!name) { $('taskCueName').focus(); return; }
  if (saveCurrentTask(previous => taskCue(name, {progress: val('taskCueProgress'), next: val('taskCueNext')}, previous?.name === name ? previous : null))) {
    if (!timerBusy()) { $('focusTask').value = name; storeTimer(); }
    $('taskEdit').querySelector('summary').focus({preventScroll: true});
    $('taskEdit').open = false;
    notify('任务停点已记在本机。');
  }
});
$('clearTaskCue').onclick = () => confirmAction('结束当前任务？已保存的练习记录会保留。', '结束当前任务', () => {
  if (saveCurrentTask(() => null)) {
    if (!timerBusy()) { $('focusTask').value = ''; storeTimer(); }
    $('taskEdit').querySelector('summary').focus({preventScroll: true});
    $('taskEdit').open = false;
    notify('已结束当前任务。');
  }
});
function resumeCurrentTask() {
  if (data.currentTask && !timerBusy()) {
    const task = data.currentTask.name;
    if ($('focusTask').value !== task) $('estimateMinutes').value = '';
    $('focusTask').value = task;
    if (mode === 'rest') setTime(300);
    else storeTimer();
  }
  $('focusOptions').open = timerBusy();
  go('focus', {focus: true});
}
$('resumeCurrentTask').onclick = resumeCurrentTask;
$('planSuggestions').querySelectorAll('button').forEach(b=>b.onclick=()=>{$('step').value=b.dataset.plan;});
function sliders(){for(const [id,out] of [['energy','energyOut'],['stress','stressOut'],['emotion','emotionOut'],['emotionAfter','afterOut']]){$(out).textContent=$(id).value+' / 10';}$('stateTip').querySelector('p').textContent=Number($('energy').value)<=3?'能量偏低，先照顾饮食、休息与身体感受。可以从一个很轻的小动作开始。':Number($('stress').value)>=7?'如果压力偏高，先暂停几分钟，试试思维练习，再决定下一步。':'无须等到状态完美才开始。试试一个轻量任务。';}
['energy','stress','emotion','emotionAfter'].forEach(id=>$(id).addEventListener('input',sliders));
const lastState=data.states.filter(x=>x.day===today()).at(-1);if(lastState){$('energy').value=lastState.energy;$('stress').value=lastState.stress;}sliders();
$('saveState').addEventListener('click',()=>{data.states.push({id:uid(),at:now(),day:today(),energy:Number($('energy').value),stress:Number($('stress').value)});reviewDirty=true;saved('已记录此刻状态。');});
let linkedThoughtId = null;
let lastTimerMode;
let mode = 'focus', duration = 600, left = 600, deadline = 0, running = false, tickId = null, pending = null;
const timerKey = 'qingxing-focus-v1';
let focusSegment = null;
const timerBusy = () => running || !!pending || (mode === 'focus' && !!focusSegment);
const validEstimate = () => estimateMinutes(Number($('estimateMinutes').value));
function timeComparison(estimate, seconds) {
  const elapsedSeconds = Math.round(seconds);
  const minutes = Math.floor(elapsedSeconds / 60);
  const remainder = elapsedSeconds % 60;
  const elapsed = [minutes ? minutes + ' 分' : '', remainder ? remainder + ' 秒' : ''].filter(Boolean).join(' ');
  return '预估 ' + estimate + ' 分钟 · 本段计时 ' + (elapsed || '0 秒');
}
function showEstimateResult() {
  $('estimateResult').hidden = !pending?.estimateMinutes;
  $('estimateResult').textContent = pending?.estimateMinutes ? timeComparison(pending.estimateMinutes, pending.seconds) : '';
}

function storeTimer() {
  try {
    localStorage.setItem(timerKey, JSON.stringify({
      version: 1, mode, duration, left, deadline: running ? deadline : 0, pending, linkedThoughtId,
      task: $('focusTask').value, result: pending ? $('sessionResult').value : '',
      focusSegment, estimate: $('estimateMinutes').value
    }));
  } catch {
    notify('计时进度暂时无法保存在本机。');
  }
}
function restoreTimer() {
  try {
    const saved = JSON.parse(localStorage.getItem(timerKey) || 'null');
    if (!saved || saved.version !== 1 || !['focus', 'rest'].includes(saved.mode) ||
        ![120, 300, 600, 900, 1500].includes(saved.duration) || !Number.isFinite(saved.left) ||
        saved.left < 0 || saved.left > saved.duration || !Number.isFinite(saved.deadline)) return;
    mode = saved.mode;
    duration = saved.duration;
    left = saved.left;
    linkedThoughtId = typeof saved.linkedThoughtId === 'string' ? saved.linkedThoughtId : null;
    if (typeof saved.task === 'string') $('focusTask').value = saved.task.slice(0, 160);
    if (typeof saved.estimate === 'string') $('estimateMinutes').value = saved.estimate.slice(0, 6);
    if ($('estimateMinutes').value) $('estimatePanel').open = true;
    if (mode === 'focus' && (saved.deadline > 0 || left < duration || saved.focusSegment)) {
      const segment = saved.focusSegment;
      focusSegment = {
        task: typeof segment?.task === 'string' ? segment.task.slice(0, 160) : val('focusTask'),
        taskId: typeof segment?.taskId === 'string' ? segment.taskId : null,
        estimateMinutes: estimateMinutes(segment?.estimateMinutes)
      };
      if (focusSegment.task) $('focusTask').value = focusSegment.task;
    }
    const item = saved.pending;
    if (mode === 'focus' && item && typeof item.id === 'string' && typeof item.at === 'string' &&
        typeof item.day === 'string' && typeof item.task === 'string' && Number.isFinite(item.seconds) &&
        item.seconds > 0 && item.seconds <= duration) {
      if (!data.sessions.some(session => session.id === item.id)) {
        pending = item;
        $('sessionResult').value = typeof saved.result === 'string' ? saved.result.slice(0, 200) : '';
        $('sessionReflection').hidden = false;
        showEstimateResult();
      } else setTime(duration, mode);
    } else if (saved.deadline > 0) {
      left = Math.max(0, Math.min(duration, (saved.deadline - Date.now()) / 1000));
      if (left > 0) {
        deadline = Date.now() + left * 1000;
        running = true;
        tickId = setInterval(tick, 200);
      } else if (mode === 'focus') finish(false);
      else storeTimer();
    }
  } catch {}
}
$('focusTask').addEventListener('input', storeTimer);
$('sessionResult').addEventListener('input', storeTimer);
$('estimateMinutes').addEventListener('input', storeTimer);
function setTime(sec, newMode = 'focus') {
  const reflection = $('sessionReflection');
  const restoreFocus = reflection.contains(document.activeElement);
  motion.exit(reflection, { channel: 'reflection', y: -7 });
  motion.stop(reflection);
  stop();
  mode = newMode;
  duration = sec;
  left = sec;
  pending = null;
  focusSegment = null;
  reflection.hidden = true;
  showEstimateResult();
  draw();
  togglePicks();
  if (restoreFocus) $('startTimer').focus({ preventScroll: true });
  storeTimer();
}
function stop(){running=false;clearInterval(tickId);tickId=null;}
function draw() {
  const seconds = Math.max(0, Math.ceil(left));
  const reading = String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');
  const ring = String(672.3 * (1 - seconds / duration));
  const phase = running ? (mode === 'rest' ? '休息中' : '专注中') : seconds === 0 ? '已结束' : seconds === duration ? '尚未开始' : '已暂停';
  const update = {
    clock: reading,
    clockLabel: mode === 'rest' ? '活动休息' : '专注时间',
    timerMode: phase,
    startTimer: running ? '暂停' : seconds === duration ? (mode === 'rest' ? '开始休息' : '开始专注') : seconds > 0 ? '继续' : '重新开始',
    clockHint: mode === 'rest' ? '离开屏幕，放松一下' : running ? '只处理当前的这一步' : '不需要完美，只需要开始'
  };
  for (const [id, text] of Object.entries(update)) {
    if ($(id).textContent !== text) $(id).textContent = text;
  }
  if (lastTimerMode && phase !== lastTimerMode) motion.reveal($('timerMode'), { y: 3 });
  lastTimerMode = phase;
  $('timerMode').hidden = phase === '尚未开始';
  if ($('progress').getAttribute('stroke-dashoffset') !== ring) $('progress').setAttribute('stroke-dashoffset', ring);
  $('endTimer').disabled = mode === 'rest' || (seconds === duration && !running) || !!pending;
  $('resetTimer').disabled = !!pending;
  $('focusTask').disabled = mode === 'focus' && timerBusy();
  $('estimateMinutes').disabled = mode === 'focus' && timerBusy();
}
function togglePicks() {
  document.querySelectorAll('[data-mins]').forEach(button => {
    const selected = mode === 'focus' && Number(button.dataset.mins) * 60 === duration;
    button.classList.toggle('selected', selected);
    button.setAttribute('aria-pressed', String(selected));
    button.disabled = running || !!pending;
  });
}
function tick() {
  if (!running) return;
  left = Math.max(0, (deadline - Date.now()) / 1000);
  if (left > 0) { draw(); return; }
  stop();
  if (mode === 'focus') finish();
  else {
    notify('休息结束。可以决定是否开始下一轮。');
    draw();
    togglePicks();
    storeTimer();
  }
}
function start() {
  if (pending) return;
  if (mode === 'focus' && !val('focusTask')) {
    notify('先写下这一轮要做的动作。');
    $('focusTask').focus();
    return;
  }
  if (mode === 'focus' && !focusSegment) {
    const estimate = validEstimate();
    if ($('estimateMinutes').value && !estimate) {
      $('estimatePanel').open = true;
      $('estimateMinutes').focus();
      notify('可填 1 到 240 的整分钟，也可以留空。');
      return;
    }
    const name = val('focusTask');
    if (data.currentTask?.name !== name) saveCurrentTask(current => current?.name === name ? current : taskCue(name));
    focusSegment = {task: name, taskId: data.currentTask?.name === name ? data.currentTask.id : null, estimateMinutes: estimate};
  }
  if (left <= 0) left = duration;
  deadline = Date.now() + left * 1000;
  running = true;
  tickId = setInterval(tick, 200);
  draw();
  togglePicks();
  storeTimer();
}
function pauseTimer() {
  if (!running) return;
  left = Math.max(0, (deadline - Date.now()) / 1000);
  stop();
  draw();
  togglePicks();
  storeTimer();
}
$('startTimer').addEventListener('click', () => {
  if (pending) return;
  if (running) pauseTimer();
  else start();
});
document.querySelectorAll('[data-mins]').forEach(b=>b.addEventListener('click',()=>setTime(+b.dataset.mins*60)));
$('resetTimer').addEventListener('click',()=>setTime(duration,mode));
$('restTimer').addEventListener('click',()=>{if(pending||running||mode==='focus'&&left<duration&&left>0){notify('请先结束并记录当前专注片段，或重置计时。');return;}$('focusOptions').open=true;setTime(300,'rest');start();});
function finish(animate = true) {
  if (mode !== 'focus' || pending) return;
  if (running) {
    left = Math.max(0, (deadline - Date.now()) / 1000);
    stop();
  }
  const elapsed = Math.max(0, Math.round(duration - left));
  if (!elapsed) {
    notify('这一段太短，还没有可记录的计时时长。');
    draw();
    togglePicks();
    storeTimer();
    return;
  }
  pending = {id: uid(), day: today(), at: now(), task: focusSegment?.task || val('focusTask') || '专注练习', seconds: elapsed,
    thoughtId: linkedThoughtId, ...(focusSegment?.taskId && {taskId: focusSegment.taskId}),
    ...(focusSegment?.estimateMinutes && {estimateMinutes: focusSegment.estimateMinutes})};
  $('sessionResult').value = '';
  $('sessionReflection').hidden = false;
  showEstimateResult();
  if (animate) {
    motion.swap(null, $('sessionReflection'), {channel: 'reflection', y: 7});
    notify('先看看实际做了什么，再决定下一步。');
  }
  draw();
  togglePicks();
  storeTimer();
}
$('endTimer').addEventListener('click', () => finish());
$('saveSession').addEventListener('click', () => {
  if (!pending) return;
  const previous = {sessions: data.sessions, thoughts: data.thoughts};
  const result = val('sessionResult');
  data.sessions = [...data.sessions.filter(item => item.id !== pending.id), {...pending, result}];
  if (pending.thoughtId && result) {
    data.thoughts = data.thoughts.map(item => item.id === pending.thoughtId ? {...item, actual: result} : item);
  }
  if (!persist({updateTask: task => task && task.id === pending.taskId && result ? taskCue(task.name, {...task, progress: result}, task) : task})) {
    Object.assign(data, previous);
    return;
  }
  linkedThoughtId = null;
  reviewDirty = true;
  if (data.currentTask && data.currentTask.name !== pending.task) {
    $('focusTask').value = data.currentTask.name;
  }
  $('estimateMinutes').value = '';
  $('estimatePanel').open = false;
  setTime(duration, 'focus');
  renderCurrentTask();
  notify('本轮已保存。休息一下也可以。');
  
});
$('skipSession').addEventListener('click', () => {
  linkedThoughtId = null;
  $('estimateMinutes').value = '';
  $('estimatePanel').open = false;
  setTime(duration, 'focus');
  notify('本轮不记录。可以重新开始。');
});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick();});
$('distractionForm').addEventListener('submit',e=>{e.preventDefault();const t=val('distraction');if(!t)return;data.distractions.push({id:uid(),text:t,at:now()});$('distraction').value='';saved('想法已放下，回到刚才的任务。');renderDistractions();motion.reveal($('distractionList').lastElementChild);});
function renderDistractions(){const list=$('distractionList');list.replaceChildren();if(!data.distractions.length){list.append(el('li','暂时没有停车的想法。','empty'));return;}for(const item of data.distractions){const li=el('li');li.append(el('span',item.text));const b=el('button','×');b.type='button';b.setAttribute('aria-label','移除这条干扰');b.onclick = () => {
  const previous = motion.capture(li);
  const followers = motion.boxes(...Array.from(list.children).slice(Array.from(list.children).indexOf(li) + 1));
  data.distractions = data.distractions.filter(x => x.id !== item.id);
  persist();
  const next = li.nextElementSibling || li.previousElementSibling;
  li.remove();
  if (!list.children.length) renderDistractions();
  (next?.querySelector('button') || $('distraction')).focus({ preventScroll: true });
  motion.depart(previous, { channel: 'distraction', y: -6 });
  motion.settle(followers);
};li.append(b);list.append(li);}}
const steps=[...document.querySelectorAll('[data-step]')];
const prompts=[
  '「我太懒了」是评价。「我打开了表格，但没填完」是发生的事。',
  '比如：「别人都能办好，怎么就我拖这么久。」先照原话写，不用急着反驳。',
  '比如：有点挫败，于是关掉了页面，把它留到了明天。',
  '这一步确实卡住了，以前也有顺利办完类似事情的时候。这两件事可以同时是真的。',
  '先猜一猜，再去做。做到、没做到、没开始，都能告诉你点什么。'
];
const formFields=['situation','automatic','reaction','evidenceFor','evidenceAgainst','balanced','action','prediction','emotion','emotionAfter','emotionKind'];
let step=0;
const footer = document.querySelector('footer');
const stepNames = ['发生的事', '怎么想的', '此刻感受', '换个角度', '下一步'];
let visibleStep = 0;
function stepUI(focus = false, animate = focus) {
  const previous = visibleStep;
  const changing = animate && step !== previous;
  const oldStep = changing ? motion.capture(steps[previous]) : null;
  const oldFooter = changing && scrollY === 0 ? motion.boxes(footer) : [];
  const pane = $('exerciseBody');
  const movingSurface = animate ? motion.changingSurface(pane) : null;
  const surface = movingSurface || (changing && scrollY === 0 ? motion.source(pane) : null);
  visibleStep = step;
  $('thoughtForm').querySelectorAll('[aria-invalid]').forEach(field => {
    field.removeAttribute('aria-invalid');
    field.removeAttribute('aria-describedby');
  });
  steps.forEach((node,i)=>node.hidden=i!==step);
  $('stepCount').textContent = `${step + 1}/${steps.length} · ${stepNames[step]}`;
  $('stepBack').hidden=step===0;$('stepNext').hidden=step===steps.length-1;$('stepSave').hidden=step!==steps.length-1; $('saveOnly').hidden=step!==steps.length-1;
  $('cueText').textContent=prompts[step];[...$('stepMeter').children].forEach((bar,i)=>bar.classList.toggle('filled',i<=step));$('stepError').hidden=true;
  if(step===3){$('evidenceNotes').open=!!(val('evidenceFor')||val('evidenceAgainst'));renderReframes();} if(step===4){renderActions();$('optionalPrediction').open=!!val('prediction');}
  const recall=step===1?val('situation'):step===2||step===3?val('automatic'):step===4?val('balanced'):'';
  $('recall').hidden=!recall;
  $('recallLabel').textContent=step===1?'刚才的事':step===4?'你换了一种说法':'你当时想到';
  $('recallText').textContent=recall;
  $('stepNext').textContent=['下一步','下一步','换个角度看看','看看可以做什么'][step]||'下一步';
  if (focus) {
    $('examplePanel').open = false;
    steps[step].querySelector('h1').focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (changing) {
      const direction = Math.sign(step - previous);
      motion.swap(oldStep, steps[step], { channel: 'step', x: direction * 12, y: 0 });
      motion.settle(oldFooter, motion.milliseconds.step, false, -14);
      if (previous === 0) motion.reveal($('recall'), { y: 5 });
    }
    if (surface) motion.morph(surface, pane, movingSurface ? motion.milliseconds.surface : motion.milliseconds.step);
  }
}
function fillSuggestions(container,items,select,chosen){
 container.replaceChildren();for(const item of items){const b=el('button',item[0]);b.type='button';b.setAttribute('aria-pressed',String(chosen===item[1]));b.onclick=()=>select(item,b);container.append(b);}
}
function openFocus(task,mins=5,thoughtId=null){
 if(timerBusy()){go('focus',{focus:true});notify('当前计时保留，结束后可以继续新任务。');return false;}
 if ($('focusTask').value !== task) $('estimateMinutes').value = '';
 $('focusTask').value=task;linkedThoughtId=thoughtId;setTime(mins*60);go('focus',{focus:true});return true;
}
function renderReframes(){
 const opts=[['这次卡住了，不代表以后都做不到。','这次卡住了，不代表以后都做不到。'],['也许任务太大，我可以把它拆小。','也许任务太大，我可以把它拆小。'],['也许我现在的状态或方法不合适，先试着调整。','也许我现在的状态或方法不合适，先试着调整。'],['我还不知道原因，先不急着评价自己。','我还不知道原因，先不急着评价自己。'],['暂时想不出新的说法（跳过）','']];
 fillSuggestions($('reframeChoices'),opts,item=>{$('balanced').value=item[1];$('customBalanced').open=false;draft();renderReframes();$('reframeChoices').querySelector('[aria-pressed=true]')?.focus({preventScroll:true});},val('balanced'));
 if(val('balanced')&&!opts.some(o=>o[1]===val('balanced')))$('customBalanced').open=true;
}
const actionOptions=[['先处理其中一项','把眼前最容易的一项做好一点，比如填一个已知的字段。',2],['做一个可以修改的草稿','先写一句、摆一件或试一次，留着下一次再改。',5],['找一个具体卡点','说出具体卡在哪里，并尝试找一个线索。',2],['先休息一下','先休息，稍后再决定。',0]];
function renderActions(){
 fillSuggestions($('actionChoices'),actionOptions,item=>{$('action').value=item[1];$('customAction').open=false;draft();renderActions();$('actionChoices').querySelector('[aria-pressed=true]')?.focus({preventScroll:true});},val('action'));
 const a=val('action');$('selectedAction').hidden=!a;$('selectedActionText').textContent=a;
 if(a&&!actionOptions.some(o=>o[1]===a))$('customAction').open=true;
 $('stepSave').textContent=a&&a!=='先休息，稍后再决定。'?'选好了，去试试':'保存并结束';$('saveOnly').hidden=!a||a==='先休息，稍后再决定。';
}
const choices = document.querySelectorAll('#initialChoices [data-guide]');
let openingTrigger;
function visiblePane() {
  return $('opening').hidden ? $('exerciseBody') : document.querySelector('.opening-work');
}
function setOpening(show, trigger) {
  if ($('opening').hidden === !show) return;
  const oldPane = visiblePane();
  const from = motion.source(oldPane);
  const previous = motion.capture(oldPane.querySelector('.pane-content'));
  const scene = document.querySelector('.opening-scene');
  const oldScene = show ? null : motion.capture(scene);
  motion.stop($('thought'));
  const layout = scrollY === 0 ? motion.boxes(footer) : [];
  motion.stop(oldPane);
  motion.stop(oldPane.querySelector('.pane-content'));
  $('opening').hidden = !show;
  $('exerciseBody').hidden = show;
  $('understandSelf').hidden = !show || !$('startTraining').hidden;
  if (show) {
    $('resumeDraft').hidden = !data.thoughtDraft;
    const target = openingTrigger?.hidden ? $('openingPrompt') : openingTrigger || $('openingPrompt');
    target.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  } else {
    openingTrigger = trigger;
    stepUI(true, false);
  }
  const pane = visiblePane();
  if (!show) motion.depart(oldScene, { channel: 'scene', x: -8, y: 0 });
  motion.morph(from, pane);
  motion.settle(layout, motion.milliseconds.surface, true);
  motion.travel(pane.querySelector('.pane-content'), from, pane, previous, 'pane');
  if (show) motion.swap(null, scene, { channel: 'scene', x: -8, y: 0 });
}
let renderingGuide = false;
const guide = ClearStepStart.mount({
  root: $('startTraining'),
  heading: $('openingPrompt'),
  records: () => data.starts,
  commit: writeGuide,
  currentTask: () => data.currentTask,
  returnToTask: resumeCurrentTask,
  pauseTimer,
  parkDistraction() {
    go('focus', {focus: true});
    $('distractionPanel').open = true;
    $('distraction').focus();
  },
  keepStep(text) {
    if (saveCurrentTask(task => taskCue(task?.name || '手头的事', {...task, next: text.slice(0, 240)}, task))) {
      notify('已记为当前任务的下一步。');
    }
  },
  newRecord: () => ({ id: uid(), at: now(), day: today() }),
  layout(update) {
    if (renderingGuide) {
      update();
      return;
    }
    const pane = visiblePane();
    const before = scrollY === 0 ? motion.source(pane) : null;
    const following = before ? motion.boxes(footer) : [];
    update();
    if (before) motion.morph(before, pane, motion.milliseconds.step);
    motion.settle(following, motion.milliseconds.step, true);
    $('openingPrompt').focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  },
  leave: () => showGuide(null, true)
});
function updateResumeGuide() {
  $('guideResume').hidden = !data.guideDraft || !$('startTraining').hidden;
  $('resumeGuide').textContent = data.guideDraft ? '接着做 · ' + ClearStepStart.goals[data.guideDraft.mode].label : '继续上次引导';
  $('homeRecovery').hidden = $('currentTaskCard').hidden && $('guideResume').hidden;
}
function showGuide(draft, feedback = false) {
  const pane = visiblePane();
  const surface = feedback && !$('opening').hidden && scrollY === 0 ? motion.source(pane) : null;
  const following = surface ? motion.boxes(footer) : [];
  const active = !!draft;
  for (const id of ['initialChoices', 'openingIntro', 'ownActions']) $(id).hidden = active;
  $('quickTrail').hidden = !active;
  $('opening').classList.toggle('quick-active', active);
  $('quickTrailText').textContent = active ? ClearStepStart.goals[draft.mode].label : '';
  $('startTraining').hidden = !active;
  $('understandSelf').hidden = active || $('opening').hidden;
  updateResumeGuide();
  renderCurrentTask();
  if (active) {
    renderingGuide = true;
    guide.open(draft);
    renderingGuide = false;
  } else {
    guide.close();
    $('openingPrompt').textContent = '现在，哪里卡住了？';
  }
  if (surface) motion.morph(surface, pane);
  motion.settle(following, motion.milliseconds.surface, true);
  if (feedback && !$('opening').hidden) {
    $('openingPrompt').focus({preventScroll: true});
    window.scrollTo({top: 0, behavior: 'instant'});
  }
}
function beginGuide(mode, seed) {
  const previous = data.guideDraft;
  const display = draft => {
    if (activeView !== 'thought') go('thought', {focus: true});
    if ($('opening').hidden) setOpening(true);
    showGuide(draft, true);
  };
  if (previous && seed?.rest) {
    display(previous);
    guide.rest();
    return;
  }
  if (previous?.mode === mode && (!seed || (seed.adaptive && !seed.rest))) return display(previous);
  const launch = () => {
    const draft = ClearStepStart.begin(mode, uid(), data.starts, {adaptive: !seed, taskId: data.currentTask?.id, ...seed});
    if (writeGuide(draft, null, previous)) {
      if (draft.phase === 'rest') pauseTimer();
      display(draft);
    }
  };
  if (previous) confirmAction('开始另一项引导会替换未完成的进度。已保存的结果会保留。', '开始新引导', launch);
  else launch();
}
for (const choice of choices) choice.addEventListener('click', () => {
  const mode = choice.dataset.guide;
  beginGuide(mode, mode === 'recover' ? {rest: true} : undefined);
});
document.querySelector('[data-quick=start]').addEventListener('click', () => beginGuide('start', {barrier: 'inertia', adaptive: true}));
for (const entry of document.querySelectorAll('[data-practice]')) {
  entry.addEventListener('click', () => beginGuide(entry.dataset.practice, entry.id === 'focusReturn' ? undefined : {barrier: entry.dataset.barrier}));
}
$('practiceTaskCue').onclick = () => {
  go('focus', {focus: true});
  fillTaskCue();
  $('taskEdit').open = true;
  $('taskEdit').querySelector('summary').focus();
};
$('practiceEstimate').onclick = () => {
  go('focus', {focus: true});
  $('focusOptions').open = true;
  $('estimatePanel').open = true;
  $('estimatePanel').querySelector('summary').focus();
};
showGuide(null);
$('quickBack').onclick = () => guide.back();
$('resumeGuide').onclick = () => { if (data.guideDraft) showGuide(data.guideDraft, true); };
$('discardGuide').onclick = () => confirmAction('结束这次引导？已经保存的结果会保留。', '结束这次', () => {
  if (writeGuide(null, null, data.guideDraft)) showGuide(null, true);
});
$('resultSuggestions').querySelectorAll('button').forEach(b=>b.onclick=()=>{$('sessionResult').value=b.dataset.result;storeTimer();});

$('resumeDraft').onclick = () => { draft(); setOpening(false, $('resumeDraft')); };
function beginOwnScene() {
  delete data.thoughtDraft;
  $('draftNote').hidden = true;
  $('thoughtForm').reset();
  step = 0;
  sliders();
  persist();
  setOpening(false, $('ownScene'));
}
$('ownScene').onclick = () => {
  if (data.thoughtDraft) confirmAction('开始新的练习会清空这份草稿。已经保存的记录会保留。', '开始新练习', beginOwnScene);
  else beginOwnScene();
};
$('backOpening').onclick = () => setOpening(true);
function draft(){data.thoughtDraft={version:3,step,values:Object.fromEntries(formFields.map(n=>[n,$(n).value]))};$('draftNote').hidden=!persist();}
function check(i){
  const missing=[...steps[i].querySelectorAll('[required]')].find(x=>!x.value.trim());
  if(!missing)return true;
  step = i;
  stepUI();
  $('stepError').textContent = '先写一句就行。';
  $('stepError').hidden = false;
  missing.setAttribute('aria-invalid', 'true');
  missing.setAttribute('aria-describedby', 'stepError');
  missing.focus();
  motion.reveal($('stepError'), { y: 4 });
  return false;
}
if(data.thoughtDraft?.values){
  for(const n of formFields)if(typeof data.thoughtDraft.values[n]==='string')$(n).value=data.thoughtDraft.values[n];
  step=Math.max(0,Math.min(steps.length-1,(Number(data.thoughtDraft.step)||0)+(data.thoughtDraft.version===3?0:Math.sign(Number(data.thoughtDraft.step)||0))));sliders();$('resumeDraft').hidden=false;$('draftNote').hidden=true;
}
stepUI();
$('thoughtForm').addEventListener('input', event => {
  const field = event.target;
  if (field.hasAttribute('aria-invalid') && field.value.trim()) {
    field.removeAttribute('aria-invalid');
    field.removeAttribute('aria-describedby');
    $('stepError').hidden = true;
  }
  draft();
  if(field.id==='action'){ $('selectedAction').hidden=!val('action');$('selectedActionText').textContent=val('action');$('stepSave').textContent=val('action')?'选好了，去试试':'保存并结束';$('saveOnly').hidden=!val('action');}
});
$('stepBack').onclick=()=>{step--;stepUI(true);draft();};
$('stepNext').onclick=()=>{if(check(step)){step++;stepUI(true);draft();}};
function useWorksheetExample() {
  const f={situation:'打开了报销表，把它关了，今天还没提交。',automatic:'别人都能办好，怎么就我拖这么久。',reaction:'看到有几项不会填，先关了页面。',evidenceFor:'这次没提交，有两项信息还不齐。',evidenceAgainst:'上次我找人确认后提交了，这次还没问。',balanced:'目前卡在两项信息，先确认其中一项。',prediction:'问完可能还是不知道怎么填。',action:'找到最不确定的一栏，问负责人需要填什么。',emotion:'7',emotionAfter:'6',emotionKind:'挫败'};
  for(const [k,v] of Object.entries(f))$(k).value=v;step=0;sliders();stepUI(true);draft();
}
$('thoughtExample').onclick = () => {
  if (formFields.slice(0, 8).some(n => val(n))) {
    confirmAction('用示例替换当前未保存的练习？以前保存的记录会保留。', '使用示例', useWorksheetExample);
  } else useWorksheetExample();
};
let justSave=false;
$('saveOnly').onclick=()=>{justSave=true;$('thoughtForm').requestSubmit();};
$('thoughtForm').addEventListener('submit',e=>{
  e.preventDefault();
  if(step<steps.length-1){$('stepNext').click();return;}
  if(!steps.every((_,i)=>check(i)))return;
  const record={id:uid(),day:today(),at:now(),emotionKind:val('emotionKind'),emotion:Number($('emotion').value),after:Number($('emotionAfter').value)};
  for(const n of formFields.slice(0,8))record[n]=val(n);
  const previousView = motion.capture($('thought'));
  const chosenAction=actionOptions.find(o=>o[1]===record.action);const launch=!justSave&&!!record.action&&chosenAction?.[2]!==0;justSave=false;
  const previousDraft = data.thoughtDraft;
  data.thoughts.push(record);
  delete data.thoughtDraft;
  if (!persist()) {
    data.thoughts.pop();
    if (previousDraft) data.thoughtDraft = previousDraft;
    return;
  }
  reviewDirty = true;
  $('draftNote').hidden=true;$('thoughtForm').reset();step=0;stepUI();sliders();$('opening').hidden=false;$('exerciseBody').hidden=true;$('resumeDraft').hidden=true;
  
  if(launch){if(openFocus(record.action,chosenAction?.[2]||5,record.id))notify('小步骤已保存，准备好就开始。');}else{go('review',{focus:true,previousView});notify('已保存。想休息的话，可以到这里。');}
});
function experimentUI(item){
  const box=el('div',undefined,'experiment');
  if(item.prediction)box.append(el('p','原来担心：'+item.prediction));
  if(item.actual)box.append(el('p','实际发生：'+item.actual));
  if(item.takeaway)box.append(el('p','下次可以：'+item.takeaway));
  const details=el('details'),summary=el('summary',item.actual?'编辑实际结果':'记下做完后的情况');details.id='experiment-'+item.id;details.append(summary);
  const form=el('form'), out=el('textarea'), next=el('textarea');
  out.id='result-'+item.id;next.id='learn-'+item.id;out.rows=2;next.rows=2;out.required=true;out.maxLength=800;next.maxLength=800;out.value=item.actual||'';next.value=item.takeaway||'';
  out.placeholder='实际讲出来了什么？没开始的话，卡在哪里？';
  const label=el('label','实际上发生了什么？'), labelNext=el('label','下次要保留或调整什么？（可选）');label.htmlFor=out.id;labelNext.htmlFor=next.id;
  const save=el('button','保存结果','secondary');save.type='submit';form.append(label,out,labelNext,next,save);
  form.onsubmit=e=>{
    e.preventDefault();if(!out.value.trim()){out.focus();return;}
    const record=data.thoughts.find(x=>x.id===item.id);if(!record)return;
    record.actual = out.value.trim();
    record.takeaway = next.value.trim();
    saved('实验结果已保存。');
    const previous = motion.capture(box);
    const updated = experimentUI(record);
    box.replaceWith(updated);
    updated.querySelector('summary').focus({ preventScroll: true });
    motion.swap(previous, updated, { channel: 'experiment', y: 6 });
  };
  details.append(form);box.append(details);return box;
}
function days(){const d=new Date();return Array.from({length:7},(_,i)=>{const dt=new Date(d);dt.setDate(dt.getDate()-6+i);return dayKey(dt);});}
function renderStatistics() {
  const seven = days();
  const week = data.sessions.filter(entry => seven.includes(entry.day));
  $('statSessions').textContent = week.length;
  $('statMinutes').textContent = Math.round(week.reduce((sum, entry) => sum + Number(entry.seconds || 0), 0) / 60);
  $('statThoughts').textContent = data.thoughts.filter(entry => seven.includes(entry.day)).length;
  const counts = seven.map(day => week.filter(entry => entry.day === day).length);
  const max = Math.max(1, ...counts);
  const chart = $('weeklyChart');
  chart.replaceChildren();
  seven.forEach((day, i) => {
    const col = el('div', undefined, 'chart-col');
    const bar = el('div', undefined, 'bar');
    bar.style.height = Math.max(4, counts[i] / max * 125) + 'px';
    bar.setAttribute('aria-label', day + ' ' + counts[i] + ' 个专注片段');
    if (!counts[i]) bar.classList.add('bar-empty');
    col.append(el('b', String(counts[i])), bar, el('span', day.slice(5).replace('-', '/')));
    chart.append(col);
  });
}
const entryTypes = { sessions: '专注实验', thoughts: '思维练习', states: '状态观察', starts: '互动引导' };
function renderEffectiveMethods() {
  const entries = ClearStepStart.effectiveMethods(data.starts);
  $('effectiveMethods').hidden = !entries.length;
  const list = $('effectiveList');
  list.replaceChildren();
  for (const {record, title, context, situation} of entries) {
    const label = el('div');
    label.append(el('b', title), el('small', context + ' · ' + situation, 'muted'));
    const use = el('button', '再用一次', 'secondary');
    use.type = 'button';
    use.setAttribute('aria-label', '再用一次：' + title);
    use.onclick = () => beginGuide(record.mode, record);
    const item = el('li');
    item.append(label, use);
    list.append(item);
  }
}
function renderReview() {
  reviewDirty = false;
  reviewDay = today();
  renderStatistics();
  renderEffectiveMethods();
  const list = $('history');
  list.replaceChildren();
  const logs = Object.keys(entryTypes).flatMap(type => data[type].map(entry => ({ ...entry, type })))
    .sort((a, b) => String(b.at).localeCompare(String(a.at)));
  if (!logs.length) {
    list.append(el('p', '还没有记录。完成一个小步骤后再来看看。', 'empty-log'));
    return;
  }
  for (const item of logs) {
    const row = el('div', undefined, 'history-row');
    const body = el('div');
    const guideRecord = item.type === 'starts' ? ClearStepStart.describe(item) : null;
    body.append(el('small', item.day + ' · ' + (guideRecord?.label || entryTypes[item.type])));
    if (item.type === 'sessions') {
      body.append(el('b', item.task), el('p', Math.round(item.seconds / 60 * 10) / 10 + ' 分钟 · ' + (item.result || '未填写实际结果')));
      if (estimateMinutes(item.estimateMinutes)) body.append(el('p', timeComparison(item.estimateMinutes, item.seconds), 'muted'));
    } else if (item.type === 'thoughts') {
      body.append(el('b',item.situation),el('p',item.action?'下一步：'+item.action:'已完成想法整理，暂不行动'));
      const detail = el('details', undefined, 'log-detail');
      detail.append(el('summary', '查看完整记录'));
      for (const [label, field] of [['当时的想法', 'automatic'], ['当时的反应', 'reaction'], ['实际发生', 'evidenceFor'], ['其他可能', 'evidenceAgainst'], ['新的看法', 'balanced']]) {
        if (item[field]) detail.append(el('p', label + '：' + item[field]));
      }
      body.append(detail);
      if (item.action||item.prediction) body.append(experimentUI(item));
    } else if (item.type === 'starts') {
      body.append(el('b', guideRecord.title + ' · ' + guideRecord.outcome), el('p', guideRecord.detail));
    } else body.append(el('b', '能量 ' + item.energy + '/10 · 内耗 ' + item.stress + '/10'));
    const remove = el('button', '删除');
    remove.setAttribute('aria-label', '删除此条记录');
    remove.onclick = () => confirmAction('这条记录会从当前浏览器删除。', '删除记录', () => {
      const previous = motion.capture(row);
      const rows = Array.from(list.children);
      const followers = motion.boxes(...rows.slice(rows.indexOf(row) + 1));
      const next = row.nextElementSibling || row.previousElementSibling;
      if (item.type === 'starts') {
        if (!writeGuide(undefined, item, undefined, true)) return;
        renderEffectiveMethods();
        notify('记录已删除。');
      } else {
        data[item.type] = data[item.type].filter(entry => entry.id !== item.id);
        saved('记录已删除。');
      }
      row.remove();
      if (list.children.length) renderStatistics();
      else renderReview();
      (next?.querySelector('button[aria-label="删除此条记录"]') || $('exportData')).focus({ preventScroll: true });
      motion.depart(previous, { channel: 'record', y: -6 });
      motion.settle(followers);
    }, true);
    row.append(body, remove);
    list.append(row);
  }
}
$('exportData').addEventListener('click',()=>{const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='清行-练习记录-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
$('clearData').addEventListener('click', () => confirmAction('清除本机当前任务、计划、状态、练习记录和草稿？这个操作无法撤销。', '清除本机数据', () => {
  const previous = data;
  data = fresh();
  if (!persist({clear: true})) { data = previous; return; }
  $('focusTask').value = '';
  $('estimateMinutes').value = '';
  $('estimatePanel').open = false;
  $('taskEdit').open = false;
  $('energy').value = 5;
  $('stress').value = 5;
  $('thoughtForm').reset();
  step = 0;
  stepUI();
  $('opening').hidden = false;
  $('exerciseBody').hidden = true;
  $('resumeDraft').hidden = true;
  linkedThoughtId = null;
  setTime(600);
  try { localStorage.removeItem(timerKey); } catch {}
  showPlan();
  renderReview();
  renderDistractions();
  sliders();
  showGuide(null);
  notify('本机练习记录已清除。');
  
}, true));
restoreTimer();showPlan();renderDistractions();draw();togglePicks();
go(location.hash.slice(1) || 'thought', { navigation: 'replace' });

// Refresh local guide records and the resume entry when another tab commits a change.
addEventListener('storage', event => {
  if (event.key !== key) return;
  try {
    const before = JSON.parse(event.oldValue || 'null');
    const after = JSON.parse(event.newValue || 'null');
    if (JSON.stringify(before?.currentTask) !== JSON.stringify(after?.currentTask)) {
      if (after && Object.hasOwn(after, 'currentTask')) data.currentTask = normalizeCurrentTask(after.currentTask);
      else delete data.currentTask;
      renderCurrentTask();
    }
    if (JSON.stringify(before?.starts) !== JSON.stringify(after?.starts)) {
      data.starts = normalizeStarts(after?.starts);
      reviewDirty = true;
      if (activeView === 'review' && !confirmation.open) renderReview();
    }
    if (JSON.stringify(before?.guideDraft) !== JSON.stringify(after?.guideDraft)) {
      data.guideDraft = ClearStepStart.normalizeDraft(after?.guideDraft);
      if ($('startTraining').hidden) updateResumeGuide();
    }
  } catch {}
});

// Restoring a backup is a local merge; matching IDs, existing plans and drafts are retained.
$('importData').onclick=()=>$('importFile').click();
$('importFile').addEventListener('change',async()=>{
 const file=$('importFile').files?.[0];$('importFile').value='';
 if(!file)return;
 const status=$('importStatus');
 try{
  if(file.size>5*1024*1024)throw Error('Too large');
  const parsed=JSON.parse(await file.text());
  ClearStepBackup.mergeBackup(data, parsed); // Validate before presenting confirmation.
  confirmAction('将旧记录合并到当前设备？已有记录和草稿会保留。'+'备份文件不会上传。','导入旧记录',()=>{
   try{
    const merged=ClearStepBackup.mergeBackup(data,parsed);
    // Do not mutate in-memory state if the storage quota cannot hold the imported data.
    localStorage.setItem(key,JSON.stringify(merged.data));
    const needsDraft=!data.thoughtDraft&&merged.data.thoughtDraft;
    data=merged.data;
    if(needsDraft){
     for(const n of formFields)if(typeof data.thoughtDraft.values[n]==='string')$(n).value=data.thoughtDraft.values[n];
     step=data.thoughtDraft.step;
     sliders();stepUI();$('resumeDraft').hidden=false;
    }
    showPlan();reviewDirty=true;renderReview();renderDistractions();if($('startTraining').hidden)updateResumeGuide();
    status.textContent=merged.added?'已导入 '+merged.added+' 项新记录；原有记录未被覆盖。':'没有发现需要新增的记录。';
    notify(status.textContent);
   }catch(e){status.textContent='导入没有成功，现有记录保持不变。';}
  });
 }catch(e){status.textContent='这不是有效的清行备份文件，或文件过大。没有修改任何记录。';}
});
