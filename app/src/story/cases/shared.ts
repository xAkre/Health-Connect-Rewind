import type { Year } from "../year";

export const sum = (values: number[]) => values.reduce((s, v) => s + v, 0);

export function monthOf(d: Year, i: number) {
	let m = d.months.length - 1;

	while (m > 0 && i < d.monthStart[m]) {
		m--;
	}

	return m;
}

export function label(d: Year, i: number) {
	const m = monthOf(d, i);

	return `${i - d.monthStart[m] + 1} ${d.months[m].slice(0, 3)}`;
}

export function indexOf(d: Year, date: string) {
	const [day, mon] = date.split(" ");

	return (
		d.monthStart[d.months.findIndex((m) => m.startsWith(mon))] +
		Number(day) -
		1
	);
}

export function hm(hours: number) {
	const total = Math.round(hours * 60);

	return `${Math.floor(total / 60)}h ${String(total % 60).padStart(2, "0")}m`;
}

export function topPercentFor(avg: number) {
	const z = Math.log(avg / 4500) / 0.55;
	const t = 1 / (1 + (0.3275911 * Math.abs(z)) / Math.SQRT2);
	const erf =
		1 -
		t *
			Math.exp((-z * z) / 2) *
			(0.254829592 +
				t *
					(-0.284496736 +
						t *
							(1.421413741 +
								t * (-1.453152027 + t * 1.061405429))));
	const below = 0.5 * (1 + Math.sign(z) * erf);

	return Math.max(1, Math.min(99, Math.round((1 - below) * 100)));
}

const places: [string, number][] = [
	["London to Brighton", 76],
	["London to Bristol", 171],
	["London to Paris", 344],
	["London to Edinburgh", 534],
	["London to Hamburg", 720],
	["London to Berlin", 930],
	["London to Rome", 1434],
	["London to Moscow", 2500],
];

export function stepsFigures(d: Year) {
	const s = d.steps;
	const daily = s.daily;
	const recorded = daily.filter((v) => v > 0).length;
	const inMonth = (m: number) =>
		daily.slice(d.monthStart[m], d.monthStart[m] + d.daysInMonth[m]);
	const rec = d.months.map((_, m) => inMonth(m).filter((v) => v > 0).length);

	s.total = sum(daily);
	s.dailyAvg = Math.round(s.total / recorded);
	s.topPercent = topPercentFor(s.dailyAvg);
	s.monthly = d.months.map((_, m) => Math.round(sum(inMonth(m)) / 1000));

	const withData = d.months.map((_, m) => m).filter((m) => rec[m] > 0);
	const whole = withData.filter((m) => rec[m] >= d.daysInMonth[m] - 3);
	const pool = whole.length ? whole : withData;

	s.monthlyAvg = Math.round(sum(pool.map((m) => s.monthly[m])) / pool.length);

	const pk = pool.reduce((a, m) => (s.monthly[m] > s.monthly[a] ? m : a));
	const qt = pool.reduce((a, m) => (s.monthly[m] < s.monthly[a] ? m : a));

	s.peak = {
		month: d.months[pk],
		index: pk,
		value: s.monthly[pk],
		vsAverage: Math.round((s.monthly[pk] / s.monthlyAvg - 1) * 100),
	};
	s.quietest = { month: d.months[qt], index: qt, value: s.monthly[qt] };

	const fi = daily.findIndex((v) => v > 0);

	s.first = { date: label(d, fi), value: daily[fi] };

	const bi = daily.indexOf(Math.max(...daily));

	s.best = { date: label(d, bi), value: daily[bi] };
	s.activeDays = daily.filter((v) => v >= 5000).length;
	s.distanceKm = Math.round((s.total * 0.75) / 1000);
	s.distanceLike = places.reduce((a, p) =>
		Math.abs(p[1] - s.distanceKm) < Math.abs(a[1] - s.distanceKm) ? p : a,
	)[0];

	const runs: [number, number][] = [];

	for (let i = 0, from = -1; i <= daily.length; i++) {
		if (i < daily.length && daily[i] >= d.streak.goal) {
			if (from < 0) {
				from = i;
			}
		} else if (from >= 0) {
			runs.push([from, i - 1]);
			from = -1;
		}
	}

	runs.sort((a, b) => b[1] - b[0] - (a[1] - a[0]) || a[0] - b[0]);

	const [a, b] = runs;

	Object.assign(d.streak, {
		days: a[1] - a[0] + 1,
		from: label(d, a[0]),
		to: label(d, a[1]),
		fromIndex: a[0],
		toIndex: a[1],
		nextBest: b
			? {
					days: b[1] - b[0] + 1,
					from: label(d, b[0]),
					to: label(d, b[1]),
				}
			: null,
		goalDays: daily.filter((v) => v >= d.streak.goal).length,
	});

	return recorded;
}

export function recordedOnly(d: Year, first: number, last: number) {
	const out = (i: number) => i < first || i > last;
	const inside = (i: number) =>
		out(i) ? first + Math.round((last - first) * 0.6) : i;
	const moveDate = (date: string) => label(d, inside(indexOf(d, date)));

	d.steps.daily = d.steps.daily.map((v, i) => (out(i) ? 0 : v));

	const recorded = stepsFigures(d);
	const part = recorded / 365;
	const rec = d.months.map(
		(_, m) =>
			d.steps.daily
				.slice(d.monthStart[m], d.monthStart[m] + d.daysInMonth[m])
				.filter((v) => v > 0).length,
	);

	const sl = d.sleep;

	sl.nightly = sl.nightly.map((h, i) => (out(i) ? 0 : h));

	const nights = sl.nightly.filter((h) => h > 0);

	sl.hours = Math.round(sum(nights));
	sl.fullDays = Math.floor(sl.hours / 24);
	sl.avgNightHours = Math.round((sum(nights) / nights.length) * 10) / 10;
	sl.avgNight = hm(sum(nights) / nights.length);

	const lg = sl.nightly.indexOf(Math.max(...nights));
	const sh = sl.nightly.indexOf(Math.min(...nights));

	sl.longest = { date: label(d, lg), value: hm(sl.nightly[lg]) };
	sl.shortest = {
		date: label(d, sh),
		value: hm(sl.nightly[sh]),
		hours: sl.nightly[sh],
	};

	const h = d.heart;

	h.restingMonthly = h.restingMonthly.map((v, m) => (rec[m] ? v : null));

	const known = h.restingMonthly.filter((v): v is number => v !== null);

	h.restingStart = known[0];
	h.restingEnd = known[known.length - 1];
	h.peak.date = moveDate(h.peak.date);

	const w = d.water;

	w.litres = Math.round(w.dailyAvg * recorded);
	w.glasses = w.litres * 4;
	w.bathtubs = Math.round((w.litres / 200) * 10) / 10;
	w.best.date = moveDate(w.best.date);

	const wk = d.workouts;

	wk.top = wk.top.map((t) => ({
		...t,
		minutes: Math.round(t.minutes * part),
		sessions: Math.max(1, Math.round(t.sessions * part)),
		...(t.km ? { km: Math.max(1, Math.round(t.km * part)) } : {}),
	}));
	wk.minutes = sum(wk.top.map((t) => t.minutes));
	wk.sessions = sum(wk.top.map((t) => t.sessions));
	wk.avgMinutes = Math.round(wk.minutes / wk.sessions);
	wk.longest.date = moveDate(wk.longest.date);

	const en = d.energy;

	en.totalKcal = Math.round(en.totalKcal * part);
	en.activeMonthly = en.activeMonthly.map(
		(k, m) => Math.round(((k * rec[m]) / d.daysInMonth[m]) * 10) / 10,
	);
	en.activeKcal = Math.round(sum(en.activeMonthly) * 1000);
	en.activeDailyAvg = Math.round(en.activeKcal / recorded);
	en.best.date = wk.longest.date;
	en.pizzas = Math.round(en.activeKcal / 2270);
	en.marathons = Math.round(en.activeKcal / 2600);

	d.verdict.reason = `${d.steps.activeDays} active days out of ${recorded}`;
}
