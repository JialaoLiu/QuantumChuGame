;(() => {
  const fetchScene = (key) => import('./maps/' + key + '.js')
  let current
  async function activate(key, socket) {
    if (key === current) return
    const [scene] = await Promise.all([fetchScene(key), document.fonts.load('700 36px Noto')])
    if (socket && socket !== ws) return
    display?.dispose()
    MAPS[0] = scene.layout
    loadMap()
    thumbs[choices.indexOf(key)] = scene.preview
    previews = null
    display = scene.create(cv, mobile)
    project = display.project
    current = key
    size()
  }
  const localMenu = menu,
    localUpdate = update,
    localPresent = present,
    localNames = nick.slice()
  let resultTimer,
    finishAt = 0,
    held = 0,
    ws,
    state,
    active = false,
    wanted = false,
    practice = false,
    epoch = -1,
    retry,
    attempt = 0,
    lastHeard = 0
  let seq = 0,
    pending = [],
    frames = [],
    latest,
    clock = 0,
    lastSend = 0,
    offsetX = 0,
    offsetZ = 0,
    localSwing = 0,
    firstFrame = true,
    lastUse = false,
    lastX = 0,
    lastZ = 0,
    stepPhase = new Map()
  const banner = document.createElement('div')
  banner.id = 'netBanner'
  banner.hidden = true
  document.body.append(banner)
  function message(t) {
    banner.textContent = t
    banner.hidden = !t
  }
  const netStatus = document.createElement('div')
  netStatus.id = 'netStatus'
  netStatus.hidden = true
  netStatus.innerHTML = '<i></i><span>重连中</span>'
  document.body.append(netStatus)
  const reconnecting = (on) => {
    netStatus.hidden = !on
    document.body.classList.toggle('reconnecting', !!on)
  }
  function send(m) {
    if (ws?.readyState === 1) ws.send(JSON.stringify(m))
  }
  const command = (type) => send({ type })
  function save(k, v) {
    try {
      localStorage.setItem('spy-' + k, v)
    } catch {}
  }
  function read(k) {
    try {
      return localStorage.getItem('spy-' + k) || ''
    } catch {
      return ''
    }
  }
  function stop() {
    clearTimeout(resultTimer)
    finishAt = 0
    wanted = active = false
    clearTimeout(retry)
    clearTimeout(directoryTimer)
    toggleDrawer(false)
    document.body.classList.remove('inMatch')
    $('stop').setAttribute('aria-label', '暂停')
    command('leave')
    const socket = ws
    ws = null
    socket?.close()
    viewer = 0
    nick.splice(0, 8, ...localNames)
    state = latest = null
    epoch = -1
    setMusic('waltz')
    message('')
    reconnecting(false)
    resetChatSession()
    reset()
    $('hud').classList.remove('net')
  }
  function page(html, yard = false) {
    if (!yard) leaveYard()
    restMusic(false)
    document.body.classList.remove('inMatch')
    toggleDrawer(false)
    paused = true
    screenName = 'home'
    document.exitPointerLock?.()
    reset()
    $('hud').hidden = true
    $('menu').hidden = false
    $('menu').className = 'table'
    $('mute').className = 'ic'
    $('panel').innerHTML = html
  }
  let roomCode = '',
    directoryTimer,
    newRoom = false
  const requested = () => new URL(location.href).searchParams.get('room') || ''
  function setLink(code) {
    const url = new URL(location.href)
    if (code) url.searchParams.set('room', code)
    else url.searchParams.delete('room')
    history.replaceState(null, '', url)
    roomCode = code
  }
  async function directory() {
    clearTimeout(directoryTimer)
    const box = $('rooms')
    if (!box || wanted) return
    try {
      const entries = await (await fetch('./rooms', { cache: 'no-store' })).json()
      if (box !== $('rooms') || wanted) return
      const html = entries
        .map(
          (r) =>
            '<button data-code="' +
            r.code +
            '" ' +
            (r.full ? 'disabled' : '') +
            '><b>' +
            r.code +
            '</b><span>' +
            r.count +
            ' 人</span><em class="' +
            (r.playing ? 'busy' : '') +
            '">' +
            (r.full ? '已满' : r.playing ? '在玩' : '等人') +
            '</em></button>',
        )
        .join('')
      const content = html || '<p>还没有房间，开一间吧</p>'
      if (content !== box.innerHTML) box.innerHTML = content
    } catch {
      box.textContent = '正在刷新…'
    }
    directoryTimer = setTimeout(directory, 2600)
  }
  function login(invite = '') {
    if (typeof invite !== 'string') invite = ''
    stop()
    restMusic(false)
    practice = false
    setLink(invite)
    page(`<main class="entry">
      <div class="hello"><h1>间谍过家家</h1>
      <form id="enter" novalidate>
      <input id="nickname" maxlength="7" placeholder="你的名字" aria-label="你的名字" autocomplete="nickname">
      <input id="code" inputmode="numeric" maxlength="6" placeholder="输入六位房间号" aria-label="房间号" hidden>
      <div class="pair"><button type="button" id="create">开房间</button><button id="join">加入房间</button></div>
      <button type="button" id="solo">单机练习</button>
      </form></div>
      <aside><h2>找朋友 <small>点房间就能进</small></h2><div id="rooms"></div></aside>
    </main>`)
    $('nickname').value = read('name')
    $('nickname').oninput = () => message('')
    function enter(create, code) {
      const name = $('nickname').value.trim()
      if (!create) {
        $('code').hidden = false
        $('code').value = code
        if (!/^\d{6}$/.test(code)) {
          $('code').focus()
          return
        }
      }
      if (!name) {
        $('nickname').focus()
        return message('先起个名字')
      }
      if (wanted) return
      save('name', name)
      roomCode = code
      newRoom = create
      wanted = true
      wake()
      connect()
    }
    $('enter').onsubmit = (e) => {
      e.preventDefault()
      enter(false, $('code').value.trim())
    }
    $('create').onclick = () => enter(true, '')
    $('rooms').onclick = (e) => {
      const row = e.target.closest('[data-code]')
      if (row) enter(false, row.dataset.code)
    }
    if (invite) {
      $('code').hidden = false
      $('code').value = invite
      $('create').hidden = true
      $('join').textContent = '进入朋友的房间'
      $('nickname').placeholder = '起个名字，一起玩'
    }
    directory()
    $('solo').onclick = async () => {
      stop()
      setLink('')
      practice = true
      mapI = -1
      thumbs.length = choices.length
      await activate('market')
      round = 0
      rounds = series(5, false, Math.random, 0)
      setup()
      localMenu('choose')
    }
  }
  prepareMap = (i) => activate(choices[i])
  const chooseLocal = choose
  choose = function () {
    chooseLocal()
    document.querySelectorAll('.map').forEach((b, i) => {
      if (!thumbs[i]) b.style.backgroundImage = 'linear-gradient(140deg,#716de0,#43b9ad)'
    })
    $('begin').onclick = async () => {
      $('begin').disabled = true
      if (practice) await start()
    }
  }
  function connect() {
    if (!wanted || document.hidden) return
    clearTimeout(retry)
    clearTimeout(resultTimer)
    finishAt = 0
    active = false
    paused = true
    reset()
    const u = new URL('socket', location.href)
    u.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
    const old = ws,
      socket = (ws = new WebSocket(u))
    old?.close()
    socket.binaryType = 'arraybuffer'
    if (state && state.room) reconnecting(true)
    else message('正在进入房间…')
    socket.onopen = () => {
      if (ws === socket) send({ type: 'join', name: read('name'), create: newRoom, room: roomCode })
    }
    let chain = Promise.resolve()
    socket.onmessage = (e) => {
      chain = chain
        .then(() => dispatch(e))
        .catch((err) => {
          console.error(err)
          if (ws === socket) socket.close()
        })
    }
    async function dispatch(e) {
      if (ws !== socket) return
      lastHeard = performance.now()
      if (typeof e.data !== 'string') return receive(unpack(e.data))
      const m = JSON.parse(e.data)
      if (m.type === 'error') {
        reconnecting(false)
        login(m.text.includes('名字') ? roomCode : '')
        message(m.text)
        return
      }
      if (m.type === 'time') {
        if ($('left')) $('left').textContent = remain(m.left)
        return
      }
      if (m.type === 'plaza') return receiveYard(m)
      if (m.type === 'chat') return receiveChat(m)
      if (m.type !== 'table') return
      if (m.phase === 'play' && m.seat >= 0) leaveYard()
      newRoom = false
      if (requested() !== m.room) setLink(m.room)
      else roomCode = m.room
      if (m.phase === 'play' && m.seat >= 0 && m.scene !== current) {
        active = false
        paused = true
        message('正在换地图…')
        await activate(m.scene, socket)
        if (ws !== socket) return
      }
      if (m.next) { fetchScene(m.next).catch(() => {}); prefetchMusic(m.next) }

      message('')
      reconnecting(false)
      attempt = 0
      state = m
      if (m.phase === 'play' && m.seat >= 0) setMusic(m.scene)
      else setMusic('waltz', m.next || m.chosen || m.scene)
      queueMicrotask(updateChatUI)
      viewer = m.seat
      coop = m.coop
      n = m.n
      round = m.round
      if (m.names || m.labels) nick.splice(0, n, ...(m.names || m.labels))
      lastCards = ''
      if (m.phase === 'end' && active && latest && !paused) {
        if (!finishAt) {
          finishAt = performance.now() + 1050
          resultTimer = setTimeout(() => {
            active = false
            epoch = -1
            finishAt = 0
            showTable()
          }, 1050)
        }
        return
      }
      clearTimeout(resultTimer)
      finishAt = 0
      if (m.phase === 'play' && viewer >= 0) {
        if (!active || epoch !== m.epoch) {
          paused = true
          reset()
          epoch = m.epoch
          firstFrame = true
          active = true
          latest = null
          reset()
          held = seq = 0
          frames = []
          pending = []
          lastSend = localSwing = offsetX = offsetZ = 0
          lastUse = false
          rounds = Array(m.total)
          document.body.classList.add('inMatch')
          $('stop').setAttribute('aria-label', '菜单')
          $('hud').classList.add('net')
        }
        return
      }
      active = false
      epoch = -1
      showTable()
    }
    socket.onclose = (e) => {
      if (ws !== socket || !wanted) return
      if (e.code === 4001) {
        reconnecting(false)
        login()
        message('这个座位已在另一页打开')
        return
      }
      reset()
      active = false
      paused = true
      reconnecting(true)
      retry = setTimeout(connect, Math.min(4000, 400 * 2 ** attempt++))
    }
  }
  const padRoom = document.createElement('div')
  padRoom.id = 'yardPad'
  padRoom.innerHTML =
    '<div id="tags"></div><div id="yardChat"></div><div id="joyRoom"><i></i></div><button id="roomGas">放屁<small>F</small></button><button id="roomHit">敲<small>E</small></button>'
  document.body.append(padRoom)
  let garden,
    prevFrame,
    nowFrame,
    received = 0,
    renderId,
    drawAt = 0,
    lastMove = 0,
    gasTime = 0,
    stickId = null,
    stickX = 0,
    stickZ = 0,
    resultKey = '',
    resultAt = 0
  const yardKeys = new Set(),
    joy = $('joyRoom')
  function drive(hit = false, gas = false) {
    if (screenName !== 'room') return
    const key = (a, b) => Number(yardKeys.has(a) || yardKeys.has(b))
    const x = stickX + key('KeyD', 'ArrowRight') - key('KeyA', 'ArrowLeft')
    const z = stickZ + key('KeyS', 'ArrowDown') - key('KeyW', 'ArrowUp')
    send({ type: 'move', x, z, hit, gas })
    lastMove = x || z ? performance.now() : 0
  }
  function release() {
    stickId = null
    stickX = stickZ = 0
    yardKeys.clear()
    joy.firstChild.style.transform = ''
    if (lastMove) drive()
    lastMove = 0
  }
  function leaveYard() {
    cancelAnimationFrame(renderId)
    release()
    document.body.classList.remove('inYard')
  }
  addEventListener('blur', release)
  addEventListener('keydown', (e) => {
    if (screenName !== 'room' || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable || e.metaKey || e.ctrlKey) return
    if (!/^(Key[WASDEF]|Arrow(Up|Down|Left|Right))$/.test(e.code)) return
    e.preventDefault()
    if (e.repeat) return
    yardKeys.add(e.code)
    drive(e.code === 'KeyE', e.code === 'KeyF')
  })
  addEventListener('keyup', (e) => {
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return
    if (yardKeys.delete(e.code)) drive()
  })
  function dragStick(e) {
    if (e.pointerId !== stickId) return
    const r = joy.getBoundingClientRect(),
      dx = e.clientX - r.left - r.width / 2,
      dz = e.clientY - r.top - r.height / 2
    const scale = Math.max(r.width * 0.34, Math.hypot(dx, dz))
    stickX = dx / scale
    stickZ = dz / scale
    joy.firstChild.style.transform =
      'translate(' + stickX * r.width * 0.3 + 'px,' + stickZ * r.width * 0.3 + 'px)'
    if (performance.now() - lastMove > 52) drive()
  }
  joy.onpointerdown = (e) => {
    if (stickId !== null) return
    stickId = e.pointerId
    joy.setPointerCapture(stickId)
    dragStick(e)
  }
  joy.onpointermove = dragStick
  joy.onlostpointercapture = (e) => {
    if (e.pointerId === stickId) release()
  }
  $('roomHit').onpointerdown = () => drive(true)
  $('roomGas').onpointerdown = () => drive(false, true)
  function receiveYard(m) {
    if (screenName !== 'room' || !state?.yard) return
    prevFrame = nowFrame
    nowFrame = m
    received = performance.now()
    const [x, z] = m.actors[state.yard.me]
    for (const event of m.events) {
      hear(event, { x, z })
      if (event.kind === 'gas' && Math.hypot(x - event.x, z - event.z) < 0.7) gasTime = received + 10000
    }
  }
  function renderYard(now) {
    if (screenName !== 'room' || !state?.yard || !display) return
    renderId = requestAnimationFrame(renderYard)
    if (lastMove && now - lastMove > 180) drive()
    if (now - received > 216 && now - drawAt < 116) return
    drawAt = now
    const yard = state.yard
    if (garden?.renderer !== display.renderer) garden = Market.plaza(display.renderer, yard.props)
    const interval = Math.min(195, Math.max(60, (nowFrame.t - prevFrame.t) * 1000))
    const blend = Math.min(1, Math.max(0, (now - received) / interval))
    const mix = (a, b) => a + (b - a) * blend
    const actors = nowFrame.actors.map((p, i) => {
      const q = prevFrame.actors[i],
        d = p[2] - q[2]
      return [
        mix(q[0], p[0]),
        mix(q[1], p[1]),
        q[2] + Math.atan2(Math.sin(d), Math.cos(d)) * blend,
        mix(q[3], p[3]),
        mix(q[4], p[4]),
        p[5] > q[5] ? p[5] : mix(q[5], p[5]),
        p[6],
        p[3] !== q[3] && now - received < interval + 45 ? 1 : 0,
      ]
    })
    const ball = nowFrame.ball.map((v, i) => mix(prevFrame.ball[i], v))
    const points = garden.draw({ ...nowFrame, actors, ball }, yard.labels, now / 1000, plazaChatView())
    const placed = []
    points.forEach(([x, y], i) => {
      const tag = $('tags').children[i],
        w = tag.offsetWidth,
        h = tag.offsetHeight
      x = Math.max(w / 2 + 3, Math.min(innerWidth - w / 2 - 3, x))
      for (const a of placed) if (Math.abs(a.x - x) < (a.w + w) / 2 && Math.abs(a.y - y) < h) y = a.y - h - 1
      placed.push({ x, y, w })
      tag.style.transform = 'translate(' + Math.round(x - w / 2) + 'px,' + Math.round(y - h) + 'px)'
    })
    drawYardChat(yard, points, now)
    const left = Math.ceil((gasTime - now) / 1000),
      gas = $('roomGas')
    if (gas.disabled !== left > 0) gas.disabled = left > 0
    const text = left > 0 ? left + 's' : '放屁'
    if (gas.firstChild.nodeValue !== text) gas.firstChild.nodeValue = text
    if (now > resultAt) $('recap')?.classList.add('compact')
  }
  function enterYard(s) {
    document.body.classList.add('inYard')
    $('tags').replaceChildren(
      ...s.yard.labels.map(([name, look, ready], i) => {
        const tag = document.createElement('span')
        tag.className = (ready ? 'prepared ' : '') + (s.yard.me === i ? 'myTag' : '')
        tag.textContent = (s.yard.me === i ? '我 · ' : '') + name
        return tag
      }),
    )
    prevFrame = nowFrame = s.yard.frame
    received = performance.now()
    cancelAnimationFrame(renderId)
    renderId = requestAnimationFrame(renderYard)
  }
  const mapTitles = ['超市', '教室', '海滩', '动物园', '西餐厅', '婚礼']
  const remain = (t) => Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0')
  function showTable() {
    const s = state,
      host = viewer >= 0 && s.host === viewer,
      playing = s.phase === 'play'
    const top = playing
      ? '正在玩 · <time id="left">' + remain(s.left) + '</time>'
      : s.results
        ? s.results.scene + ' · ' + (s.results.winner === 'spy' ? '捣蛋方赢了' : '保安赢了')
        : '集合啦'
    const mode = coop ? '一起捣蛋' : '抓人'
    const maps = choices
      .map(
        (k, i) =>
          '<option value="' +
          k +
          '" ' +
          (s.chosen === k ? 'selected' : '') +
          '>' +
          mapTitles[i] +
          '</option>',
      )
      .join('')
    setMusic('waltz', s.next || s.chosen || s.scene)
    if (s.results && resultKey !== s.room + '-' + s.epoch) {
      resultKey = s.room + '-' + s.epoch
      resultAt = performance.now() + 4800
    }
    const recap = s.results
      ? '<div id="recap" class="' +
        (performance.now() > resultAt ? 'compact' : '') +
        '"><div>' +
        top +
        '</div><div>' +
        s.results.names
          .map((name, i) => '<span>' + name + ' ' + s.results.scores[i] + ' 分</span>')
          .join('') +
        '</div></div>'
      : ''
    page(
      `<main class="hall">
      <header><div><small>房间号</small><strong>${s.room}</strong></div><button id="copy">复制链接</button><button id="leave">退出房间</button></header>
      ${recap}
      <footer>${
        playing
          ? '<p>' + top + ' · 下一局自动加入</p>'
          : `
      <div class="options">${
        host
          ? `
        <select id="mode" aria-label="玩法"><option value="0">抓人</option><option value="1" ${coop ? 'selected' : ''}>一起捣蛋</option></select>
        <select id="map" aria-label="地图"><option value="">自动轮换</option>${maps}</select>
        <div class="stepper"><button id="minus" ${s.n <= s.minimum ? 'disabled' : ''} aria-label="减少电脑">−</button>电脑 ${s.n - s.online.filter(Boolean).length}<button id="plus" ${s.n === 8 ? 'disabled' : ''} aria-label="增加电脑">＋</button></div>`
          : '<p>' + mode + ' · ' + (s.chosen ? mapTitles[choices.indexOf(s.chosen)] : '自动轮换') + '</p>'
      }</div>
      <div class="actions"><button id="ready" class="${s.mine ? '' : 'bright'}">${s.mine ? '取消准备' : '准备'}</button>${host ? '<button id="start" class="bright" ' + (s.ready ? '' : 'disabled') + '>开始</button>' : ''}</div>`
      }</footer>
    </main>`,
      true,
    )
    screenName = 'room'
    enterYard(s)
    $('leave').onclick = () => login()
    $('copy').onclick = async () => {
      const url = location.href
      try {
        await navigator.clipboard.writeText(url)
      } catch {
        const el = document.createElement('textarea')
        document.body.append(el)
        el.value = url
        el.select()
        el.setSelectionRange(0, url.length)
        const success = document.execCommand('copy')
        el.remove()
        if (!success) return message('请复制地址栏的链接')
      }
      if ($('copy')) $('copy').textContent = '已复制'
    }
    if (playing) return
    updateChatUI()
    $('ready').onclick = () => send({ type: 'ready', value: !s.mine })
    if (!host) return
    $('start').onclick = () => command('start')
    $('mode').onchange = (e) => send({ type: 'set', coop: e.target.value === '1' })
    $('map').onchange = (e) => send({ type: 'set', map: e.target.value })
    $('minus').onclick = () => send({ type: 'set', n: n - 1 })
    $('plus').onclick = () => send({ type: 'set', n: n + 1 })
  }
  const drawer = document.createElement('div')
  drawer.id = 'drawer'
  drawer.hidden = true
  drawer.innerHTML = '<button id="volume"></button><button id="backRoom">离开回大厅</button>'
  $('hud').append(drawer)
  function toggleDrawer(force) {
    drawer.hidden = force === undefined ? !drawer.hidden : !force
    if (!drawer.hidden) {
      document.exitPointerLock?.()
      reset()
      $('volume').textContent = mute ? '打开声音' : '关闭声音'
    }
  }
  $('volume').onclick = () => {
    $('mute').click()
    toggleDrawer(true)
  }
  $('backRoom').onclick = () => {
    toggleDrawer(false)
    command('back')
  }
  cv.addEventListener('pointerdown', (e) => {
    if (!drawer.hidden) {
      toggleDrawer(false)
      e.stopPropagation()
    }
  })
  const localInterrupt = interrupt
  interrupt = () => {
    if (active) reset()
    else localInterrupt()
  }
  menu = function (which) {
    if (which === 'home') {
      const invite = requested()
      if (!practice && /^\d{6}$/.test(invite) && read('name')) {
        roomCode = invite
        newRoom = false
        wanted = true
        page('<main class="connecting">正在进入房间… <button id="cancel">取消</button></main>')
        $('cancel').onclick = () => login()
        connect()
      } else login(invite)
      return
    }
    if (active && which === 'pause') {
      toggleDrawer()
      return
    }
    localMenu(which)
  }
  function transmit(x, z, use, gas, target) {
    const now = performance.now()
    if (ws?.readyState !== 1 || ws.bufferedAmount > 2048) return
    lastSend = now
    lastUse = use
    lastX = x
    lastZ = z
    const q = (v) => Math.round(v * 1000) / 1000
    send([epoch, ++seq, q(x), q(z), q(wrap(G.cy)), q(G.cp), +use, +gas, target ?? 0])
  }
  function predict(p, x, z, dt, turnTarget) {
    const d = Math.hypot(x, z)
    if (p.ghost && turnTarget != null) {
      const yaw = p.yaw ?? turnTarget
      p.yaw = yaw + wrap(turnTarget - yaw) * (1 - Math.exp(-dt / 0.045))
    }
    if (!d || p.stun) return
    const speed = p.ghost ? 4 : p.guard ? 3.26 : 2.64
    p.x += (dt * speed * x) / d
    p.z += (dt * speed * z) / d
    if (!p.ghost) constrain(p, MAP)
    else {
      p.x = clamp(p.x, -MAP.halfX + 0.46, MAP.halfX - 0.46)
      p.z = clamp(p.z, -MAP.halfZ + 0.46, MAP.halfZ - 0.46)
    }
  }
  function receive(v) {
    if (!active || v.round !== epoch) return
    const now = performance.now()
    v.alarms ??= []
    v.smoke ??= []
    if (!v.me.guard) v.ghosts ??= []
    v.cleaning ??= []
    const fresh = firstFrame || !latest || v.t - latest.t > 0.5
    const snap = fresh || v.me.ghost !== latest?.me.ghost
    if (fresh) {
      frames = []
      clock = v.t - 0.11
      pending = []
      G = { ...v, cy: v.me.yaw, cp: v.me.guard ? 0.11 : 0.27, cam: {} }
      previous = null
      ending = 0

      updCam(0)
    }
    const next = { ...v.me }
    pending = snap ? [] : pending.filter((a) => a.seq > v.ack)
    for (const c of pending) predict(next, c.x, c.z, 1 / 30)
    const soft = !snap && dist(G.me, next) < 1.5
    offsetX = soft ? G.me.x - next.x : 0
    offsetZ = soft ? G.me.z - next.z : 0
    next.x += offsetX
    next.z += offsetZ
    latest = v
    frames.push(v)
    if (frames.length > 7) frames.shift()
    Object.assign(G, v, { me: next })
    if (firstFrame) {
      firstFrame = false
      stepPhase.clear()
      play()
      updateChatUI()
    }
    if (!paused) {
      for (const p of v.me.guard ? [v.me, ...v.ppl] : v.ppl) {
        const phase = p.ph > Math.PI,
          previousPhase = stepPhase.get(p.token)
        stepPhase.set(p.token, phase)
        if (!p.mv || p.down || phase === previousPhase || previousPhase == null) continue
        const d = dist(p, v.me)
        if (bank && d < 5)
          playSample(
            'foot',
            +phase,
            0.097 * (1 - d / 5) ** 1.8,
            AC.currentTime,
            0.34,
            bus,
            d > 0.01 ? 0.7 * Math.sin(G.cy - angle(v.me, p)) : 0,
          )
      }
    }
    for (const e of v.events) {
      hear(e, next)
    }
  }
  update = function (dt) {
    if (!active) return localUpdate(dt)
    if (!latest) return
    if (finishAt) {
      localSwing = Math.max(0, localSwing - dt)
      for (const p of latest.ppl) if (p.down) p.fall = Math.min(1, (p.fall || 0) + dt * 1.55)
      for (const g of latest.ghosts || []) g.age += dt
      clock = latest.t
      return
    }
    if (!stick) {
      input.f = +(keys.KeyW || keys.ArrowUp || 0) - (keys.KeyS || keys.ArrowDown || 0)
      input.r = +(keys.KeyD || keys.ArrowRight || 0) - (keys.KeyA || keys.ArrowLeft || 0)
    }
    const [x, z] = steer(),
      a = G.me,
      use = !!(a.ghost ? input.haunt != null : input.use)
    if (
      Math.hypot(x - lastX, z - lastZ) > 0.5 ||
      performance.now() - lastSend > 47 ||
      use !== lastUse ||
      input.gas ||
      (a.ghost && use)
    )
      transmit(x, z, use, !!input.gas, input.haunt)
    if (use && !a.guard && !a.ghost && (a.job || a.rescue))
      held = Math.min((a.rescue ? 3 : 2.5) - 0.04, held + dt)
    else held = 0
    if (a.guard && use && !a.cool && !a.blind) localSwing = 0.6
    if (a.guard || a.ghost) input.use = false
    input.gas = false
    input.haunt = null
    localSwing = Math.max(0, localSwing - dt)
    pending.push({ x, z, seq })
    if (pending.length > 18) pending.shift()
    a.x -= offsetX * 0.38
    a.z -= offsetZ * 0.38
    offsetX *= 0.62
    offsetZ *= 0.62
    if (a.ghost) {
      let heading = G.cy
      const target = input.haunt != null && latest?.ppl.find((p) => p.token === input.haunt)
      if (target) heading = angle(a, target)
      if (use && !a.cool) a.cast = latest?.t ?? G.t
      a.mv = Math.hypot(x, z) > 0.001 ? 1 : 0
      if (a.mv) a.ph = (a.ph ?? 0) + dt * 4.4
      predict(a, x, z, dt, heading)
    } else predict(a, x, z, dt)
  }
  present = function (t, dt, k) {
    if (!active) return localPresent(t, dt, k)
    if (!latest) return
    const base = G
    const lag = latest.t - clock
    clock = clamp(clock + dt * clamp(1 + (lag - 0.16) * 1.9, 0.8, 1.25), frames[0].t, latest.t)
    const j = frames.findIndex((f) => f.t >= clock),
      cur = frames[j] || latest,
      old = frames[Math.max(0, j - 1)]
    const f = clamp((clock - old.t) / (cur.t - old.t || 1), 0, 1)
    const smooth = (p, q) => {
      if (!q || dist(p, q) > 2) return { ...p }
      const b = { ...p }
      for (const key of ['x', 'z', 'y', 'eye', 'pitch', 'swing', 'fall'])
        if (Number.isFinite(q[key]) && Number.isFinite(p[key])) b[key] = q[key] + (p[key] - q[key]) * f
      for (const key of ['yaw', 'ph']) if (p[key] != null) b[key] = q[key] + wrap(p[key] - q[key]) * f
      return b
    }
    const me = { ...base.me, blind: cur.me.blind ? Math.min(2, cur.me.blind + cur.t - clock) : 0 }
    predict(me, ...steer(), k / 30, null)
    if (me.guard) me.swing = localSwing
    if (me.ghost) me.haunt = undefined
    if (!me.guard && !me.ghost) me.hold = input.use ? Math.max(held, me.hold) : 0
    const ppl = cur.ppl.map((b) => {
      const p = smooth(
        b,
        old.ppl.find((a) => a.token === b.token),
      )
      if (p.token === me.token && !me.ghost) {
        p.x = me.x
        p.z = me.z
      }
      return p
    })
    const ghosts = cur.ghosts?.map((p) =>
      p.mine
        ? { ...p, x: me.x, z: me.z, yaw: me.yaw, mv: me.mv, ph: me.ph, cast: me.cast }
        : smooth(
            p,
            old.ghosts?.find((q) => (q.key ?? q.id) === (p.key ?? p.id)),
          ),
    )
    G = {
      ...base,
      me,
      animTime: clock,
      mechanism: cur.mechanism && {
        ...cur.mechanism,
        left: cur.mechanism.left ? Math.min(6, cur.mechanism.left + cur.t - clock) : 0,
      },
      shots: me.blind
        ? []
        : cur.shots.map((b) =>
            smooth(
              b,
              old.shots?.find((p) => p.key === b.key),
            ),
          ),
      ppl: me.blind ? [] : ppl,
      ghosts: me.ghost && !ghosts?.some((p) => p.mine) ? latest.ghosts : ghosts,
    }
    if (!me.guard) updCam(dt)
    aimTomato()
    frame(t)
    hud()
    G = base
    if (performance.now() - lastHeard > 4000 && ws?.readyState === 1) connect()
  }
  addEventListener('offline', () => {
    if (wanted) reconnecting(true)
  })
  addEventListener('online', () => {
    if (wanted) connect()
  })
  addEventListener('pageshow', (e) => {
    if (wanted && e.persisted) connect()
  })
  document.addEventListener('visibilitychange', () => {
    if (!wanted) return
    if (document.hidden) {
      clearTimeout(retry)
      const stale = ws
      ws = null
      stale?.close()
      active = false
      paused = true
    } else connect()
  })
  const LOBBY_PHRASES = ['快准备', '再来一局', '换张图', '等我一下', '刚才是你吧', '别敲我']
  const ROUND_PHRASES = ['救我', '保安来了', '快溜', '我去引开他', '这边安全', '最后一个了']
  const CHAT_MAX = 60
  const chatButton = document.createElement('button')
  chatButton.id = 'chatButton'
  chatButton.type = 'button'
  chatButton.setAttribute('aria-label', '聊天')
  chatButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm3 5.2h10V7.8H7v1.4Zm0 3.6h7v-1.4H7v1.4Z"/></svg><span id="chatBadge" hidden></span>'
  const chatPanel = document.createElement('section')
  chatPanel.id = 'chatPanel'
  chatPanel.hidden = true
  chatPanel.setAttribute('aria-label', '聊天')
  chatPanel.innerHTML = '<header><strong id="chatTitle">大厅群聊</strong><button id="chatClose" type="button" aria-label="关闭聊天">×</button></header><div id="chatLog"></div><div id="chatQuick"></div><form id="chatForm"><input id="chatInput" maxlength="60" placeholder="说点什么…" autocomplete="off" aria-label="聊天内容"><button id="chatSend" type="submit" aria-label="发送"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M2.6 20.4 22 12 2.6 3.6 3 10l12.5 2L3 14l-.4 6.4Z"/></svg></button></form>'
  const chatFlash = document.createElement('div')
  chatFlash.id = 'chatFlash'
  chatFlash.hidden = true
  document.body.append(chatButton, chatPanel, chatFlash)
  const CHAT_HAIR = ['#46213f', '#bd5620', '#282837', '#136778', '#603c29', '#973145', '#f5af38', '#293762', '#713ba6', '#c05388', '#38252f', '#a95826']
  const CHAT_CLOTH = ['#305bdf', '#f04363', '#219967', '#ffac18', '#9145d5', '#1ac5d2', '#b82c3a', '#ed6a26', '#415178', '#93c32b', '#dd47bb', '#138b97']
  const CHAT_SKIN = ['#ffca96', '#ffb891', '#d98550', '#ffdfba', '#f1a678', '#b76443', '#ffc096', '#ffca9d', '#c67744', '#ffb785', '#ffdf9f', '#dd915d']
  let chatOpen = false, chatScope = 'lobby', chatMessages = [], chatRoom = '', lastLobbyMid = 0, lastRoundMid = 0, lastSeen = 0, unread = 0,
    roundQueue = [], roundBusy = false, roundTimer
  const yardBubbles = [], bubbleMids = new Set()
  const seenKey = (room) => 'spy-chat-read-' + room
  function storedSeen(room) { try { return Number(localStorage.getItem(seenKey(room))) || 0 } catch { return 0 } }
  function saveSeen(room, value) { try { if (value > storedSeen(room)) localStorage.setItem(seenKey(room), String(value)) } catch {} }
  function chatName() { const y = state?.yard; return y && y.me >= 0 && y.labels?.[y.me] ? y.labels[y.me][0] : read('name') }
  function avatarSVG(look) { const k = ((Number(look) || 0) % 12 + 12) % 12; return '<svg viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="14" r="8" fill="' + CHAT_SKIN[k] + '"/><path d="M6.6 14C6.6 5 23.4 5 23.4 14 19 10.6 11 10.6 6.6 14Z" fill="' + CHAT_HAIR[k] + '"/><path d="M3.5 31C3.5 21.5 26.5 21.5 26.5 31Z" fill="' + CHAT_CLOTH[k] + '"/></svg>' }
  function renderChatLog() {
    const log = $('chatLog')
    if (!log) return
    const oldTop = log.scrollTop, stick = log.scrollHeight - log.scrollTop - log.clientHeight < 36
    log.replaceChildren()
    let previous = null, me = chatName()
    for (const m of chatMessages) {
      const mine = m.name === me, group = previous === m.name, row = document.createElement('div')
      row.className = 'chatRow ' + (mine ? 'mine' : 'other') + (group ? ' group' : '')
      if (!mine) {
        const look = state?.yard?.labels?.find((row) => row[0] === m.name)?.[1] ?? 0, avatar = document.createElement('span')
        avatar.className = 'chatAvatar'
        avatar.innerHTML = avatarSVG(look)
        row.append(avatar)
      }
      const body = document.createElement('div')
      body.className = 'chatBody'
      if (!mine) { const name = document.createElement('span'); name.className = 'chatAuthor'; name.textContent = m.name; body.append(name) }
      const bubble = document.createElement('div')
      bubble.className = 'chatBubble'
      bubble.textContent = m.text
      body.append(bubble)
      row.append(body)
      log.append(row)
      previous = m.name
    }
    log.scrollTop = stick ? log.scrollHeight : oldTop
  }
  function renderChatQuick(round) {
    const quick = $('chatQuick')
    quick.replaceChildren()
    for (const text of round ? ROUND_PHRASES : LOBBY_PHRASES) {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'chatPhrase'
      button.textContent = text
      button.onclick = () => { sendChat(text); if (active && state?.phase === 'play') openChat(false) }
      quick.append(button)
    }
    quick.scrollLeft = 0
  }
  function plazaChatView() {
    const choice = state?.chosen || ''
    if (!chatOpen || chatPanel.hidden || (active && state?.phase === 'play')) return { choice, shift: { x: 0, y: 0 } }
    const w = innerWidth, h = innerHeight, r = chatPanel.getBoundingClientRect()
    const span = Math.max(13.2, 8.2 / (w / h)), ppu = h / span
    if (w > h) return { choice, shift: { x: Math.max(0, w - r.left) / (2 * ppu), y: 0 } }
    return { choice, shift: { x: 0, y: Math.max(0, h - r.top) / (2 * ppu) } }
  }
  function layoutRoundChat() {
    const stop = $('stop'), status = $('status'); if (!stop || !status) return
    const a = stop.getBoundingClientRect(), b = status.getBoundingClientRect(), center = a.left + a.width / 2
    const compact = innerWidth <= 950 && innerWidth > innerHeight, cols = compact ? 3 : 1, gap = 12
    const right = Math.max(12, innerWidth - a.right)
    let w = compact ? 88 : Math.min(96, Math.max(70, a.right - b.right - 1))
    let top = a.bottom + 12
    const width = cols * w + gap * (cols - 1)
    if (cols > 1 && b.right > innerWidth - right - width && top < b.bottom + 4) top = b.bottom + 12
    chatPanel.style.setProperty('--round-top', Math.round(top) + 'px')
    chatPanel.style.setProperty('--round-right', Math.round(right) + 'px')
    chatPanel.style.setProperty('--round-w', w + 'px')
    chatPanel.style.setProperty('--round-cols', String(cols))
    chatButton.style.setProperty('--round-top', Math.round(a.bottom + 12) + 'px')
    chatButton.style.setProperty('--round-right', Math.round(Math.max(12, innerWidth - a.right)) + 'px')
  }
  addEventListener('resize', () => { if (active && state?.phase === 'play') layoutRoundChat() })
  function markChatRead() { const latest = chatMessages.reduce((n, m) => Math.max(n, m.mid || 0), 0); if (chatRoom && latest > lastSeen) { lastSeen = latest; saveSeen(chatRoom, lastSeen) } unread = 0 }
  function sendChat(text) { const value = String(text ?? '').trim(); if (value) send({ type: 'chat', text: Array.from(value).slice(0, CHAT_MAX).join('') }) }
  function openChat(on) {
    if (on && active && state?.phase === 'play') {
      chatOpen = true
      chatPanel.hidden = false
      chatPanel.classList.add('round')
      chatButton.classList.add('open')
      layoutRoundChat()
      $('chatBadge').hidden = true
      renderChatQuick(true)
      const quick = $('chatQuick'); quick.scrollLeft = 0
      return
    }
    chatOpen = !!on
    chatPanel.hidden = !chatOpen
    chatButton.classList.toggle('open', chatOpen)
    if (chatOpen) { markChatRead(); if (!(active && state?.phase === 'play')) { renderChatQuick(false); renderChatLog() } }
    updateChatUI()
  }
  function clearRoundFlash() { clearTimeout(roundTimer); roundQueue.length = 0; roundBusy = false; chatFlash.hidden = true }
  function nextRoundFlash() {
    const m = roundQueue.shift()
    if (!m || !(active && state?.phase === 'play')) { roundBusy = false; chatFlash.hidden = true; return }
    roundBusy = true; chatFlash.hidden = false; chatFlash.textContent = m.name + '：' + m.text
    chatFlash.style.top = G?.me?.guard ? 'calc(104px + env(safe-area-inset-top, 0px))' : 'calc(78px + env(safe-area-inset-top, 0px))'
    clearTimeout(roundTimer); roundTimer = setTimeout(() => { chatFlash.hidden = true; roundBusy = false; nextRoundFlash() }, 3000)
  }
  function updateChatUI() {
    const has = !!(state?.room && wanted), round = !!(has && active && state.phase === 'play')
    chatButton.hidden = !has
    if (!has) { chatPanel.hidden = true; chatOpen = false; chatButton.classList.remove('open'); return }
    if (round && chatOpen && !chatPanel.classList.contains('round')) openChat(false)
    chatPanel.hidden = !chatOpen
    chatPanel.classList.toggle('round', round)
    chatButton.classList.toggle('round', round)
    if (round) { layoutRoundChat(); $('chatBadge').hidden = true; return }
    clearRoundFlash()
    if (chatOpen) { markChatRead(); renderChatLog() }
    $('chatBadge').hidden = unread <= 0
    $('chatBadge').textContent = unread > 9 ? '9+' : String(unread)
  }
  function addYardBubble(m, now) {
    if (!m || bubbleMids.has(m.mid) || now - (m.t || 0) > 4500) return
    bubbleMids.add(m.mid); yardBubbles.push({ mid: m.mid, name: m.name, text: m.text, until: now + 4000 })
  }
  function drawYardChat(yard, points, now) {
    const box = $('yardChat'); if (!box) return
    for (let i = yardBubbles.length - 1; i >= 0; i--) { const b = yardBubbles[i]; if (b.until <= now) { bubbleMids.delete(b.mid); yardBubbles.splice(i, 1) } }
    while (box.children.length < yardBubbles.length) { const el = document.createElement('span'); el.className = 'yardBubble'; box.append(el) }
    while (box.children.length > yardBubbles.length) box.lastChild.remove()
    const me = chatName()
    yardBubbles.forEach((b, i) => {
      const el = box.children[i], idx = yard.labels.findIndex((row) => row[0] === b.name), point = points[idx]
      if (!point) { el.hidden = true; return }
      el.hidden = false; el.textContent = b.text; el.classList.toggle('mine', b.name === me)
      const w = el.offsetWidth, h = el.offsetHeight, tag = $('tags').children[idx], tagH = tag ? tag.offsetHeight : 22, x = Math.max(w / 2 + 6, Math.min(innerWidth - w / 2 - 6, point[0])), y = Math.max(h + 6, point[1] - tagH - 6)
      el.style.transform = 'translate(' + Math.round(x - w / 2) + 'px,' + Math.round(y - h) + 'px)'
    })
  }
  function receiveChat(m) {
    if (!state?.room) return
    const room = state.room; if (chatRoom !== room) { chatRoom = room; chatScope = 'lobby'; chatMessages = []; lastLobbyMid = lastRoundMid = 0; lastSeen = storedSeen(room); unread = 0; yardBubbles.length = 0; bubbleMids.clear(); $('yardChat')?.replaceChildren() }
    const msgs = Array.isArray(m.messages) ? m.messages.filter((x) => x && Number.isInteger(x.mid) && typeof x.name === 'string' && typeof x.text === 'string') : []
    const now = Date.now(), top = msgs.reduce((n, x) => Math.max(n, x.mid), 0)
    if (m.scope === 'lobby') {
      if (chatScope === 'round') chatMessages = []
      for (const x of msgs) if (x.mid > lastLobbyMid) addYardBubble(x, now)
      if (top > lastLobbyMid) lastLobbyMid = top
      chatScope = 'lobby'; chatMessages = msgs
      if (chatOpen && !(active && state.phase === 'play')) markChatRead()
      else unread = msgs.filter((x) => x.mid > lastSeen && x.name !== chatName()).length
    } else {
      if (chatScope === 'round') { for (const x of msgs) if (x.mid > lastRoundMid) roundQueue.push(x) }
      if (top > lastRoundMid) lastRoundMid = top
      chatScope = 'round'; chatMessages = msgs
      if (!roundBusy) nextRoundFlash()
    }
    updateChatUI()
  }
  function resetChatSession() {
    chatOpen = false; chatPanel.hidden = true; chatButton.hidden = true; chatButton.classList.remove('open'); chatRoom = ''; chatScope = 'lobby'; chatMessages = []; lastLobbyMid = lastRoundMid = lastSeen = unread = 0; yardBubbles.length = 0; bubbleMids.clear(); $('yardChat')?.replaceChildren(); clearRoundFlash()
  }
  chatButton.onclick = () => openChat(!chatOpen)
  $('chatClose').onclick = () => openChat(false)
  $('chatForm').onsubmit = (e) => { e.preventDefault(); const input = $('chatInput'); sendChat(input.value); input.value = ''; input.focus() }
  $('chatInput').addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); openChat(false) } })
  Promise.all([activate(bootScene), document.fonts.ready])
    .then(() => {
      round = 0
      rounds = series(5, false, Math.random, 0)
      G = { me: {}, cam: {} }
      menu('home')
      requestAnimationFrame(loop)
    })
    .catch((err) => {
      console.error(err)
      message('加载失败，请刷新页面')
    })
})()