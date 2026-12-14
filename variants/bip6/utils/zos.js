// слой совместимости: Zepp OS 5.0 (Amazfit Bip 6, экран 390x450). При сборке заменяет utils/zos.js
import * as zui from '@zos/ui'
import * as router from '@zos/router'
import * as fs from '@zos/fs'
import * as alarm from '@zos/alarm'
import * as sensor from '@zos/sensor'
import * as display from '@zos/display'
import * as device from '@zos/device'
import * as zpage from '@zos/page'
import * as zapp from '@zos/app'
import { getLanguage } from '@zos/settings'
import { BaseApp } from '@zeppos/zml/base-app'
import { BasePage } from '@zeppos/zml/base-page'
import { setLang } from './i18n'

// приложение рисует в «виртуальном» экране 336x384 (как GTS 4 mini), а здесь всё пересчитывается в настоящий
export const W = 336
export const H = 384

let real = { width: 390, height: 450 }
try {
	const d = device.getDeviceInfo()
	if (d && d.width && d.height) real = d
} catch (e) {}
const SX = real.width / W
const SY = real.height / H

const KX = ['x', 'w']
const KY = ['y', 'h']
const KS = ['text_size', 'radius', 'line_width']

function scaleOpts(o) {
	const r = Object.assign({}, o)
	KX.forEach((k) => {
		if (typeof r[k] === 'number') r[k] = Math.round(r[k] * SX)
	})
	KY.forEach((k) => {
		if (typeof r[k] === 'number') r[k] = Math.round(r[k] * SY)
	})
	KS.forEach((k) => {
		if (typeof r[k] === 'number') r[k] = Math.round(r[k] * SX)
	})
	return r
}

// как hmUI на 1.0: те же виджеты, перечисления и прокрутка страницами
// виджет-обёртка: размеры в setProperty(prop.MORE, ...) тоже пересчитываются
function wrapWidget(w) {
	return {
		_w: w,
		setProperty: (id, v) => w.setProperty(id, id === zui.prop.MORE && v && typeof v === 'object' ? scaleOpts(v) : v),
		getProperty: (...a) => w.getProperty(...a),
		addEventListener: (...a) => w.addEventListener(...a),
		removeEventListener: (...a) => w.removeEventListener(...a)
	}
}

export const ZUI = Object.assign({}, zui, {
	createWidget: (type, opts) => wrapWidget(zui.createWidget(type, scaleOpts(opts))),
	deleteWidget: (w) => zui.deleteWidget(w && w._w ? w._w : w),
	setScrollView: (paging, pageH, count) => {
		zpage.setScrollMode({
			mode: zpage.SCROLL_MODE_SWIPER,
			options: { height: Math.round(pageH * SY), count }
		})
	},
	scrollToPage: (index) => zpage.swipeToIndex({ index }),
	getScrollCurrentPage: () => zpage.getSwiperIndex()
})

export function gotoPage(url) {
	router.push({ url })
}

export function goBack() {
	router.back()
}

export function appId() {
	try {
		return zapp.getPackageInfo().appId
	} catch (e) {
		return 1141297
	}
}

// язык часов: номер из getLanguage(), 4 — ru-RU; всё остальное показываем по-английски
function watchLang() {
	try {
		return getLanguage() === 4 ? 'ru' : 'en'
	} catch (e) {
		return 'en'
	}
}

setLang(watchLang())

// будильник системы: запускает страницу через delay секунд, возвращает номер
export function alarmSet(page, delay) {
	return alarm.set({ url: page, delay })
}

export function alarmCancel(id) {
	alarm.cancel(id)
}

export function clockNow() {
	return new Date()
}

export function keepScreenOn(sec) {
	try {
		display.setPageBrightTime({ brightTime: sec * 1000 })
		display.setWakeUpRelaunch({ relaunch: true })
	} catch (e) {}
}

export function createVibrator() {
	const v = new sensor.Vibrator()
	const scene = sensor.VIBRATOR_SCENE_STRONG_REMINDER !== undefined ? sensor.VIBRATOR_SCENE_STRONG_REMINDER : 9
	return {
		buzz() {
			v.stop()
			v.setMode(scene)
			v.start()
		},
		stop() {
			v.stop()
		}
	}
}

// файлы в папке данных приложения; текст хранится как UTF-8
export function fileRead(name) {
	try {
		if (!fs.statSync({ path: name })) return null
		const t = fs.readFileSync({ path: name, options: { encoding: 'utf8' } })
		return t || null
	} catch (e) {
		return null
	}
}

export function fileWrite(name, text) {
	try {
		fs.writeFileSync({ path: name, data: text, options: { encoding: 'utf8' } })
		return true
	} catch (e) {
		return false
	}
}

export function defineApp(o) {
	return BaseApp(o)
}

// страница, на которой сейчас идёт ввод: после системной клавиатуры её нужно открыть заново
let curUrl = ''

// BasePage даёт this.request(); связь с телефоном берём у текущей страницы
export function definePage(o, url) {
	const init = o.onInit
	o.onInit = function (...args) {
		const self = this
		if (url) curUrl = url
		try {
			getApp()._options.globalData.messageBuilder = {
				request: (obj) => self.request({ method: obj.method, params: obj })
			}
		} catch (e) {}
		if (init) return init.apply(this, args)
	}
	return BasePage(o)
}

// системная клавиатура Zepp OS (API_LEVEL 4.0+); false — её нет, тогда страница page/text с AmazKeyboard
export function systemKeyboard(cfg) {
	if (typeof zui.createKeyboard !== 'function' || !zui.inputType || !curUrl) return false
	try {
		zui.createKeyboard({
			inputType: zui.inputType.CHAR,
			text: cfg.value || '',
			onComplete: (_, result) => {
				try {
					zui.deleteKeyboard()
				} catch (e) {}
				const v = String((result && result.data) || '').trim().slice(0, cfg.max || 60)
				if (!v) return
				cfg.onDone(v)
				router.replace({ url: curUrl })
			},
			onCancel: () => {
				try {
					zui.deleteKeyboard()
				} catch (e) {}
			}
		})
		return true
	} catch (e) {
		return false
	}
}

// на Zepp OS 5.0 связь открывается сама при первом запросе страницы
export function openPhone() {}

export function closePhone() {}
