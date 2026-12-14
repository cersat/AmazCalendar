// строки интерфейса: русский и английский. На часах язык ставит utils/zos.js по языку часов,
// на телефоне страница настроек — по языку, который часы передали при синхронизации.
// Без обращений к API часов, поэтому проверяется в node
let lang = 'en'

export function setLang(l) {
	lang = l === 'ru' ? 'ru' : 'en'
}

export function getLang() {
	return lang
}

const S = {
	// дни недели, месяцы, цвета
	wd: [
		['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'],
		['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
	],
	mon: [
		['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'],
		['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
	],
	colors: [
		['Красный', 'Оранжевый', 'Жёлтый', 'Зелёный', 'Бирюзовый', 'Голубой', 'Синий', 'Фиолетовый', 'Розовый', 'Коричневый', 'Серый', 'Белый'],
		['Red', 'Orange', 'Yellow', 'Green', 'Teal', 'Light blue', 'Blue', 'Purple', 'Pink', 'Brown', 'Gray', 'White']
	],

	// повторы
	rep_once: ['Один раз', 'Once'],
	rep_yearly: ['Каждый год', 'Every year'],
	rep_monthly: ['Каждый месяц', 'Every month'],
	rep_weekly: ['Каждую неделю', 'Every week'],
	rep_weekdays: ['По будням', 'On weekdays'],
	rep_daily: ['Каждый день', 'Every day'],

	// единицы и подписи дней
	u_d: ['д', 'd'],
	u_h: ['ч', 'h'],
	u_m: ['м', 'm'],
	noShift: ['без сдвига', 'no shift'],
	everyDay: ['Каждый день', 'Every day'],
	monFri: ['Пн-Пт', 'Mo-Fr'],
	satSun: ['Сб, Вс', 'Sa, Su'],
	noDays: ['дни не выбраны', 'no days selected'],

	// названия по умолчанию
	event: ['Событие', 'Event'],
	group: ['Группа', 'Group'],

	// синхронизация с телефоном
	syncing: ['Телефон: синхронизация...', 'Phone: syncing...'],
	synced: ['Телефон: синхронизировано', 'Phone: synced'],
	pulled: ['Телефон: получены изменения', 'Phone: got changes'],
	noLink: ['Телефон: нет связи', 'Phone: no connection'],

	// главная
	calendar: ['Календарь', 'Calendar'],
	edit: ['Редактировать', 'Edit'],
	groups: ['Группы', 'Groups'],
	noEvents: ['Событий нет', 'No events'],
	tapPlus: ['Жми + чтобы добавить', 'Tap + to add'],
	groupFirst: ['Сначала создай группу', 'Create a group first'],
	now: ['СЕЙЧАС', 'NOW'],
	soon: ['СКОРО', 'SOON'],
	next: ['Дальше', 'Next'],
	nothingPlanned: ['ничего не запланировано', 'nothing planned'],
	sinceStart: ['С начала', 'Started'],
	toEnd: ['До конца', 'Ends in'],
	toStart: ['До начала', 'Starts in'],
	lasts: ['Длится %0, до %1', 'Lasts %0, until %1'],

	// оповещение
	moreEvents: ['и ещё событий: %0', 'and %0 more'],

	// общие кнопки и крутилки
	done: ['Готово', 'Done'],
	save: ['Сохранить', 'Save'],
	del: ['Удалить', 'Delete'],
	sure: ['Точно удалить?', 'Really delete?'],
	name: ['Название', 'Name'],
	time: ['Время', 'Time'],
	startH: ['начало ч', 'start h'],
	endH: ['конец ч', 'end h'],
	min: ['мин', 'min'],
	day: ['число', 'day'],
	month: ['месяц', 'month'],
	year: ['год', 'year'],
	date: ['Дата', 'Date'],
	dayOfYear: ['День в году', 'Day of year'],
	dayOfMonth: ['Число месяца', 'Day of month'],

	// дни недели
	weekDays: ['Дни недели', 'Days of week'],
	workDays: ['Будни', 'Weekdays'],
	pickDay: ['Выбери хотя бы один день', 'Pick at least one day'],

	// событие
	newEvent: ['Новое событие', 'New event'],
	inCalendar: ['в календаре: ', 'in calendar: '],
	everyYear: ['Каждый год: %0', 'Every year: %0'],
	everyMonth: ['Каждый месяц: %0', 'Every month: %0'],
	days: ['Дни: %0', 'Days: %0'],

	// группа
	newGroup: ['Новая группа', 'New group'],
	color: ['Цвет', 'Color'],
	onceHint: ['Разовая: событие удаляется после срабатывания', 'One-time: the event is deleted after it fires'],
	shift: ['Сдвиг: %0', 'Shift: %0'],
	pinYes: ['Закреплена: да', 'Pinned: yes'],
	pinNo: ['Закреплена: нет', 'Pinned: no'],
	pinHint: ['Закреплённые вверху и главнее на главном', 'Pinned go on top and win on the main screen'],
	delGroup: ['Удалить группу', 'Delete group'],
	groupName: ['Название группы', 'Group name'],
	repeat: ['Повтор', 'Repeat'],
	timeShift: ['Сдвиг времени', 'Time shift'],
	sign: ['знак', 'sign'],
	hours: ['часы', 'hours'],
	groupHasEvents: ['В группе событий: %0. Сначала убери их', 'Events in group: %0. Remove them first'],
	lastGroup: ['Последнюю группу удалять нельзя', 'The last group can\'t be deleted'],

	// список групп
	pickGroup: ['Выбери группу', 'Pick a group'],
	noGroups: ['Групп нет. Жми + и создай: у каждой свой цвет и своё повторение.', 'No groups. Tap + to create one: each has its own color and repeat.'],
	eventsN: ['событий: %0', 'events: %0'],
	editShort: ['Изм', 'Edit'],

	// страница настроек на телефоне
	s_title: ['Супер-календарь', 'Super Calendar'],
	s_hintSynced: ['Изменения попадут на часы, когда откроешь приложение на часах рядом с телефоном.', 'Changes reach the watch when you open the app on the watch near the phone.'],
	s_hintEmpty: ['Данных пока нет: создай группу или открой приложение на часах, они передадут свои.', 'No data yet: create a group or open the app on the watch, it will send its own.'],
	s_events: ['События (%0)', 'Events (%0)'],
	s_groups: ['Группы (%0)', 'Groups (%0)'],
	s_customColor: ['Свой цвет', 'Custom color'],
	s_noShift: ['Без сдвига', 'No shift'],
	s_pinned: ['Закреплена', 'Pinned'],
	s_onceHint: ['Разовая: события удаляются после срабатывания.', 'One-time: events are deleted after they fire.'],
	s_groupHasEvents: ['Событий в группе: %0. Чтобы удалить группу, сначала убери их.', 'Events in group: %0. To delete the group, remove them first.'],
	s_addGroup: ['+ Добавить группу', '+ Add group'],
	s_day: ['Число', 'Day'],
	s_month: ['Месяц', 'Month'],
	s_year: ['Год', 'Year'],
	s_weekDays: ['Дни недели: %0', 'Days of week: %0'],
	s_daily: ['Повторяется каждый день.', 'Repeats every day.'],
	s_weekdays: ['Повторяется по будням (Пн-Пт).', 'Repeats on weekdays (Mo-Fr).'],
	s_time: ['Время: с %0 до %1', 'Time: from %0 to %1'],
	s_startH: ['Начало, ч', 'Start, h'],
	s_endH: ['Конец, ч', 'End, h'],
	s_delEvent: ['Удалить событие', 'Delete event'],
	s_addEvent: ['+ Добавить событие', '+ Add event'],
	s_groupFirst: ['Сначала создай хотя бы одну группу на вкладке «Группы».', 'First create at least one group on the Groups tab.'],
	s_showGroup: ['Показывать группу', 'Show group'],
	s_all: ['Все', 'All'],
	s_more: ['Показать ещё (%0)', 'Show more (%0)']
}

// строка (или список) на текущем языке; %0, %1 ... заменяются аргументами
export function t(key, ...args) {
	const s = S[key]
	if (!s) return key
	const v = s[lang === 'ru' ? 0 : 1]
	if (!args.length || typeof v !== 'string') return v
	return v.replace(/%(\d)/g, (m, i) => (args[i] === undefined ? m : String(args[i])))
}

// число месяца: «15-го» / «15th»
export function nth(d) {
	if (lang === 'ru') return d + '-го'
	const k = d % 100
	if (k >= 11 && k <= 13) return d + 'th'
	return d + (['th', 'st', 'nd', 'rd'][d % 10] || 'th')
}
