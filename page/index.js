import { W, H, PAD, C, hideStatusBar, Layer, button, label, textOn } from '../utils/ui'
import { gd, store, purge } from '../utils/store'
import { upcoming, pickMain, fmtDur, fmtLen, hhmmMs, wdName, monName } from '../utils/cal'
import { t } from '../utils/i18n'
import { nowDate, todayParts } from '../utils/time'
import { openNew, openWeek } from '../utils/nav'
import { wasAlerted } from '../utils/alerts'
import { syncNow } from '../utils/sync'
import { saveStore } from '../utils/store'
import { ZUI, definePage, gotoPage } from '../utils/zos'

const RX = 14
const RY = 68
const RW = W - RX * 2
const RH = 152

function whenStr(ms, nowMs) {
	const d = new Date(ms)
	const n = new Date(nowMs)
	const same = d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth() && d.getDate() === n.getDate()
	return (same ? '' : wdName((d.getDay() + 6) % 7) + ' ' + d.getDate() + ' ' + monName(d.getMonth() + 1) + ' ') + hhmmMs(ms)
}

Page(definePage({
	state: { w: {}, main: null, timer: null },

	onInit() {
		this.state.main = null
	},

	build() {
		hideStatusBar()
		const ui = new Layer()
		const w = this.state.w
		label(ui, 46, 14, 200, 36, t('calendar'), 26, C.text)
		w.sync = label(ui, 46, 48, 240, 16, gd().syncStatus || '', 12, C.dim, ZUI.align.LEFT)
		button(ui, 258, 16, 50, 44, '+', () => this.add(), C.accent, C.accentPress, 32)

		w.rect = ui.add(ZUI.widget.FILL_RECT, { x: RX, y: RY, w: RW, h: RH, radius: 22, color: C.card })
		w.tag = label(ui, RX + 14, RY + 6, RW - 28, 20, '', 15, C.dim, ZUI.align.LEFT)
		w.name = label(ui, RX + 12, RY + 26, RW - 24, 68, '', 28, C.text, ZUI.align.LEFT, ZUI.text_style.WRAP)
		w.l1 = label(ui, RX + 14, RY + 98, RW - 28, 26, '', 20, C.text, ZUI.align.LEFT)
		w.l2 = label(ui, RX + 14, RY + 122, RW - 28, 26, '', 20, C.text, ZUI.align.LEFT)

		w.nextTag = label(ui, RX + 6, RY + RH + 8, RW - 12, 22, '', 16, C.dim, ZUI.align.LEFT)
		w.nextName = label(ui, RX + 6, RY + RH + 30, RW - 12, 30, '', 24, C.text, ZUI.align.LEFT)

		button(ui, 30, 296, 176, 50, t('edit'), () => openWeek(todayParts()), C.accent, C.accentPress, 21)
		button(ui, 212, 296, 94, 50, t('groups'), () => this.groups(), C.card, C.cardPress, 21)

		this.recompute(nowDate().getTime())
		this.tick()
		this.state.timer = setInterval(() => this.tick(), 1000)

		// изменения с телефона подхватываем на лету
		const g = gd()
		g.onStatus = (text) => this.set(w.sync, ZUI.prop.TEXT, text)
		g.onSync = () => this.recompute(nowDate().getTime())
		this.state.syncTimer = setTimeout(() => syncNow((st) => saveStore(st, { quiet: true })), 1500)
	},

	onDestroy() {
		if (this.state.timer) clearInterval(this.state.timer)
		if (this.state.syncTimer) clearTimeout(this.state.syncTimer)
		const g = gd()
		g.onStatus = null
		g.onSync = null
	},

	add() {
		const today = todayParts()
		openNew(today.y, today.m, today.d)
	},

	groups() {
		gd().sel = { mode: 'manage' }
		gotoPage('page/groups')
	},

	recompute(now) {
		purge(now)
		this.state.main = pickMain(upcoming(store(), now, 2), now)
		this.paint(now)
	},

	set(widget, prop, value) {
		widget.setProperty(prop, value)
	},

	paint(now) {
		const w = this.state.w
		const m = this.state.main
		const o = m.cur || m.soon
		if (!o) {
			this.set(w.rect, ZUI.prop.COLOR, C.card)
			this.set(w.tag, ZUI.prop.TEXT, '')
			this.set(w.name, ZUI.prop.TEXT, t('noEvents'))
			this.set(w.name, ZUI.prop.COLOR, C.dim)
			this.set(w.l1, ZUI.prop.TEXT, store().groups.length ? t('tapPlus') : t('groupFirst'))
			this.set(w.l1, ZUI.prop.COLOR, C.dim)
			this.set(w.l2, ZUI.prop.TEXT, '')
		} else {
			const fg = textOn(o.g.c)
			this.set(w.rect, ZUI.prop.COLOR, o.g.c)
			this.set(w.tag, ZUI.prop.TEXT, (m.cur ? t('now') : t('soon')) + '  |  ' + o.g.n)
			this.set(w.tag, ZUI.prop.COLOR, fg)
			this.set(w.name, ZUI.prop.TEXT, o.ev.n)
			this.set(w.name, ZUI.prop.COLOR, fg)
			this.set(w.l1, ZUI.prop.COLOR, fg)
			this.set(w.l2, ZUI.prop.COLOR, fg)
		}
		if (m.next) {
			this.set(w.nextTag, ZUI.prop.TEXT, t('next') + '  |  ' + whenStr(m.next.s, now))
			this.set(w.nextName, ZUI.prop.TEXT, m.next.ev.n)
			this.set(w.nextName, ZUI.prop.COLOR, m.next.g.c === 0x757575 ? C.text : m.next.g.c)
		} else {
			this.set(w.nextTag, ZUI.prop.TEXT, t('next'))
			this.set(w.nextName, ZUI.prop.TEXT, t('nothingPlanned'))
			this.set(w.nextName, ZUI.prop.COLOR, C.dim)
		}
	},

	tick() {
		const now = nowDate().getTime()
		if (now >= this.state.main.until) this.recompute(now)
		const m = this.state.main
		const w = this.state.w
		// событие началось, пока приложение открыто: показываем то же оповещение
		if (m.cur && now - m.cur.s < 4000 && !wasAlerted(m.cur)) {
			gotoPage('page/alert')
			return
		}
		if (m.cur) {
			this.set(w.l1, ZUI.prop.TEXT, t('sinceStart') + '  ' + fmtDur(now - m.cur.s))
			this.set(w.l2, ZUI.prop.TEXT, t('toEnd') + '  ' + fmtDur(m.cur.e - now))
		} else if (m.soon) {
			this.set(w.l1, ZUI.prop.TEXT, t('toStart') + '  ' + fmtDur(m.soon.s - now))
			this.set(w.l2, ZUI.prop.TEXT, t('lasts', fmtLen(Math.round((m.soon.e - m.soon.s) / 60000)), hhmmMs(m.soon.e)))
		}
	}
}))
