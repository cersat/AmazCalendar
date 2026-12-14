// слой совместимости: Zepp OS 1.0 (GTS 4 mini). Для Bip 6 (Zepp OS 5.0) при сборке подставляется variants/bip6/utils/zos.js
import '../shared/device-polyfill'
import { MessageBuilder } from '../shared/message'
import { setLang } from './i18n'

export const ZUI = hmUI

// размер экрана, в котором рисует приложение; на GTS 4 mini совпадает с настоящим
export const W = 336
export const H = 384

export function gotoPage(url) {
	hmApp.gotoPage({ url })
}

export function goBack() {
	hmApp.goBack()
}

export function appId() {
	try {
		return hmApp.packageInfo().appId
	} catch (e) {
		return 1141297
	}
}

// язык часов: номер из hmSetting.getLanguage(), 4 — ru-RU; всё остальное показываем по-английски
function watchLang() {
	try {
		return hmSetting.getLanguage() === 4 ? 'ru' : 'en'
	} catch (e) {
		return 'en'
	}
}

setLang(watchLang())

// будильник системы: запускает страницу через delay секунд, возвращает номер
export function alarmSet(page, delay) {
	return hmApp.alarmNew({ file: page, appid: appId(), delay })
}

export function alarmCancel(id) {
	hmApp.alarmCancel(id)
}

let sensor = null

// текущее время часов как Date; месяц из сенсора сверяем с Date на случай нумерации с нуля
export function clockNow() {
	try {
		if (!sensor) sensor = hmSensor.createSensor(hmSensor.id.TIME)
		const js = new Date()
		let mo = sensor.month
		if (mo === js.getMonth() && mo !== js.getMonth() + 1) mo += 1
		return new Date(sensor.year, mo - 1, sensor.day, sensor.hour, sensor.minute, sensor.second)
	} catch (e) {
		return new Date()
	}
}

export function keepScreenOn(sec) {
	try {
		hmSetting.setBrightScreen(sec)
	} catch (e) {}
}

// вибромотор: buzz() — один сигнал
export function createVibrator() {
	const v = hmSensor.createSensor(hmSensor.id.VIBRATE)
	return {
		buzz() {
			v.stop()
			v.scene = 9
			v.start()
		},
		stop() {
			v.stop()
		}
	}
}

// файлы в папке данных приложения; текст хранится как UTF-16 (как в шаблоне Zepp)
function ab2str(buf) {
	const a = new Uint16Array(buf)
	let s = ''
	for (let i = 0; i < a.length; i += 2048) {
		s += String.fromCharCode.apply(null, a.subarray(i, i + 2048))
	}
	return s
}

function str2ab(str) {
	const buf = new ArrayBuffer(str.length * 2)
	const v = new Uint16Array(buf)
	for (let i = 0; i < str.length; i++) v[i] = str.charCodeAt(i)
	return buf
}

export function fileRead(name) {
	try {
		const r = hmFS.stat(name)
		const st = r[0]
		const err = r[1]
		if (err !== 0 || !st || !st.size) return null
		const buf = new Uint8Array(st.size)
		const f = hmFS.open(name, hmFS.O_RDONLY)
		hmFS.seek(f, 0, hmFS.SEEK_SET)
		hmFS.read(f, buf.buffer, 0, st.size)
		hmFS.close(f)
		return ab2str(buf.buffer)
	} catch (e) {
		return null
	}
}

export function fileWrite(name, text) {
	try {
		const src = new Uint8Array(str2ab(text))
		const f = hmFS.open(name, hmFS.O_CREAT | hmFS.O_RDWR | hmFS.O_TRUNC)
		hmFS.seek(f, 0, hmFS.SEEK_SET)
		hmFS.write(f, src.buffer, 0, src.length)
		hmFS.close(f)
		return true
	} catch (e) {
		return false
	}
}

// определения приложения и страниц: на 1.0 — как есть
export function defineApp(o) {
	return o
}

export function definePage(o) {
	return o
}

// системная клавиатура есть только на новых часах; false — используем свою (page/text)
export function systemKeyboard() {
	return false
}

// связь с телефоном: объект с request(obj, opts) -> Promise({result}); без телефона просто не работает
export function openPhone(g) {
	try {
		const mb = new MessageBuilder({ appId: appId() })
		mb.connect()
		g.messageBuilder = mb
	} catch (e) {}
}

export function closePhone(g) {
	try {
		g.messageBuilder && g.messageBuilder.disConnect()
	} catch (e) {}
}
