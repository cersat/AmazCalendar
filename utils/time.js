let sensor = null

// текущее время часов как Date; месяц из сенсора сверяем с Date на случай нумерации с нуля
export function nowDate() {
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

export function todayParts() {
	const n = nowDate()
	return { y: n.getFullYear(), m: n.getMonth() + 1, d: n.getDate() }
}
