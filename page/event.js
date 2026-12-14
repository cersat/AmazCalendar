import { W, PAD, C, hideStatusBar, Layer, tile, button, back, label, tail, textOn } from '../utils/ui'
import { gd, store, saveStore, nextId } from '../utils/store'
import { groupMap, repName, hhmm, wdName, monName, fmtShift, dowOf, dim, daysLabel, WORK_DAYS } from '../utils/cal'
import { t, nth } from '../utils/i18n'
import { askText, openWheel, openDays } from '../utils/nav'
import { todayParts } from '../utils/time'
import { ZUI, definePage, gotoPage } from '../utils/zos'

const pad = (n) => (n < 10 ? '0' : '') + n
const ROW = 54
const GAP = 8

Page(definePage({
	state: { draft: null, confirm: false, delTile: null, done: false },

	onInit() {
		this.state.draft = gd().draft
		this.state.confirm = false
		this.state.done = false
	},

	build() {
		hideStatusBar()
		const draft = this.state.draft
		if (!draft) {
			back()
			return
		}
		const ev = draft.ev
		const s = store()
		const gm = groupMap(s)
		let g = gm[ev.g]
		if (!g) {
			if (!s.groups.length) {
				back()
				return
			}
			g = s.groups[0]
			ev.g = g.id
		}
		const ui = new Layer()
		label(ui, 50, 22, W - 100, 30, draft.isNew ? t('newEvent') : t('event'), 22, C.dim, ZUI.align.CENTER_H)
		let y = 60
		const x = PAD
		const w = W - PAD * 2

		tile(ui, x, y, w, ROW, ev.n, () => this.editName(), C.card, 24)
		y += ROW + GAP

		tile(ui, x, y, w, ROW, g.n, () => this.editGroup(), g.c, 24, textOn(g.c))
		y += ROW + GAP

		tile(ui, x, y, w, ROW, hhmm(ev.s) + ' - ' + hhmm(ev.e), () => this.editTime(), C.card, 28)
		y += ROW
		if (g.shift) {
			label(ui, x, y + 2, w, 22, t('inCalendar') + hhmm((ev.s + g.shift + 1440) % 1440) + ' - ' + hhmm((ev.e + g.shift + 1440) % 1440) + ' (' + fmtShift(g.shift) + ')', 16, C.dim, ZUI.align.CENTER_H)
			y += 24
		}
		y += GAP

		this.dateRow(ui, x, y, w, ev, g)
		y += ROW + GAP + 6

		button(ui, x + 10, y, w - 20, ROW, t('save'), () => this.save(), C.ok, 0x1f8a3b, 26)
		y += ROW + GAP
		if (!draft.isNew) {
			this.state.delTile = tile(ui, x + 10, y, w - 20, 48, t('del'), () => this.remove(), C.dangerBg, 22, C.danger)
			y += 48 + GAP
		}
		tail(ui, y, 70)
	},

	dateRow(ui, x, y, w, ev, g) {
		const dm = ev.d + ' ' + monName(ev.m)
		if (g.rep === 'once') {
			tile(ui, x, y, w, ROW, dm + ' ' + ev.y + ', ' + wdName(dowOf(ev.y, ev.m, ev.d)), () => this.editDate('ymd'), C.card, 22)
		} else if (g.rep === 'yearly') {
			tile(ui, x, y, w, ROW, t('everyYear', dm), () => this.editDate('md'), C.card, 22)
		} else if (g.rep === 'monthly') {
			tile(ui, x, y, w, ROW, t('everyMonth', nth(ev.d)), () => this.editDate('d'), C.card, 22)
		} else if (g.rep === 'weekly') {
			tile(ui, x, y, w, ROW, t('days', daysLabel(ev.wd)), () => this.editWeekdays(), C.card, 20)
		} else {
			tile(ui, x, y, w, ROW, repName(g.rep) + (g.rep === 'weekdays' ? ' (' + daysLabel(WORK_DAYS) + ')' : ''), null, C.card, 22, C.dim)
		}
	},

	editName() {
		const draft = this.state.draft
		askText({
			title: t('name'),
			value: draft.isNew && draft.ev.n === t('event') ? '' : draft.ev.n,
			max: 40,
			onDone: (v) => {
				draft.ev.n = v
			}
		})
	},

	editGroup() {
		const draft = this.state.draft
		gd().sel = {
			mode: 'select',
			onSelect: (gid) => {
				draft.ev.g = gid
			}
		}
		gotoPage('page/groups')
	},

	editTime() {
		const ev = this.state.draft.ev
		const hours = []
		for (let h = 0; h < 24; h++) hours.push({ label: pad(h), value: h })
		const mins = []
		for (let m = 0; m < 60; m++) mins.push({ label: pad(m), value: m })
		openWheel({
			title: t('time'),
			fmt: (l) => l[0] + ':' + l[1] + ' - ' + l[2] + ':' + l[3],
			fields: [
				{ label: t('startH'), items: hours, value: Math.floor(ev.s / 60) },
				{ label: t('min'), items: mins, value: ev.s % 60 },
				{ label: t('endH'), items: hours, value: Math.floor(ev.e / 60) },
				{ label: t('min'), items: mins, value: ev.e % 60 }
			],
			onDone: (v) => {
				let s = v[0] * 60 + v[1]
				let e = v[2] * 60 + v[3]
				if (e <= s) e = Math.min(s + 60, 1439)
				if (e <= s) {
					s = 1438
					e = 1439
				}
				ev.s = s
				ev.e = e
			}
		})
	},

	editDate(fields) {
		const ev = this.state.draft.ev
		const days = []
		for (let d = 1; d <= 31; d++) days.push({ label: String(d), value: d })
		const months = t('mon').map((n, i) => ({ label: n, value: i + 1 }))
		const fl = [{ label: t('day'), items: days, value: ev.d }]
		if (fields !== 'd') fl.push({ label: t('month'), items: months, value: ev.m })
		if (fields === 'ymd') {
			const today = todayParts()
			const years = []
			for (let y = Math.min(today.y - 1, ev.y); y <= Math.max(today.y + 10, ev.y); y++) years.push({ label: String(y), value: y })
			fl.push({ label: t('year'), items: years, value: ev.y })
		}
		openWheel({
			title: fields === 'ymd' ? t('date') : fields === 'md' ? t('dayOfYear') : t('dayOfMonth'),
			fields: fl,
			onDone: (v) => {
				const d = v[0]
				if (fields === 'd') {
					ev.d = d
				} else if (fields === 'md') {
					ev.m = v[1]
					ev.d = Math.min(d, dim(2024, v[1])) // 29 фев допустимо: в невисокосный год сработает 28-го
				} else {
					ev.m = v[1]
					ev.y = v[2]
					ev.d = Math.min(d, dim(ev.y, ev.m))
				}
			}
		})
	},

	editWeekdays() {
		const ev = this.state.draft.ev
		openDays({
			mask: ev.wd,
			onDone: (mask) => {
				ev.wd = mask
			}
		})
	},

	save() {
		if (this.state.done) return
		const draft = this.state.draft
		const s = store()
		if (draft.isNew) {
			draft.ev.id = nextId()
			s.events.push(draft.ev)
		} else {
			const i = s.events.findIndex((e) => e.id === draft.ev.id)
			if (i >= 0) s.events[i] = draft.ev
			else s.events.push(draft.ev)
		}
		s.last = draft.ev.g
		saveStore(s)
		this.state.done = true
		gd().draft = null
		back()
	},

	remove() {
		if (this.state.done) return
		if (!this.state.confirm) {
			this.state.confirm = true
			this.state.delTile.setText(t('sure'))
			this.state.delTile.setColor(C.danger)
			this.state.delTile.setTextColor(C.text)
			return
		}
		const s = store()
		const id = this.state.draft.ev.id
		s.events = s.events.filter((e) => e.id !== id)
		saveStore(s)
		this.state.done = true
		gd().draft = null
		back()
	}
}, 'page/event'))
