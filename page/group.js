import { W, PAD, C, hideStatusBar, Layer, tile, button, back, label, tail, textOn } from '../utils/ui'
import { gd, store, saveStore, nextId } from '../utils/store'
import { REP, REP_ORDER, PALETTE, COLOR_NAMES, fmtShift } from '../utils/cal'
import { pickTile, askText, openWheel } from '../utils/nav'
import { ZUI, definePage } from '../utils/zos'

const ROW = 52
const GAP = 8

Page(definePage({
	state: { draft: null, confirm: false, delTile: null, pinTile: null, msg: null, done: false },

	onInit() {
		this.state.draft = gd().gdraft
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
		const g = draft.g
		const ui = new Layer()
		label(ui, 50, 22, W - 100, 30, draft.isNew ? 'Новая группа' : 'Группа', 22, C.dim, ZUI.align.CENTER_H)
		this.state.msg = label(ui, PAD, 50, W - PAD * 2, 22, '', 16, C.danger, ZUI.align.CENTER_H)
		let y = 74
		const x = PAD
		const w = W - PAD * 2

		tile(ui, x, y, w, ROW, g.n, () => this.editName(), C.card, 24)
		y += ROW + GAP
		tile(ui, x, y, w, ROW, 'Цвет', () => this.editColor(), g.c, 24, textOn(g.c))
		y += ROW + GAP
		tile(ui, x, y, w, ROW, REP[g.rep], () => this.editRep(), C.card, 22)
		y += ROW + 2
		label(ui, x, y, w, 22, 'Разовая: событие удаляется после срабатывания', 14, C.dim, ZUI.align.CENTER_H)
		y += 22 + GAP
		tile(ui, x, y, w, ROW, 'Сдвиг: ' + fmtShift(g.shift), () => this.editShift(), C.card, 22)
		y += ROW + GAP
		this.state.pinTile = tile(ui, x, y, w, ROW, this.pinText(), () => this.togglePin(), g.pin ? C.accentPress : C.card, 22)
		y += ROW + 2
		label(ui, x, y, w, 22, 'Закреплённые вверху и главнее на главном', 14, C.dim, ZUI.align.CENTER_H)
		y += 22 + GAP + 4

		button(ui, x + 10, y, w - 20, ROW, 'Сохранить', () => this.save(), C.ok, 0x1f8a3b, 26)
		y += ROW + GAP
		if (!draft.isNew) {
			this.state.delTile = tile(ui, x + 10, y, w - 20, 48, 'Удалить группу', () => this.remove(), C.dangerBg, 22, C.danger)
			y += 48 + GAP
		}
		tail(ui, y, 70)
	},

	pinText() {
		return this.state.draft.g.pin ? 'Закреплена: да' : 'Закреплена: нет'
	},

	togglePin() {
		const g = this.state.draft.g
		g.pin = !g.pin
		this.state.pinTile.setText(this.pinText())
		this.state.pinTile.setColor(g.pin ? C.accentPress : C.card)
	},

	editName() {
		const g = this.state.draft.g
		askText({
			title: 'Название группы',
			value: this.state.draft.isNew && g.n === 'Группа' ? '' : g.n,
			max: 30,
			onDone: (v) => {
				g.n = v
			}
		})
	},

	editColor() {
		const g = this.state.draft.g
		pickTile({
			title: 'Цвет',
			value: g.c,
			items: PALETTE.map((c, i) => ({ label: COLOR_NAMES[i], value: c, color: c })),
			onPick: (v) => {
				g.c = v
			}
		})
	},

	editRep() {
		const g = this.state.draft.g
		pickTile({
			title: 'Повтор',
			value: g.rep,
			items: REP_ORDER.map((r) => ({ label: REP[r], value: r })),
			onPick: (v) => {
				g.rep = v
			}
		})
	},

	editShift() {
		const g = this.state.draft.g
		const hours = []
		for (let h = 0; h <= 24; h++) hours.push({ label: String(h), value: h })
		const mins = []
		for (let m = 0; m < 60; m++) mins.push({ label: m < 10 ? '0' + m : String(m), value: m })
		const abs = Math.abs(g.shift)
		openWheel({
			title: 'Сдвиг времени',
			fmt: (l) => l[0] + l[1] + 'ч ' + l[2] + 'м',
			fields: [
				{ label: 'знак', cyclic: false, items: [{ label: '+', value: 1 }, { label: '-', value: -1 }], value: g.shift < 0 ? -1 : 1 },
				{ label: 'часы', items: hours, value: Math.min(24, Math.floor(abs / 60)) },
				{ label: 'мин', items: mins, value: abs % 60 }
			],
			onDone: (v) => {
				g.shift = Math.max(-1440, Math.min(1440, v[0] * (v[1] * 60 + v[2])))
			}
		})
	},

	save() {
		if (this.state.done) return
		const draft = this.state.draft
		const s = store()
		if (draft.isNew) {
			draft.g.id = nextId()
			s.groups.push(draft.g)
		} else {
			const i = s.groups.findIndex((x) => x.id === draft.g.id)
			if (i >= 0) s.groups[i] = draft.g
		}
		saveStore(s)
		this.state.done = true
		gd().gdraft = null
		back()
	},

	remove() {
		if (this.state.done) return
		const s = store()
		const id = this.state.draft.g.id
		const n = s.events.filter((e) => e.g === id).length
		if (n > 0) {
			this.state.msg.setProperty(ZUI.prop.TEXT, 'В группе событий: ' + n + '. Сначала убери их')
			return
		}
		if (s.groups.length <= 1) {
			this.state.msg.setProperty(ZUI.prop.TEXT, 'Последнюю группу удалять нельзя')
			return
		}
		if (!this.state.confirm) {
			this.state.confirm = true
			this.state.delTile.setText('Точно удалить?')
			this.state.delTile.setColor(C.danger)
			this.state.delTile.setTextColor(C.text)
			return
		}
		s.groups = s.groups.filter((x) => x.id !== id)
		saveStore(s)
		this.state.done = true
		gd().gdraft = null
		back()
	}
}, 'page/group'))
