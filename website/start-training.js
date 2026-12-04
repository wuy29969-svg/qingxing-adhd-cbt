(() => {
  const contexts = {
    general: { label: '任何事', step: '比如写下第一句话，或先把一件要整理的物品归位。', example: '比如先把一件物品归位。' },
    home: { label: '家务生活', step: '挑眼前一件物品，把它放到应该去的地方。', example: '如果在整理厨房，可以先洗一件餐具。',
      priority: '比如在做饭和收拾之间，先为做饭清出一块台面。', time: '比如饭后留五分钟整理一块台面。', fact: '比如「还有三样东西没归位」。', rest: '比如先坐下，再决定还要不要整理。' },
    admin: { label: '生活事务', step: '找到这件事的入口，填一个已知的字段或发出一句询问。', example: '比如在预约页面填一项已知信息。',
      priority: '例如，先确认哪一份手续临近截止。', time: '比如晚饭前留五分钟核对预约材料。', fact: '比如「表格还有一栏没有填」。' },
    work: { label: '工作沟通', step: '在文档里写一个小标题，或写出消息的第一句。', example: '只写一句草稿，暂时不用发送。',
      priority: '例如，先回复会影响别人安排的问题。', time: '比如午后留五分钟起草一条回复。', fact: '比如「我还没回复这条消息」。', rest: '比如把窗口缩到一边，离开屏幕片刻。' },
    study: { label: '学习', step: '读一道题的题干或一小段内容，指出一个要点。', example: '比如写一道题的第一行。',
      priority: '例如，看下一步会用到哪个知识点。', time: '比如留五分钟处理一道题的第一步。', fact: '比如「我还没有写出第二步」。' }
  };
  const barriers = {
    scope: ['事情太大，下不了手', 'pressure', 'unclear'],
    inertia: ['知道要做什么，就是不想动', 'scope', 'unclear', 'distraction'],
    pressure: ['怕做不好，或拖久了开始自责', 'scope', 'energy'],
    distraction: ['总被手机或其他事拉走', 'inertia', 'scope'],
    energy: ['很累，注意力撑不住', 'inertia', 'pressure'],
    unclear: ['说不清哪里卡住了', 'scope', 'pressure']
  };
  const goals = {
    start: { label: '任务启动', success: '实际开始做了', prepared: '只做了准备', blocked: '试过了，仍没开始', check: '做了能推进这件事的一小步，就算开始。只打开工具、计时或准备材料可以记为准备。' },
    attention: { label: '找回注意', success: '回到手头的事了', prepared: '移开了干扰，暂未回来', blocked: '暂时没能回来', check: '在原来的事上实际做了一个动作，就算回来了。' },
    organize: { label: '理清任务', success: '选出了先做的一件', prepared: '梳理了一点，暂未选定', blocked: '还是没理清', check: '能说出先处理哪一件，以及从哪一步开始。' },
    time: { label: '安排时间', success: '定下了一个可用时段', prepared: '估了时长，暂未定下', blocked: '还是安排不下', check: '能说出哪一件事、什么时候做、到哪里停。' },
    pressure: { label: '缓解内耗', success: '现在更容易决定下一步', prepared: '看清了一点，暂未决定', blocked: '还是被原来的想法困住', check: '试完后观察自己能否更容易决定下一步，继续和休息都可以。' },
    recover: { label: '恢复状态', success: '找到现在需要的照顾', prepared: '停了一会，暂未确定', blocked: '暂时没有找到办法', check: '能说出此刻需要什么，或决定暂停。感受无需立刻变好。' }
  };
  const methods = {
    scope: [
      ['one-line', '把范围缩到一个动作', ({ step }) => '先决定做到哪里就停，只处理眼前的一件。' + step],
      ['easy-piece', '从已经会的部分接上', ({ example }) => '跳过最难的部分，做一段熟悉的。' + example]
    ],
    inertia: [
      ['recall-one', '用一个熟悉的动作启动', ({ step }) => '花不到一分钟留下一个看得见的变化。' + step + '做完再决定要不要继续。'],
      ['first-mark', '接在一个现成的动作之后', ({ example }) => '选一个马上会发生的动作，比如放下杯子。放下后接一个任务动作。' + example]
    ],
    pressure: [
      ['rough-guess', '先做一个可以改的版本', ({ step }) => '先试一个能撤回的动作，暂时不用交付。' + step],
      ['specific-gap', '把自我评价变成具体缺口', () => '说出是缺信息、缺材料，还是不知道顺序。补一个缺口，比如问一句具体的问题。']
    ],
    distraction: [
      ['one-less-cue', '先撤掉一个干扰', ({ step }) => '把手机反扣、关闭一个页面，或把无关物品拿远。然后回到手头。' + step],
      ['park-and-return', '把冒出来的事留到之后', ({ example }) => '记下干扰的关键词，或对自己说「这件事稍后处理」。接着做原任务的下一步。' + example]
    ],
    energy: [
      ['familiar-line', '把动作降到舒服的强度', ({ example }) => '看看是否需要先休息。如果还有余力，只选一个省力的动作。' + example + '做完可以停。'],
      ['one-keyword', '先调整条件，再决定做不做', ({ step }) => '换到更舒服的位置，把需要的物品移近。还有余力时，再试一个动作。' + step]
    ],
    unclear: [
      ['find-the-topic', '找出第一个缺口', ({ example }) => '先问「我还缺一个什么东西或信息？」只找这一项。找到后再接一步。' + example],
      ['spot-a-question', '从一个具体问题开始', () => '问自己「要让这件事往前走一点，还缺什么？」挑最容易解决的一项，试着去核对或问一句。']
    ],
    attention: [
      ['locate', '回到最后记得的位置', ({ example }) => '找回刚才停的位置，只做紧接着的一步。' + example],
      ['park', '暂存干扰，再回到原任务', ({ step }) => '给冒出来的事留一个关键词，把注意力放回原来的事。' + step],
      ['trace', '找回最后留下的线索', () => '看看刚才打开的东西、写过的最后一句，或手边最后拿起的物品。从认出来的那一处接一步。']
    ],
    organize: [
      ['impact', '只留一件要先处理的事', ({ priority = '' }) => '想想哪件事不处理，会挡住下一步。只选那一件，再说出一个动作。' + priority],
      ['sort', '把脑子里的事先放到外面', () => '在纸上记下最多三件事。把可晚一点的划到一边，从剩下的挑一件，并说出第一步。'],
      ['unblock', '找一个能解除卡点的动作', () => '只看最碍事的那一件。先找一样缺的东西、确认一个要求，或问出一句具体的问题。']
    ],
    time: [
      ['box', '定一个很短的试做时段', ({ time = '' }) => '给一件事留五分钟，到点停下来看看。' + time],
      ['anchor', '把动作接到已有安排上', () => '挑一个已经确定的生活节点，比如饭后。用「在……之后，我会先做……，做到……就停」说出安排。']
    ],
    mood: [
      ['facts', '把发生的事和评价分开', ({ fact = '' }) => '用一句话说出别人也能看到的事实。' + fact + '想一个和能力无关的可能原因，再决定要不要继续。'],
      ['friend', '用对朋友说话的方式回应自己', () => '想象朋友碰到同样的事，你会怎么回应？对自己说一句，再选继续、换法或休息。']
    ],
    recover: [
      ['body', '先照顾一个身体需要', ({ rest = '' }) => '看看是口渴、姿势不舒服，还是需要安静。只回应一个需要。' + rest],
      ['input', '给自己一点更安静的空间', () => '离开屏幕或降低噪音。过一会儿留意自己更需要继续休息，还是换成一件更轻的事。']
    ]
  };
  const methodGroup = (mode, barrier) => mode === 'start' ? barrier : mode === 'pressure' ? 'mood' : mode;
  const known = (object, key) => typeof key === 'string' && Object.hasOwn(object, key);
  const safeId = value => typeof value === 'string' && /^[a-z0-9_-]{1,100}$/i.test(value);
  const isMode = value => known(goals, value);
  const isContext = value => known(contexts, value);
  const isBarrier = value => known(barriers, value);
  const choiceNames = {
    scope: '做起来还是太多', pressure: '怕做错，或开始责怪自己',
    distraction: '刚才又被别的事拉走', inertia: '知道怎么做，还是不想动',
    unclear: '缺东西，或不知道下一步', energy: '现在没力气了'
  };
  const alternateMethods = {
    attention: [['刚才做到了哪，想不起来', 'trace'], ['又被别的事拉走了', 'park']],
    organize: [['事情堆在一起，选不出一件', 'sort'], ['选出来了，但第一步不明确', 'unblock']],
    time: [['很难单独腾出时间', 'anchor']],
    pressure: [['脑子里还是在责怪自己', 'friend']],
    recover: [['周围太吵，脑子停不下来', 'input']]
  };
  const ratings = { yes: '有帮助', neutral: '说不清', no: '没帮助' };
  const legacyNames = {
    'one-line': '只看开头的一点', 'easy-piece': '先挑一小块会做的', 'recall-one': '从记得的一点接上',
    'first-mark': '让手先动一下', 'rough-guess': '允许先猜一次', 'specific-gap': '把自责换成一个可查的问题',
    'one-less-cue': '移走一个最容易分心的东西', 'park-and-return': '把别的念头先放一会儿',
    'familiar-line': '碰一点熟悉的内容', 'one-keyword': '只找一个关键词', 'find-the-topic': '先确认眼前的材料讲什么',
    'spot-a-question': '带着一个小问题试读'
  };
  function normalize(record) {
    if (!record || !safeId(record.id) || typeof record.at !== 'string' || record.at.length > 50 ||
        !Number.isFinite(Date.parse(record.at)) || typeof record.day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(record.day)) return null;
    const { id, at, day, barrier, outcome, support, strategy, help = null } = record;
    const legacy = record.mode === undefined && record.context === undefined;
    const mode = legacy ? 'start' : record.mode;
    if (!isMode(mode) || (!legacy && !isContext(record.context)) || !['started', 'prepared', 'blocked'].includes(outcome) ||
        (mode === 'start' ? !isBarrier(barrier) : barrier !== null)) return null;
    if (support === 'independent') {
      if (strategy !== null || help !== null) return null;
    } else if (support !== 'guided' || !methods[methodGroup(mode, barrier)].some(item => item[0] === strategy) ||
        (help !== null && !known(ratings, help))) return null;
    return { id, at, day, barrier, outcome, support, strategy, help, ...(!legacy && { mode, context: record.context }) };
  }
  // Legacy learning feedback supplies a weaker prior only for the study context.
  function recent(records, { mode, context, barrier }) {
    return records.filter(item => item.mode === mode && item.context === context && item.barrier === barrier)
      .sort((a, b) => b.at.localeCompare(a.at)).slice(0, 12);
  }
  function recommended(state, records) {
    const history = recent(records, state);
    const older = state.mode === 'start' && state.context === 'study'
      ? records.filter(item => !item.mode && item.barrier === state.barrier).slice(-12) : [];
    const score = id => {
      const results = history.filter(item => item.strategy === id);
      const prior = older.filter(item => item.strategy === id);
      const value = item => ({started: 1, prepared: -.4, blocked: -1})[item.outcome] +
        (item.help === 'yes' ? .5 : item.help === 'no' ? -1.5 : 0);
      const evidence = results.length ? results : prior;
      return (results.length ? 1 : .35) * evidence.reduce((sum, item) => sum + value(item), 0) / (2 + evidence.length);
    };
    const entries = methods[methodGroup(state.mode, state.barrier)].filter(([id]) => !state.tried.includes(id));
    return entries.map(([id]) => ({ id, score: score(id) })).sort((a, b) => b.score - a.score)[0] || null;
  }
  function canFade(state, records) {
    const results = recent(records, state).slice(0, 2);
    return !state.tried.length && results.length === 2 && results.every(item => item.outcome === 'started' && item.help !== 'no');
  }
  const outcomeName = (goal, outcome) => goal[({started: 'success', prepared: 'prepared', blocked: 'blocked'})[outcome]];
  function describe(record) {
    const goal = goals[record.mode || 'start'];
    const strategy = methods[methodGroup(record.mode || 'start', record.barrier)].find(([id]) => id === record.strategy);
    return {
      label: goal.label,
      title: (record.mode ? strategy?.[1] : legacyNames[record.strategy]) || '自主尝试',
      detail: [record.mode ? contexts[record.context].label : '学习（早期记录）',
        ...(record.barrier ? [barriers[record.barrier][0]] : []),
        record.support === 'independent' ? '本轮自主尝试' : '方法反馈：' + (ratings[record.help] || '未评价')].join(' · '),
      outcome: outcomeName(goal, record.outcome)
    };
  }
  function effectiveMethods(records) {
    const seen = new Set();
    const effective = [];
    for (const record of [...records].sort((a, b) => b.at.localeCompare(a.at))) {
      if (!record.mode || !record.strategy || !record.help || record.help === 'neutral') continue;
      const key = [record.mode, record.context, record.barrier, record.strategy].join('|');
      if (seen.has(key)) continue;
      seen.add(key);
      if (record.outcome === 'started' && record.help === 'yes') {
        const {title} = describe(record);
        effective.push({record, title, context: contexts[record.context].label,
          situation: record.barrier ? barriers[record.barrier][0] : goals[record.mode].label});
      }
      if (effective.length === 6) break;
    }
    return effective;
  }

  const phases = ['barrier', 'light', 'action', 'independent', 'outcome', 'help', 'reassess', 'done', 'rest'];
  const reasons = ['change', 'prepared', 'blocked', 'no'];
  function normalizeDraft(value) {
    if (!value || value.version !== 1 || !safeId(value.id) || !isMode(value.mode) || !isContext(value.context) ||
        !phases.includes(value.phase) || !Array.isArray(value.tried) || value.tried.length > 12) return null;
    const { id, phase, mode, context, barrier, strategy, support, reason } = value;
    const activePhase = phase === 'rest' ? value.from : phase;
    if (!phases.includes(activePhase) || activePhase === 'rest') return null;
    if (mode === 'start' ? (barrier !== null && !isBarrier(barrier)) : barrier !== null) return null;
    if (mode === 'start' && barrier === null && !['barrier', 'rest'].includes(phase)) return null;
    if (phase === 'barrier' && mode !== 'start') return null;
    const validTried = mode === 'start' ? Object.keys(barriers).flatMap(key => methods[key]) : methods[methodGroup(mode, null)];
    if (!value.tried.every(id => validTried.some(([method]) => method === id))) return null;
    const candidates = methods[methodGroup(mode, barrier)] || [];
    if (strategy !== null && !candidates.some(([id]) => id === strategy)) return null;
    if (!['guided', 'independent', null].includes(support) || (reason !== null && !reasons.includes(reason))) return null;
    if ((['light', 'action', 'help'].includes(activePhase) || (activePhase === 'outcome' && support === 'guided')) && !strategy) return null;
    if (activePhase === 'outcome' && !support) return null;
    const report = normalize(value.report);
    if (['help', 'done'].includes(activePhase) && (!report || report.mode !== mode || report.context !== context ||
        report.barrier !== barrier || report.strategy !== strategy || report.support !== support || report.outcome !== 'started')) return null;
    return { version: 1, id, phase, mode, context, barrier, strategy, support, reason, report,
      ...(safeId(value.taskId) && { taskId: value.taskId }),
      tried: [...new Set(value.tried)], from: phase === 'rest' ? value.from : null };
  }
  function nextAction(state, records, allowFade = false) {
    const choice = recommended(state, records);
    if (!choice) return { ...state, phase: 'reassess', strategy: null, support: null };
    return { ...state, phase: allowFade && canFade(state, records) ? 'light' : 'action', strategy: choice.id,
      support: 'guided', reason: null, report: null };
  }
  function begin(mode, id, records, seed) {
    const barrier = mode === 'start' && isBarrier(seed?.barrier) ? seed.barrier : null;
    const context = isContext(seed?.context) ? seed.context : 'general';
    const state = {version: 1, id, mode, context, barrier, phase: 'barrier', strategy: null,
      tried: [], support: null, reason: null, report: null, from: null, ...(safeId(seed?.taskId) && {taskId: seed.taskId})};
    if (mode === 'start' && !barrier) return state;
    const chosen = methods[methodGroup(mode, barrier)].find(([strategy]) => strategy === seed?.strategy);
    if (chosen) return {...state, phase: 'action', strategy: chosen[0], support: 'guided'};
    const next = nextAction(state, records, !seed || !!seed.adaptive);
    return seed?.rest && mode === 'recover' ? {...next, phase: 'rest', from: next.phase} : next;
  }
  const used = state => state.strategy ? [...new Set([...state.tried, state.strategy])] : state.tried;
  function reduce(state, event, records) {
    const change = patch => ({ ...state, ...patch });
    const { phase, mode } = state;
    switch (event.type) {
      case 'context':
        if (!['barrier', 'action', 'light'].includes(phase) || !isContext(event.value) || state.context === event.value) break;
        return phase === 'barrier' ? change({context: event.value, tried: []}) :
          nextAction(change({context: event.value, tried: []}), records, true);
      case 'barrier':
        if (mode === 'start' && ['barrier', 'reassess'].includes(phase) && isBarrier(event.value)) {
          return nextAction(change({barrier: event.value}), records, phase === 'barrier');
        }
        break;
      case 'hint':
        if (phase === 'light') return change({phase: 'action'});
        break;
      case 'independent':
        if (phase === 'light' || (phase === 'barrier' && !state.tried.length)) {
          return change({phase: 'independent', barrier: mode === 'start' ? state.barrier || 'unclear' : null, strategy: null, support: 'independent'});
        }
        break;
      case 'outcome':
        if (['action', 'independent'].includes(phase)) return change({phase: 'outcome'});
        break;
      case 'result': {
        const direct = ['action', 'independent'].includes(phase) && event.value === 'started';
        if ((!direct && phase !== 'outcome') || !['started', 'prepared', 'blocked'].includes(event.value)) break;
        const report = { ...event.record, mode, context: state.context, barrier: state.barrier, support: state.support,
          strategy: state.strategy, outcome: event.value, help: null };
        return change({report, reason: event.value === 'started' ? null : event.value, tried: used(state),
          phase: event.value !== 'started' ? 'reassess' : state.support === 'guided' ? 'help' : 'done'});
      }
      case 'rate':
        if (phase === 'help' && known(ratings, event.value)) {
          return change({report: {...state.report, help: event.value}, phase: event.value === 'no' ? 'reassess' : 'done', reason: event.value === 'no' ? 'no' : null});
        }
        break;
      case 'change':
        if (phase === 'action') return change({phase: 'reassess', reason: 'change', tried: used(state)});
        break;
      case 'retry':
        if (phase === 'reassess') return nextAction(state, records);
        break;
      case 'adjust':
        if (phase === 'reassess' && alternateMethods[mode]?.some(([, id]) => id === event.value) && !state.tried.includes(event.value)) {
          return change({phase: 'action', strategy: event.value, support: 'guided', reason: null, report: null});
        }
        break;
      case 'reselect':
        if (mode === 'start' && phase === 'reassess') return change({phase: 'barrier', barrier: null, strategy: null, report: null, support: null});
        break;
      case 'rest':
        if (phase !== 'rest') return change({phase: 'rest', from: phase});
        break;
      case 'back':
        if (phase === 'rest') return change({phase: state.from, from: null});
        if (phase === 'outcome') return change({phase: state.support === 'guided' ? 'action' : 'independent'});
        break;
    }
    return state;
  }

  function taskAction(strategy, text, task) {
    if (!task?.next) return text;
    const next = '「' + task.next + '」';
    const actions = {
      'recall-one': '只做' + next + '里能马上留下痕迹的一点。做完再决定是否继续。',
      'one-line': '把' + next + '再缩小，定一个你能立刻做到的停点。只做那一处。',
      'rough-guess': '从' + next + '挑一个能撤回的动作，先做一个不用交付的版本。',
      'locate': '照着上次留下的下一步做一点：' + next + '。',
      'park': '给分心的事记一个词。然后只回来做' + next + '里的一点。',
      'trace': '找到上次用的东西或留下的痕迹，对照' + next + '，只接紧挨着的一步。',
      'unblock': '看着' + next + '，只找一件挡在前面的事。缺信息就先发出一个具体问题。'
    };
    return actions[strategy] || text;
  }
  function mount({root, heading, records, commit, newRecord, layout, leave, currentTask, keepStep, returnToTask, pauseTimer, parkDistraction}) {
    let state;
    let showContexts = false;
    function element(tag, value = '', cls) {
      const node = document.createElement(tag);
      node.textContent = value;
      if (cls) node.className = cls;
      return node;
    }
    function button(label, run, cls = 'secondary') {
      const current = state;
      const node = element('button', label, cls);
      node.type = 'button';
      node.addEventListener('click', () => { if (state === current && node.isConnected) run(); });
      return node;
    }
    const eventButton = (label, type, value, cls) => button(label, () => send({type, value}), cls);
    const group = (cls, nodes) => {
      const row = element('div', '', cls);
      row.append(...nodes);
      return row;
    };
    const options = (...items) => group('quick-choices', items);
    const actions = (...items) => group('start-actions', items);
    const contextLine = () => {
      const details = element('details', '', 'guide-context');
      details.open = showContexts;
      details.append(element('summary', '场景：' + contexts[state.context].label));
      const choices = Object.entries(contexts).map(([id, {label}]) => {
        const item = button(label, () => {
          if (id !== state.context) {
            showContexts = false;
            send({type: 'context', value: id});
          }
        });
        item.setAttribute('aria-pressed', String(state.context === id));
        return item;
      });
      details.addEventListener('toggle', () => { if (details.isConnected) showContexts = details.open; });
      details.append(group('suggest-list', choices));
      return details;
    };
    const controls = (...items) => actions(...items,
      eventButton('先休息', 'rest', null, 'text-button'), button('稍后继续', leave, 'text-button'));
    function finish() {
      if (commit(null, null, state)) {
        state = null;
        leave();
      }
    }
    function send(event) {
      const next = reduce(state, event.type === 'result' ? {...event, record: newRecord()} : event, records());
      if (next === state) return;
      const record = ['result', 'rate'].includes(event.type) ? next.report : null;
      if (commit(next, record, state)) {
        state = next;
        if (next.phase === 'rest') pauseTimer();
        render();
      }
    }
    function render() {
      const { mode, context, barrier, phase, strategy, reason, report } = state;
      const goal = goals[mode];
      const profile = contexts[context];
      const orientation = (includeContext = true) => [
        ...(includeContext ? [profile.label] : []), ...(barrier ? [barriers[barrier][0]] : [])
      ].join(' · ');
      const base = element('p', orientation(), 'guide-orientation muted');
      let title;
      let content;
      switch (phase) {
        case 'barrier':
          title = '开始前，哪一步最卡？';
          content = [element('p', '选最接近的一项。', 'muted'),
            options(...Object.entries(barriers).map(([id, [label]]) => eventButton(label, 'barrier', id))),
            contextLine(), controls(...(!state.tried.length ? [eventButton('我想自己试一步', 'independent', null, 'text-button')] : []))];
          break;
        case 'light':
          title = '这次，可以先自己试';
          content = [element('p', '在类似情况下，最近两次都达到了你想要的结果。'),
            ...(currentTask()?.next ? [element('p', '下一步：' + currentTask().next, 'guide-orientation muted')] : []),
            actions(eventButton('我自己试', 'independent', null, 'primary'), eventButton('看一个提示', 'hint')),
            contextLine(), controls()];
          break;
        case 'action': {
          const [, name, action] = methods[methodGroup(mode, barrier)].find(([id]) => id === strategy);
          title = mode === 'attention' ? '接上刚才那一下' : '先试这一小步';
          const card = element('div', '', 'start-action guided-callout');
          const candidate = currentTask();
          const task = ['start', 'attention', 'organize'].includes(mode) && (!state.taskId || candidate?.id === state.taskId) ? candidate : null;
          const text = taskAction(strategy, action(profile), task);
          card.append(element('h2', name));
          if (task) {
            card.append(element('p', task.name, 'muted'));
            if (task.progress) card.append(element('p', '已做到：' + task.progress, 'muted'));
            if (task.next && !text.includes(task.next)) card.append(element('p', '下一步：' + task.next, 'muted'));
          }
          card.append(element('p', text, 'guide-action-text'));
          content = [...(barrier ? [element('p', orientation(false), 'guide-orientation muted')] : []), card,
            actions(eventButton(goal.success, 'result', 'started', 'primary'), eventButton('还没做成', 'outcome')),
            controls(eventButton('换一种做法', 'change', null, 'text-button')), contextLine()];
          if (mode === 'start' && task && !task.next) content.push(actions(button('记为下一步', () => keepStep(action(profile)), 'text-button')));
          if (mode === 'start' && !candidate) content.push(actions(button('记为下一步', () => keepStep(action(profile)), 'text-button')));
          if (strategy === 'park') content.push(actions(button('暂存这个念头', parkDistraction, 'text-button')));
          break;
        }
        case 'independent':
          title = '用自己的办法试一下';
          content = [base, element('p', goal.check), actions(eventButton(goal.success, 'result', 'started', 'primary'),
            eventButton('还没做成', 'outcome')), controls()];
          break;
        case 'outcome':
          title = '刚才实际做到了什么？';
          content = [base, element('p', goal.check, 'muted'), options(
            eventButton(goal.success, 'result', 'started'), eventButton(goal.prepared, 'result', 'prepared'),
            eventButton(goal.blocked, 'result', 'blocked')), controls(eventButton('返回这一步', 'back', null, 'text-button'))];
          break;
        case 'help':
          title = '这个方法帮得上忙吗？';
          content = [element('p', '实际结果已记下。你可以跳过方法反馈。'), options(eventButton('有帮助', 'rate', 'yes'),
            eventButton('说不清', 'rate', 'neutral'), eventButton('没帮助，换个办法', 'rate', 'no')),
            actions(button('我自己接着做', finish, 'text-button'))];
          break;
        case 'reassess': {
          title = '刚才卡在了哪一步？';
          const message = reason === 'change' ? '可以先换一种做法。这一步还没有记结果。' : '实际结果已记下。你可以换一个做法，也可以到这里。';
          const alternatives = [];
          const fallback = recommended(state, records()) && eventButton(mode === 'start' ? '同一个卡点，换个方法' : '试另一种方法', 'retry', null, 'text-button');
          let more;
          if (mode === 'start') {
            for (const id of barriers[barrier].slice(1)) {
              if (id !== 'energy' && recommended({...state, barrier: id}, records())) alternatives.push(eventButton(choiceNames[id], 'barrier', id));
            }
            more = element('details', '', 'guide-context');
            more.append(element('summary', '还有别的卡点'), options(...alternatives.splice(2), eventButton('是别的卡点', 'reselect')));
          }
          for (const [label, id] of alternateMethods[mode] || []) {
            if (!state.tried.includes(id)) alternatives.unshift(eventButton(label, 'adjust', id));
          }
          content = [base, element('p', message), ...(alternatives.length ? [options(...alternatives)] : []),
            ...(fallback ? [actions(fallback)] : []), ...(more ? [more] : []),
            ...(currentTask() ? [actions(button('回到任务停点', returnToTask, 'text-button'))] : []),
            actions(eventButton('先休息', 'rest', null, 'text-button'), button('结束这次', finish, 'text-button'), button('稍后继续', leave, 'text-button'))];
          break;
        }
        case 'done':
          title = outcomeName(goal, report.outcome);
          content = [element('p', '结果已记在本机。可以接着做，也可以到这里。'), actions(button('完成这次', finish, 'primary'))];
          break;
        case 'rest':
          title = '先停在这里';
          content = [element('p', '把目光从屏幕移开，松开手，或喝一口水。等想回来，再决定要不要继续。'),
            actions(button('稍后继续', leave, 'primary'), eventButton('回到刚才', 'back'), button('结束这次', finish, 'text-button'))];
          break;
      }
      layout(() => {
        root.dataset.phase = phase;
        root.dataset.guide = mode;
        root.dataset.context = context;
        root.dataset.strategy = strategy || '';
        heading.textContent = title;
        root.replaceChildren(...content);
      });
    }
    return {
      open(draft) {
        state = draft;
        showContexts = false;
        render();
      },
      close() { state = null; },
      rest() { if (state) send({type: 'rest'}); },
      back() { state && ['outcome', 'rest'].includes(state.phase) ? send({type: 'back'}) : leave(); }
    };
  }

  globalThis.ClearStepStart = {normalize, normalizeDraft, begin, describe, effectiveMethods, goals, mount};
})();
