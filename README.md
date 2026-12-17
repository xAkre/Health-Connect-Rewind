<p align="center">
	<picture>
		<source media="(prefers-color-scheme: dark)" srcset="assets/logo/paper.svg">
		<img src="assets/logo/ink.svg" alt="Rewind" width="320">
	</picture>
</p>

<p align="center"><em>Your year in health, played back.</em></p>

Rewind turns a year of Health Connect data into a short story you tap through, in the spirit of
Spotify Wrapped. Each chapter is printed in its own ink on warm paper, its numbers count up as you
arrive, and any page can be shared or saved as an image.

<p align="center">
	<img src="assets/screenshots/steps.jpg" alt="Steps" width="24%">
	<img src="assets/screenshots/heart.jpg" alt="Heart" width="24%">
	<img src="assets/screenshots/sleep.jpg" alt="Sleep" width="24%">
	<img src="assets/screenshots/streak.jpg" alt="Streak" width="24%">
</p>
<p align="center">
	<img src="assets/screenshots/records.jpg" alt="Records" width="24%">
	<img src="assets/screenshots/verdict.jpg" alt="Verdict" width="24%">
	<img src="assets/screenshots/summary.jpg" alt="Summary" width="24%">
	<img src="assets/screenshots/share.jpg" alt="Sharing" width="24%">
</p>

## Install

1. On your Android phone, download `rewind.apk` from the [latest release](../../releases/latest).
   The same file is also in this repository at [`release/rewind.apk`](release/rewind.apk).
2. Open it, and allow your browser or file manager to install apps if Android asks.
3. Open Rewind and give it access to your data in Health Connect.

Rewind needs Android 9 or later with Health Connect. Health Connect is built in from Android 14;
on older versions, install it from the Play Store. Rewind isn't on the Play Store itself yet.

## How it works

<img src="assets/screenshots/reading.jpg" alt="Reading your year" width="220" align="right">

Rewind reads whatever your phone, watch and fitness apps have stored in Health Connect, such as
Samsung Health, Google Fit, Fitbit or Strava. It reads the whole year first, chapter by chapter, so
the story plays without waiting. Heart rate and calories take the longest, up to about a minute.

Then press play and tap through: tap to move on, tap the left edge to go back, and hold to pause. Your phone gives a small tap as each big number lands.

<br clear="right">

## The story

| # | Chapter | What it shows |
|---|---|---|
| 1 | Intro | The year, and the day your record begins |
| 2 | Steps | Total steps, daily average, distance on foot and your best day |
| 3 | Peak month | Your busiest month for steps, against the rest of the year |
| 4 | Heart | Your average, peak and lowest heart rate, and resting heart rate across the year |
| 5 | Sleep | Hours asleep, the average night, your shortest night and what kind of sleeper you are |
| 6 | Water | Litres logged, in more familiar units |
| 7 | Streak | Your longest run of days at the step goal |
| 8 | Workouts | Sessions, minutes and your top activities |
| 9 | Records | Your personal bests for distance, duration and calories, and how they climbed |
| 10 | Energy | Calories burned and your biggest day |
| 11 | Verdict | The kind of mover you were this year |
| 12 | Summary | The whole year on one page |

A chapter with nothing behind it is left out rather than shown empty, so a phone that only counts
steps still gets a story.

## Sharing

Every page has a share button. The share sheet lets you swipe through the pages and either
**share** one to any app or **save** it to your gallery as a full-size image. On the last page
there's also *In numbers*: every figure of your year in a single table.

## Your data stays on your phone

Rewind has no account and no servers. It only **reads** from Health Connect, works everything out
on the phone, and nothing leaves the device unless you share a page yourself.

| Health Connect data | Used for |
|---|---|
| Steps, Distance | Steps, peak month, streak and workout distances |
| Exercise sessions | Workouts and records |
| Sleep sessions | Sleep |
| Heart rate, Resting heart rate | Heart |
| Hydration | Water |
| Total calories burned | Energy and workout calories |
| Past data | Reading further back than the last 30 days |

Rewind never writes to Health Connect and doesn't read your photos. You can change or revoke its
access at any time in Health Connect's settings.

## Development

Building, running and working on Rewind is covered in [DEVELOPMENT.md](DEVELOPMENT.md).
