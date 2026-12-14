import { repName, REP_ORDER, PALETTE, colorName, dim, daysLabel, fmtShift, sortedGroups, groupMap } from '../utils/cal'
import { normalizeData, newVer } from '../utils/syncLogic'
import { t, setLang } from '../utils/i18n'
const SHIFTS = (() => {
	const base = [5, 10, 15, 20, 30, 45, 60, 90, 120, 180, 240, 360, 720, 1440]
	const out = []
	for (let i = base.length - 1; i >= 0; i--) out.push(-base[i])
	out.push(0)
	base.forEach((v) => out.push(v))
	return out
})()
const PAGE_STEP = 15

const pad = (n) => (n < 10 ? '0' : '') + n
const opt = (name, value) => ({ name: String(name), value: String(value) })
const range = (from, to, fmt) => {
	const out = []
	for (let i = from; i <= to; i++) out.push(opt(fmt ? fmt(i) : i, i))
	return out
}
const one = (v) => (Array.isArray(v) ? v[0] : v)
const hex = (c) => '#' + ('000000' + (c & 0xffffff).toString(16)).slice(-6)

const CARD = {
	background: '#ffffff',
	border: '1px solid #e2e2e2',
	borderRadius: '12px',
	padding: '10px 12px',
	marginBottom: '12px'
}
const BTN = { fontSize: '14px', borderRadius: '20px', background: '#409EFF', color: 'white', marginBottom: '8px' }
const BTN_DANGER = { fontSize: '13px', borderRadius: '20px', background: '#D85E33', color: 'white', marginTop: '6px' }
const ROW = { display: 'flex', flexDirection: 'row', alignItems: 'center' }

// копия календаря лежит в settingsStorage; часы синхронизируются с ней через фоновый сервис
function readCal(st) {
	let cal = null
	try {
		const raw = st.getItem('cal')
		cal = raw ? JSON.parse(raw) : null
	} catch (e) {}
	if (!cal) cal = { v: '', t: 0, data: null }
	cal.data = normalizeData(cal.data)
	return cal
}

function writeCal(st, cal) {
	cal.v = newVer()
	cal.t = Date.now()
	st.setItem('cal', JSON.stringify(cal))
}

AppSettingsPage({
	build(props) {
		const st = props.settingsStorage
		// язык часов приходит при синхронизации (app-side); до первой синхронизации — английский
		setLang(st.getItem('lang'))
		const cal = readCal(st)
		const data = cal.data
		const tab = st.getItem('ui_tab') || 'events'
		const limit = parseInt(st.getItem('ui_limit') || String(PAGE_STEP), 10) || PAGE_STEP
		const filter = st.getItem('ui_gid') || 'all'

		// правка: получаем свежие данные, меняем, пишем с новой версией
		const edit = (fn) => {
			const c = readCal(st)
			fn(c.data)
			writeCal(st, c)
		}
		const editGroup = (id, fn) => edit((d) => {
			const g = d.groups.find((x) => x.id === id)
			if (g) fn(g, d)
		})
		const editEvent = (id, fn) => edit((d) => {
			const e = d.events.find((x) => x.id === id)
			if (e) fn(e, d)
		})

		const gm = groupMap(data)
		const counts = {}
		data.events.forEach((e) => {
			counts[e.g] = (counts[e.g] || 0) + 1
		})

		const header = View({ style: { padding: '4px 0 12px' } }, [
			Text({ bold: true, paragraph: true, style: { fontSize: '18px' } }, t('s_title')),
			Text(
				{ paragraph: true, style: { fontSize: '12px', color: '#888' } },
				cal.v
					? t('s_hintSynced')
					: t('s_hintEmpty')
			),
			View({ style: ROW }, [
				Button({
					label: t('s_events', data.events.length),
					style: Object.assign({}, BTN, { flex: 1, marginRight: '8px', background: tab === 'events' ? '#409EFF' : '#9db7d5' }),
					onClick: () => st.setItem('ui_tab', 'events')
				}),
				Button({
					label: t('s_groups', data.groups.length),
					style: Object.assign({}, BTN, { flex: 1, background: tab === 'groups' ? '#409EFF' : '#9db7d5' }),
					onClick: () => st.setItem('ui_tab', 'groups')
				})
			])
		])

		// ------------------------------------------------------------ группы
		const groupCard = (g) => {
			const inPalette = PALETTE.indexOf(g.c) >= 0
			const colorOptions = PALETTE.map((c, i) => opt(colorName(i), c))
			if (!inPalette) colorOptions.push(opt(t('s_customColor'), g.c))
			const shiftOptions = SHIFTS.map((v) => opt(v === 0 ? t('s_noShift') : fmtShift(v), v))
			if (SHIFTS.indexOf(g.shift) < 0) shiftOptions.push(opt(fmtShift(g.shift), g.shift))
			const n = counts[g.id] || 0
			return View({ style: Object.assign({}, CARD, { borderLeft: '10px solid ' + hex(g.c) }) }, [
				TextInput({
					label: t('name'),
					value: g.n,
					maxLength: 40,
					onChange: (val) => {
						if (val && val.length) editGroup(g.id, (x) => (x.n = val))
					}
				}),
				Select({
					label: t('color'),
					options: colorOptions,
					value: [String(g.c)],
					onChange: (v) => editGroup(g.id, (x) => (x.c = parseInt(one(v), 10)))
				}),
				Select({
					label: t('repeat'),
					options: REP_ORDER.map((r) => opt(repName(r), r)),
					value: [g.rep],
					onChange: (v) => editGroup(g.id, (x) => (x.rep = one(v)))
				}),
				Select({
					label: t('timeShift'),
					options: shiftOptions,
					value: [String(g.shift)],
					onChange: (v) => editGroup(g.id, (x) => (x.shift = parseInt(one(v), 10)))
				}),
				Toggle({
					label: t('s_pinned'),
					value: !!g.pin,
					onChange: (v) => editGroup(g.id, (x) => (x.pin = !!v))
				}),
				g.rep === 'once'
					? Text({ paragraph: true, style: { fontSize: '12px', color: '#888' } }, t('s_onceHint'))
					: null,
				n > 0
					? Text({ paragraph: true, style: { fontSize: '12px', color: '#888' } }, t('s_groupHasEvents', n))
					: Button({
							label: t('delGroup'),
							style: BTN_DANGER,
							onClick: () => edit((d) => (d.groups = d.groups.filter((x) => x.id !== g.id)))
					  })
			])
		}

		const groupsView = View({}, [
			Button({
				label: t('s_addGroup'),
				style: BTN,
				onClick: () => edit((d) => {
					d.next += 1
					d.groups.push({ id: d.next, n: t('newGroup'), c: PALETTE[d.groups.length % PALETTE.length], shift: 0, rep: 'daily', pin: false })
				})
			}),
			...sortedGroups(data).map(groupCard)
		])

		// ------------------------------------------------------------ события
		const dateFields = (e, g) => {
			const set = (fn) => editEvent(e.id, fn)
			const dayOpts = range(1, 31)
			const monOpts = t('mon').map((n, i) => opt(n, i + 1))
			const nowY = new Date().getFullYear()
			const years = range(Math.min(nowY - 1, e.y), Math.max(nowY + 10, e.y))
			if (g.rep === 'once') {
				return [
					Select({ label: t('s_day'), options: dayOpts, value: [String(e.d)], onChange: (v) => set((x) => (x.d = Math.min(parseInt(one(v), 10), dim(x.y, x.m)))) }),
					Select({ label: t('s_month'), options: monOpts, value: [String(e.m)], onChange: (v) => set((x) => { x.m = parseInt(one(v), 10); x.d = Math.min(x.d, dim(x.y, x.m)) }) }),
					Select({ label: t('s_year'), options: years, value: [String(e.y)], onChange: (v) => set((x) => { x.y = parseInt(one(v), 10); x.d = Math.min(x.d, dim(x.y, x.m)) }) })
				]
			}
			if (g.rep === 'yearly') {
				return [
					Select({ label: t('s_day'), options: dayOpts, value: [String(e.d)], onChange: (v) => set((x) => (x.d = Math.min(parseInt(one(v), 10), dim(2024, x.m)))) }),
					Select({ label: t('s_month'), options: monOpts, value: [String(e.m)], onChange: (v) => set((x) => { x.m = parseInt(one(v), 10); x.d = Math.min(x.d, dim(2024, x.m)) }) })
				]
			}
			if (g.rep === 'monthly') {
				return [Select({ label: t('dayOfMonth'), options: dayOpts, value: [String(e.d)], onChange: (v) => set((x) => (x.d = parseInt(one(v), 10))) })]
			}
			if (g.rep === 'weekly') {
				return [
					Select({
						label: t('s_weekDays', daysLabel(e.wd)),
						multiple: true,
						options: t('wd').map((n, i) => opt(n, i)),
						value: t('wd').map((n, i) => String(i)).filter((k) => (e.wd >> parseInt(k, 10)) & 1),
						onChange: (v) => set((x) => {
							let mask = 0
							;(Array.isArray(v) ? v : [v]).forEach((k) => (mask |= 1 << parseInt(k, 10)))
							x.wd = mask
						})
					})
				]
			}
			return [Text({ paragraph: true, style: { fontSize: '12px', color: '#888' } }, g.rep === 'daily' ? t('s_daily') : t('s_weekdays'))]
		}

		const eventCard = (e) => {
			const g = gm[e.g] || { rep: 'daily', c: 0x757575, n: '?' }
			const hours = range(0, 23, pad)
			const mins = range(0, 59, pad)
			return View({ style: Object.assign({}, CARD, { borderLeft: '10px solid ' + hex(g.c) }) }, [
				TextInput({
					label: t('name'),
					value: e.n,
					maxLength: 60,
					onChange: (val) => {
						if (val && val.length) editEvent(e.id, (x) => (x.n = val))
					}
				}),
				Select({
					label: t('group'),
					options: data.groups.map((x) => opt(x.n, x.id)),
					value: [String(e.g)],
					onChange: (v) => editEvent(e.id, (x) => (x.g = parseInt(one(v), 10)))
				}),
				Text({ paragraph: true, style: { fontSize: '12px', color: '#888', marginTop: '6px' } }, t('s_time', pad(Math.floor(e.s / 60)) + ':' + pad(e.s % 60), pad(Math.floor(e.e / 60)) + ':' + pad(e.e % 60))),
				View({ style: ROW }, [
					View({ style: { flex: 1 } }, [Select({ label: t('s_startH'), options: hours, value: [String(Math.floor(e.s / 60))], onChange: (v) => editEvent(e.id, (x) => { x.s = parseInt(one(v), 10) * 60 + (x.s % 60); if (x.e <= x.s) x.e = Math.min(x.s + 60, 1439) }) })]),
					View({ style: { flex: 1 } }, [Select({ label: t('min'), options: mins, value: [String(e.s % 60)], onChange: (v) => editEvent(e.id, (x) => { x.s = Math.floor(x.s / 60) * 60 + parseInt(one(v), 10); if (x.e <= x.s) x.e = Math.min(x.s + 60, 1439) }) })])
				]),
				View({ style: ROW }, [
					View({ style: { flex: 1 } }, [Select({ label: t('s_endH'), options: hours, value: [String(Math.floor(e.e / 60))], onChange: (v) => editEvent(e.id, (x) => { x.e = Math.max(parseInt(one(v), 10) * 60 + (x.e % 60), x.s + 1) }) })]),
					View({ style: { flex: 1 } }, [Select({ label: t('min'), options: mins, value: [String(e.e % 60)], onChange: (v) => editEvent(e.id, (x) => { x.e = Math.max(Math.floor(x.e / 60) * 60 + parseInt(one(v), 10), x.s + 1) }) })])
				]),
				...dateFields(e, g),
				Button({ label: t('s_delEvent'), style: BTN_DANGER, onClick: () => edit((d) => (d.events = d.events.filter((x) => x.id !== e.id))) })
			])
		}

		const shown = data.events
			.filter((e) => filter === 'all' || String(e.g) === filter)
			.sort((a, b) => {
				const ga = gm[a.g] ? gm[a.g].n : ''
				const gb = gm[b.g] ? gm[b.g].n : ''
				return ga < gb ? -1 : ga > gb ? 1 : a.s - b.s
			})

		const eventsView = View({}, [
			data.groups.length
				? Button({
						label: t('s_addEvent'),
						style: BTN,
						onClick: () => edit((d) => {
							const now = new Date()
							d.next += 1
							const g = d.groups.find((x) => String(x.id) === filter) || d.groups[0]
							d.events.push({ id: d.next, n: t('event'), g: g.id, s: 540, e: 600, y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate(), wd: 1 << ((now.getDay() + 6) % 7) })
							st.setItem('ui_limit', String(Math.max(limit, PAGE_STEP)))
						})
				  })
				: Text({ paragraph: true, style: { color: '#D85E33' } }, t('s_groupFirst')),
			data.groups.length > 1
				? Select({
						label: t('s_showGroup'),
						options: [opt(t('s_all'), 'all')].concat(data.groups.map((x) => opt(x.n, x.id))),
						value: [filter],
						onChange: (v) => {
							st.setItem('ui_gid', one(v))
							st.setItem('ui_limit', String(PAGE_STEP))
						}
				  })
				: null,
			...shown.slice(0, limit).map(eventCard),
			shown.length > limit
				? Button({
						label: t('s_more', shown.length - limit),
						style: BTN,
						onClick: () => st.setItem('ui_limit', String(limit + PAGE_STEP))
				  })
				: null
		])

		return View({ style: { padding: '12px 16px' } }, [header, tab === 'groups' ? groupsView : eventsView])
	}
})
