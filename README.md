<p align="center">
	<picture>
		<source media="(prefers-color-scheme: dark)" srcset="assets/logo/paper.svg">
		<img src="assets/logo/ink.svg" alt="Rewind" width="480">
	</picture>
</p>

<p align="center"><em>Your year in health, played back.</em></p>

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

Rewind turns a year of Health Connect data into a short story you tap through, in the spirit of
Spotify Wrapped. Each chapter is printed in its own ink on warm paper, its numbers count up as you
arrive, and any page can be shared or saved as an image.

## Install

1. On your Android phone, download `rewind.apk` from the [latest release](../../releases/latest).
   The same file is also in this repository at [`release/rewind.apk`](release/rewind.apk).
2. Open it, and allow your browser or file manager to install apps if Android asks.
3. Open Rewind and give it access to your data in Health Connect.

Rewind needs Android 9 or later with Health Connect. Health Connect is built in from Android 14;
on older versions, install it from the Play Store. Rewind isn't on the Play Store itself yet.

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
