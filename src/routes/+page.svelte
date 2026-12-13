<script lang="ts">
	import { metroLines, getInterchangeLines } from '$lib/metroLib';
	import DotMatrixValue from '$lib/components/DotMatrixValue.svelte';
	import type { LanguageMode, MetroLine, MetroStation, TypingRecord } from '$lib/types';
	import { fade, fly } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import { Tween } from 'svelte/motion';
	import { tick } from 'svelte';

	let lang = $state<LanguageMode>('fa');

	const t = {
		title: 'مترو تایپینگ',
		subtitle: 'تست سرعت تایپ روی خطوط متروی تهران',
		speed: 'سرعت',
		accuracy: 'دقت',
		time: 'زمان',
		pause: 'توقف',
		resume: 'ادامه',
		startAgain: 'شروع مجدد',
		recordsButton: 'سوابق',
		guideButton: 'راهنما',
		guideTitle: 'راهنمای تمرین تایپ ده انگشتی',
		guideDesc:
			'مترو تایپینگ برای تقویت سرعت و دقت تایپ ده انگشتی (Touch Typing) طراحی شده است تا بدون نگاه کردن به کیبورد، کلمات فارسی و انگلیسی را روان تایپ کنید.',
		selectStartTitle: 'تنظیمات مسیر و زبان',
		selectStartDesc: 'زبان تایپ، خط مترو و ایستگاه مبدأ خود را انتخاب کنید.',
		selectLangLabel: 'زبان تایپ',
		selectLineLabel: 'خط مترو',
		selectStationLabel: 'ایستگاه مبدأ',
		startBtn: 'شروع مسیر',
		collisionTitle: 'تقاطع خطوط مترو',
		collisionReached: 'ایستگاه تقاطعی',
		collisionDesc: 'مایلید مسیر را با کدام خط دیگر ادامه دهید؟',
		continueWith: 'ادامه با',
		continueSame: 'ادامه همین مسیر',
		lineEndTitle: 'پایان خط',
		lineEndDesc:
			'به انتهای این خط رسیدید. می‌توانید مسیر را به صورت برگشت ادامه دهید یا دوره را به پایان برسانید.',
		reverseDir: 'ادامه مسیر برگشت',
		finish: 'پایان و ثبت رکورد',
		pausedTitle: 'تایپ متوقف شد',
		pausedDesc: 'برای ادامه تایپ روی دکمه زیر کلیک کنید یا کلید Esc را بزنید.',
		congrats: 'مسیر کامل شد',
		restart: 'شروع مجدد',
		currentStation: 'ایستگاه فعلی',
		progress: 'پیشرفت',
		stationNameLabel: 'نام ایستگاه را تایپ کنید',
		recordsTitle: 'سوابق تایپ',
		noRecords: 'هنوز رکوردی ثبت نشده است. یک مسیر را به پایان برسانید.',
		close: 'بستن',
		backToMain: 'بازگشت به منو'
	} as const;

	let currentLineIndex = $state(0);
	let currentLine = $derived<MetroLine>(metroLines[currentLineIndex]);

	let currentIndex = $state(0);
	let direction = $state<1 | -1>(1);
	let typedText = $state('');
	let errorBlocked = $state(false);
	let soundMuted = $state(false);
	let isDark = $state(false);
	let isComposing = $state(false);
	let gameFinished = $state(false);
	let isPaused = $state(false);
	let showGuideModal = $state(false);

	// Starting station selection modal state
	let showStartModal = $state(true);
	let selectedStartLineIndex = $state(0);
	let selectedStartStationIndex = $state(0);

	// Records modal state
	let showRecordsModal = $state(false);
	let storedRecords = $state<TypingRecord[]>([]);

	// Custom dropdown open states
	let isLineDropdownOpen = $state(false);
	let isStationDropdownOpen = $state(false);

	// Line collision / interchange popup state
	let showCollisionModal = $state(false);
	let interchangeOptions = $state<MetroLine[]>([]);
	let pendingStationName = $state('');

	// Line End / Course End modal state
	let showLineEndModal = $state(false);

	// Typing stats & timer (starts strictly on first keypress)
	let startTime = $state<number | null>(null);
	let accumulatedMs = $state(0);
	let timerStarted = $state(false);
	let totalKeystrokes = $state(0);
	let correctKeystrokes = $state(0);
	let completedCharsCount = $state(0);
	let elapsedTime = $state(0);
	let timerInterval = $state<ReturnType<typeof setInterval> | null>(null);

	// Typing prompt & caret refs
	let hiddenInputRef = $state<HTMLInputElement | null>(null);
	let promptContainerRef = $state<HTMLDivElement | null>(null);
	let promptCharsRef = $state<HTMLDivElement | null>(null);

	let caretX = $state(0);
	let caretY = $state(0);
	let caretHeight = $state(36);
	let caretVisible = $state(false);

	let audioCtx: AudioContext | null = null;

	function playErrorSound(): void {
		if (soundMuted || typeof window === 'undefined') return;
		const AudioContextClass =
			window.AudioContext ||
			(window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
		if (!AudioContextClass) return;

		if (!audioCtx) {
			audioCtx = new AudioContextClass();
		}
		if (audioCtx.state === 'suspended') {
			void audioCtx.resume();
		}

		const now = audioCtx.currentTime;
		const osc = audioCtx.createOscillator();
		const gain = audioCtx.createGain();

		osc.type = 'triangle';
		osc.frequency.setValueAtTime(190, now);
		osc.frequency.exponentialRampToValueAtTime(125, now + 0.075);

		gain.gain.setValueAtTime(0.001, now);
		gain.gain.linearRampToValueAtTime(0.075, now + 0.008);
		gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

		osc.connect(gain);
		gain.connect(audioCtx.destination);
		osc.start(now);
		osc.stop(now + 0.085);
	}

	let targetStation = $derived<MetroStation | undefined>(currentLine.stations[currentIndex]);

	interface ThemePalette {
		tint: string;
		tintHover: string;
		tintSoft: string;
		tintGlow: string;
		onTint: string;
	}

	const pausedAmberTheme: ThemePalette = {
		tint: '#d97706',
		tintHover: '#b45309',
		tintSoft: 'rgba(217, 119, 6, 0.12)',
		tintGlow: 'rgba(217, 119, 6, 0.22)',
		onTint: '#ffffff'
	};

	const lineThemes: Record<number, ThemePalette> = {
		1: {
			tint: '#e31e24',
			tintHover: '#c8191e',
			tintSoft: 'rgba(227, 30, 36, 0.10)',
			tintGlow: 'rgba(227, 30, 36, 0.20)',
			onTint: '#ffffff'
		},
		2: {
			tint: '#005eb8',
			tintHover: '#004c96',
			tintSoft: 'rgba(0, 94, 184, 0.10)',
			tintGlow: 'rgba(0, 94, 184, 0.20)',
			onTint: '#ffffff'
		},
		3: {
			tint: '#4ea828',
			tintHover: '#3e8c1e',
			tintSoft: 'rgba(104, 198, 63, 0.14)',
			tintGlow: 'rgba(104, 198, 63, 0.22)',
			onTint: '#ffffff'
		},
		4: {
			tint: '#d98a16',
			tintHover: '#b9740f',
			tintSoft: 'rgba(251, 176, 59, 0.16)',
			tintGlow: 'rgba(251, 176, 59, 0.24)',
			onTint: '#ffffff'
		},
		5: {
			tint: '#58a825',
			tintHover: '#478b1c',
			tintSoft: 'rgba(122, 201, 67, 0.14)',
			tintGlow: 'rgba(122, 201, 67, 0.22)',
			onTint: '#ffffff'
		},
		6: {
			tint: '#9465bd',
			tintHover: '#7d4fa8',
			tintSoft: 'rgba(148, 101, 189, 0.12)',
			tintGlow: 'rgba(148, 101, 189, 0.22)',
			onTint: '#ffffff'
		},
		7: {
			tint: '#e56114',
			tintHover: '#c7510d',
			tintSoft: 'rgba(243, 112, 33, 0.12)',
			tintGlow: 'rgba(243, 112, 33, 0.22)',
			onTint: '#ffffff'
		}
	};

	let activeTheme = $derived.by<ThemePalette>(() => {
		if (isPaused) return pausedAmberTheme;
		if (showStartModal) return lineThemes[selectedStartLine.id] ?? lineThemes[1];
		return lineThemes[currentLine.id] ?? lineThemes[1];
	});

	const getStationName = (station: MetroStation): string =>
		lang === 'en' ? station.nameEn : station.nameFa;

	const getLineName = (line: MetroLine): string => (lang === 'en' ? line.nameEn : line.nameFa);

	let targetStationName = $derived(targetStation ? getStationName(targetStation) : '');

	function normalizeChar(ch: string): string {
		return ch
			.normalize('NFKC')
			.replace(/\u064A/g, '\u06CC')
			.replace(/\u0649/g, '\u06CC')
			.replace(/\u0643/g, '\u06A9')
			.replace(/\u0629/g, '\u0647')
			.replace(/\u06C0/g, '\u0647')
			.replace(/[\u0623\u0625]/g, '\u0627')
			.toLowerCase();
	}

	function expandLigatures(str: string): string {
		return str.normalize('NFKC').replace(/[\u0651\u0670]/g, '');
	}

	function normalizeForCompletion(str: string): string {
		return normalizeChar(str).replace(/\u200C/g, '').trim();
	}

	function pinInputCaretToEnd(): void {
		if (!hiddenInputRef) return;
		const len = hiddenInputRef.value.length;
		try {
			hiddenInputRef.setSelectionRange(len, len);
		} catch {
			// Ignore if input type does not support selection range
		}
	}

	function getCharClass(idx: number): string {
		if (idx < typedText.length) {
			const typedCh = normalizeChar(typedText[idx] || '');
			const targetCh = normalizeChar(targetStationName[idx] || '');
			return typedCh === targetCh ? 'char-correct' : 'char-error';
		}
		if (idx === typedText.length && errorBlocked) {
			return 'char-error';
		}
		return 'char-untyped';
	}

	let extraChars = $derived(
		typedText.length > targetStationName.length ? typedText.slice(targetStationName.length) : ''
	);

	function updateCaretPosition(): void {
		if (!promptContainerRef || !promptCharsRef || gameFinished || showStartModal) {
			caretVisible = false;
			return;
		}
		const containerRect = promptContainerRef.getBoundingClientRect();
		const isRtl = lang === 'fa';
		const totalTarget = targetStationName.length;
		const typedLen = typedText.length;

		let targetEl: HTMLElement | null = null;
		let alignToEnd = false;

		if (typedLen < totalTarget) {
			targetEl = promptCharsRef.querySelector<HTMLElement>(`[data-char-idx="${typedLen}"]`);
			alignToEnd = false;
		} else if (extraChars.length > 0) {
			targetEl = promptCharsRef.querySelector<HTMLElement>(
				`[data-extra-idx="${extraChars.length - 1}"]`
			);
			alignToEnd = true;
		} else if (totalTarget > 0) {
			targetEl = promptCharsRef.querySelector<HTMLElement>(`[data-char-idx="${totalTarget - 1}"]`);
			alignToEnd = true;
		}

		if (!targetEl) {
			caretVisible = false;
			return;
		}

		const textNode = targetEl.firstChild;
		let rect = targetEl.getBoundingClientRect();
		if (textNode && textNode.nodeType === Node.TEXT_NODE) {
			const range = document.createRange();
			range.selectNodeContents(textNode);
			const rangeRect = range.getBoundingClientRect();
			if (rangeRect.height > 0) {
				rect = rangeRect;
			}
		}

		const edgeX = isRtl
			? alignToEnd
				? rect.left
				: rect.right
			: alignToEnd
				? rect.right
				: rect.left;

		caretX = edgeX - containerRect.left;
		caretY = rect.top - containerRect.top;
		caretHeight = Math.max(24, rect.height);
		caretVisible = true;
	}

	$effect(() => {
		void typedText;
		void targetStationName;
		void lang;
		void gameFinished;
		void showStartModal;
		tick().then(() => {
			updateCaretPosition();
		});
	});

	let progressPercent = $derived(
		currentLine.stations.length <= 1
			? 100
			: direction === 1
				? (currentIndex / (currentLine.stations.length - 1)) * 100
				: ((currentLine.stations.length - 1 - currentIndex) /
						(currentLine.stations.length - 1)) *
					100
	);

	// Standard 5-char word metrics
	let totalTypedChars = $derived(completedCharsCount + typedText.length);

	let uncorrectedErrors = $derived.by(() => {
		const minLen = Math.min(typedText.length, targetStationName.length);
		let errors = Math.max(0, typedText.length - targetStationName.length);
		for (let i = 0; i < minLen; i++) {
			if (normalizeChar(typedText[i] || '') !== normalizeChar(targetStationName[i] || '')) {
				errors++;
			}
		}
		return errors;
	});

	let elapsedMinutes = $derived(elapsedTime > 0 ? elapsedTime / 60 : 0);
	let rawWpmExact = $derived(elapsedMinutes > 0 ? totalTypedChars / 5 / elapsedMinutes : 0);
	let rawWpm = $derived(Math.round(rawWpmExact));
	let wpm = $derived(
		elapsedMinutes > 0
			? Math.round(Math.max(0, rawWpmExact - uncorrectedErrors / elapsedMinutes))
			: 0
	);
	let accuracy = $derived(
		totalKeystrokes > 0 ? Math.round((correctKeystrokes / totalKeystrokes) * 100) : 100
	);
	let incorrectKeystrokes = $derived(Math.max(0, totalKeystrokes - correctKeystrokes));

	const camX = new Tween(metroLines[0].stations[0].x - 100, { duration: 420, easing: cubicOut });
	const camY = new Tween(metroLines[0].stations[0].y - 100, { duration: 420, easing: cubicOut });

	$effect(() => {
		if (targetStation) {
			const reduced =
				typeof window !== 'undefined' &&
				window.matchMedia('(prefers-reduced-motion: reduce)').matches;
			void camX.set(targetStation.x - 100, reduced ? { duration: 0 } : undefined);
			void camY.set(targetStation.y - 100, reduced ? { duration: 0 } : undefined);
		}
	});

	function smoothMetroPath(stations: MetroStation[]): string {
		if (stations.length === 0) return '';
		if (stations.length === 1) return `M ${stations[0].x} ${stations[0].y}`;
		if (stations.length === 2) {
			return `M ${stations[0].x} ${stations[0].y} L ${stations[1].x} ${stations[1].y}`;
		}
		const tension = 0.22;
		let d = `M ${stations[0].x} ${stations[0].y}`;
		for (let i = 0; i < stations.length - 1; i++) {
			const p0 = stations[Math.max(0, i - 1)];
			const p1 = stations[i];
			const p2 = stations[i + 1];
			const p3 = stations[Math.min(stations.length - 1, i + 2)];

			const cp1x = p1.x + (p2.x - p0.x) * tension;
			const cp1y = p1.y + (p2.y - p0.y) * tension;
			const cp2x = p2.x - (p3.x - p1.x) * tension;
			const cp2y = p2.y - (p3.y - p1.y) * tension;

			d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x} ${p2.y}`;
		}
		return d;
	}

	const metroLinePaths = metroLines.map((line) => ({
		id: line.id,
		color: line.color,
		d: smoothMetroPath(line.stations)
	}));

	let selectedStartLine = $derived<MetroLine>(metroLines[selectedStartLineIndex]);
	let selectedStartStation = $derived<MetroStation>(
		selectedStartLine.stations[selectedStartStationIndex] || selectedStartLine.stations[0]
	);

	function getStationLabelPos(
		station: MetroStation,
		idx: number
	): { x: number; y: number; anchor: 'start' | 'middle' | 'end' } {
		if (idx === currentIndex) {
			return { x: station.x, y: station.y - 14, anchor: 'middle' };
		}
		const active = targetStation;
		if (!active) {
			return { x: station.x, y: station.y + 16, anchor: 'middle' };
		}
		const dx = station.x - active.x;
		const dy = station.y - active.y;
		if (Math.abs(dy) >= Math.abs(dx)) {
			return idx < currentIndex
				? { x: station.x + 10, y: station.y + 2, anchor: 'start' }
				: { x: station.x - 10, y: station.y + 2, anchor: 'end' };
		}
		return { x: station.x, y: station.y + 16, anchor: 'middle' };
	}

	let visibleMapStations = $derived.by(() => {
		const items: Array<{ station: MetroStation; idx: number }> = [];
		currentLine.stations.forEach((station, idx) => {
			if (Math.abs(idx - currentIndex) <= 1) {
				items.push({ station, idx });
			}
		});
		return items.sort((a, b) =>
			a.idx === currentIndex ? 1 : b.idx === currentIndex ? -1 : a.idx - b.idx
		);
	});

	let hasOpenModal = $derived(
		showStartModal ||
			showRecordsModal ||
			showGuideModal ||
			showCollisionModal ||
			showLineEndModal ||
			isPaused
	);

	$effect(() => {
		if (typeof window !== 'undefined') {
			const savedTheme = localStorage.getItem('metro_typing_theme');
			if (savedTheme === 'dark') {
				isDark = true;
			}
		}
	});

	$effect(() => {
		if (typeof document !== 'undefined') {
			document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
		}
	});

	function toggleTheme(): void {
		isDark = !isDark;
		if (typeof window !== 'undefined') {
			localStorage.setItem('metro_typing_theme', isDark ? 'dark' : 'light');
		}
	}

	$effect(() => {
		if (typeof document !== 'undefined') {
			document.body.style.overflow = hasOpenModal ? 'hidden' : '';
		}
		return () => {
			if (typeof document !== 'undefined') {
				document.body.style.overflow = '';
			}
		};
	});

	function handleWindowKeydown(e: KeyboardEvent): void {
		if (e.key !== 'Escape') return;
		if (isLineDropdownOpen || isStationDropdownOpen) {
			isLineDropdownOpen = false;
			isStationDropdownOpen = false;
			return;
		}
		if (showGuideModal) {
			showGuideModal = false;
			return;
		}
		if (showRecordsModal) {
			showRecordsModal = false;
			return;
		}
		if (isPaused) {
			togglePause();
		} else if (!showStartModal && !gameFinished && !showCollisionModal && !showLineEndModal) {
			togglePause();
		}
	}

	function stopTimerInterval(): void {
		if (timerInterval) {
			clearInterval(timerInterval);
			timerInterval = null;
		}
	}

	function pauseClock(): void {
		if (timerStarted && startTime !== null) {
			accumulatedMs += Date.now() - startTime;
			startTime = null;
			elapsedTime = Math.floor(accumulatedMs / 1000);
		}
	}

	function resumeClock(): void {
		if (timerStarted && startTime === null && !gameFinished && !isPaused) {
			startTime = Date.now();
		}
	}

	function ensureTimerStarted(): void {
		if (timerStarted) return;
		timerStarted = true;
		accumulatedMs = 0;
		startTime = Date.now();
		stopTimerInterval();
		timerInterval = setInterval(() => {
			if (!timerStarted || gameFinished || showCollisionModal || showLineEndModal || isPaused) {
				return;
			}
			if (startTime !== null) {
				const totalMs = accumulatedMs + (Date.now() - startTime);
				elapsedTime = Math.floor(totalMs / 1000);
			}
		}, 250);
	}

	function resetGame(): void {
		stopTimerInterval();
		showStartModal = true;
		showRecordsModal = false;
		showLineEndModal = false;
		showCollisionModal = false;
		gameFinished = false;
		typedText = '';
		errorBlocked = false;
		isPaused = false;
		timerStarted = false;
		startTime = null;
		accumulatedMs = 0;
		elapsedTime = 0;
		totalKeystrokes = 0;
		correctKeystrokes = 0;
		completedCharsCount = 0;
	}

	function openRecordsModal(): void {
		if (typeof window !== 'undefined') {
			storedRecords = JSON.parse(
				localStorage.getItem('metro_typing_records') || '[]'
			) as TypingRecord[];
		}
		showRecordsModal = true;
	}

	function backToMainFromRecords(): void {
		showRecordsModal = false;
		resetGame();
	}

	function startJourney(): void {
		stopTimerInterval();
		currentLineIndex = selectedStartLineIndex;
		currentIndex = selectedStartStationIndex;
		direction = 1;
		typedText = '';
		errorBlocked = false;
		gameFinished = false;
		isPaused = false;
		showStartModal = false;
		showLineEndModal = false;
		isLineDropdownOpen = false;
		isStationDropdownOpen = false;
		timerStarted = false;
		startTime = null;
		accumulatedMs = 0;
		totalKeystrokes = 0;
		correctKeystrokes = 0;
		completedCharsCount = 0;
		elapsedTime = 0;

		tick().then(() => {
			hiddenInputRef?.focus();
		});
	}

	function togglePause(): void {
		if (!isPaused) {
			pauseClock();
			isPaused = true;
		} else {
			isPaused = false;
			resumeClock();
			tick().then(() => hiddenInputRef?.focus());
		}
	}

	function processTypedString(raw: string): void {
		if (gameFinished || showCollisionModal || showLineEndModal || isPaused) return;
		const added = expandLigatures(raw);
		if (!added) return;

		if (!timerStarted) {
			ensureTimerStarted();
		}

		let nextTyped = typedText;

		for (let offset = 0; offset < added.length; offset++) {
			const idx = nextTyped.length;
			const typedChar = added[offset];
			totalKeystrokes++;

			if (idx >= targetStationName.length) {
				errorBlocked = true;
				playErrorSound();
				break;
			}

			const expectedChar = targetStationName[idx] || '';

			if (expectedChar === '\u200C') {
				if (typedChar === '\u200C' || typedChar === ' ') {
					correctKeystrokes++;
					nextTyped += '\u200C';
					errorBlocked = false;
					continue;
				}
				let lookahead = idx;
				while (lookahead < targetStationName.length && targetStationName[lookahead] === '\u200C') {
					lookahead++;
				}
				if (
					lookahead < targetStationName.length &&
					normalizeChar(typedChar) === normalizeChar(targetStationName[lookahead] || '')
				) {
					correctKeystrokes++;
					nextTyped += targetStationName.slice(idx, lookahead + 1);
					errorBlocked = false;
					continue;
				}
			}

			// Forgive single-lam typing inside «الله» (e.g. typing «اله» bridges the double-lam)
			if (
				expectedChar === 'ل' &&
				targetStationName[idx + 1] === 'ه' &&
				nextTyped.endsWith('ال') &&
				normalizeChar(typedChar) === 'ه'
			) {
				correctKeystrokes++;
				nextTyped += 'له';
				errorBlocked = false;
				continue;
			}

			if (normalizeChar(typedChar) === normalizeChar(expectedChar)) {
				correctKeystrokes++;
				nextTyped += expectedChar;
				errorBlocked = false;
			} else {
				errorBlocked = true;
				playErrorSound();
				break;
			}
		}

		typedText = nextTyped;

		if (normalizeForCompletion(nextTyped) === normalizeForCompletion(targetStationName)) {
			completedCharsCount += targetStationName.length;
			const interchanges = getInterchangeLines(targetStationName, currentLine.id, lang);

			if (interchanges.length > 0) {
				pauseClock();
				pendingStationName = targetStationName;
				interchangeOptions = interchanges;
				showCollisionModal = true;
				typedText = '';
				errorBlocked = false;
				return;
			}

			advanceStation();
		}
	}

	function handleInputKeydown(e: KeyboardEvent): void {
		if (gameFinished || showCollisionModal || showLineEndModal || isPaused) return;
		if (e.key === 'Backspace' && !isComposing) {
			const input = e.currentTarget as HTMLInputElement;
			if (input.value.length === 0) {
				e.preventDefault();
				errorBlocked = false;
				if (typedText.length > 0) {
					typedText = typedText.slice(0, -1);
				}
			}
		}
	}

	function handleInput(e: Event): void {
		if (gameFinished || showCollisionModal || showLineEndModal || isPaused) return;
		const inputEvent = e as InputEvent;
		if (inputEvent.isComposing || isComposing) return;
		const target = e.currentTarget as HTMLInputElement;
		const raw = target.value;
		target.value = '';
		if (raw) {
			processTypedString(raw);
		}
	}

	function handleCompositionEnd(e: CompositionEvent): void {
		isComposing = false;
		const target = e.currentTarget as HTMLInputElement;
		const raw = target.value;
		target.value = '';
		if (raw) {
			processTypedString(raw);
		}
	}

	async function advanceStation(): Promise<void> {
		const nextIndex = currentIndex + direction;
		if (nextIndex >= 0 && nextIndex < currentLine.stations.length) {
			currentIndex = nextIndex;
			typedText = '';
			errorBlocked = false;
		} else {
			pauseClock();
			showLineEndModal = true;
			typedText = '';
			errorBlocked = false;
		}
	}

	async function selectInterchangeLine(line: MetroLine): Promise<void> {
		const targetLineIdx = metroLines.findIndex((l) => l.id === line.id);
		if (targetLineIdx !== -1) {
			currentLineIndex = targetLineIdx;
			const stationsList = metroLines[targetLineIdx].stations;
			const stationIdx = stationsList.findIndex((s) => {
				const sName = getStationName(s);
				return normalizeChar(sName.trim()) === normalizeChar(pendingStationName.trim());
			});

			if (stationIdx !== -1) {
				if (stationIdx < stationsList.length - 1) {
					currentIndex = stationIdx + 1;
					direction = 1;
				} else if (stationIdx > 0) {
					currentIndex = stationIdx - 1;
					direction = -1;
				} else {
					currentIndex = 0;
					direction = 1;
				}
			} else {
				currentIndex = 0;
				direction = 1;
			}
		}
		showCollisionModal = false;
		typedText = '';
		errorBlocked = false;
		resumeClock();
		await tick();
		hiddenInputRef?.focus();
	}

	async function continueSameLine(): Promise<void> {
		showCollisionModal = false;
		await advanceStation();
		resumeClock();
		await tick();
		hiddenInputRef?.focus();
	}

	async function reverseDirectionAndContinue(): Promise<void> {
		showLineEndModal = false;
		direction = direction === 1 ? -1 : 1;
		await advanceStation();
		resumeClock();
		await tick();
		hiddenInputRef?.focus();
	}

	function finishCourse(): void {
		pauseClock();
		showLineEndModal = false;
		gameFinished = true;
		stopTimerInterval();

		if (typeof window !== 'undefined') {
			const record: TypingRecord = {
				date: new Date().toISOString(),
				lineName: getLineName(currentLine),
				lang: lang === 'fa' ? 'فارسی (FA)' : 'English (EN)',
				wpm,
				rawWpm,
				accuracy,
				time: elapsedTime
			};
			const existing = JSON.parse(
				localStorage.getItem('metro_typing_records') || '[]'
			) as TypingRecord[];
			existing.unshift(record);
			localStorage.setItem('metro_typing_records', JSON.stringify(existing));
		}
	}
</script>

<svelte:window onkeydown={handleWindowKeydown} />

{#snippet kpiBadge(label: string, val: string | number, unit: string, tone: 'lime' | 'mint' | 'slate')}
	<div class="kpi-pill">
		<span class="micro-badge badge-{tone}">{label}</span>
		<div class="kpi-readout">
			<DotMatrixValue
				value={val}
				cellSize={2.7}
				dotRadius={1.0}
				charGap={3}
				color={isDark ? '#F4F5F7' : '#18181B'}
				dimColor={isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(24, 24, 27, 0.08)'}
			/>
			<span class="kpi-unit">{unit}</span>
		</div>
	</div>
{/snippet}

<div
	class="bento-shell"
	dir="rtl"
	style="--tint: {activeTheme.tint}; --tint-hover: {activeTheme.tintHover}; --tint-soft: {activeTheme.tintSoft}; --tint-glow: {activeTheme.tintGlow}; --on-tint: {activeTheme.onTint};"
>
	<div class="bento-frame">
		<!-- Top Bento Telemetry Header -->
		<header class="bento-header bento-card">
			<div class="brand-group">
				<span class="brand-dot" style="background: {activeTheme.tint}" aria-hidden="true"></span>
				<h1 class="brand-title">{t.title}</h1>
				<span class="line-pill">
					<span class="line-pill-dot" style="background: {currentLine.color}" aria-hidden="true"></span>
					<span>{getLineName(currentLine)}</span>
				</span>
			</div>

			<div class="kpi-strip" aria-label="آمار زنده">
				{@render kpiBadge(t.speed, wpm, 'WPM', 'lime')}
				{@render kpiBadge(t.accuracy, `${accuracy}%`, '', 'mint')}
				{@render kpiBadge(t.time, elapsedTime, 's', 'slate')}
			</div>

			<div class="toolbar-actions">
				<button
					type="button"
					class="pill-icon-btn lg-pressable"
					onclick={toggleTheme}
					aria-label={isDark ? 'حالت روشن' : 'حالت تاریک'}
					title={isDark ? 'حالت روشن' : 'حالت تاریک'}
				>
					{#if isDark}
						<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<circle cx="12" cy="12" r="5"></circle>
							<line x1="12" y1="1" x2="12" y2="3"></line>
							<line x1="12" y1="21" x2="12" y2="23"></line>
							<line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
							<line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
							<line x1="1" y1="12" x2="3" y2="12"></line>
							<line x1="21" y1="12" x2="23" y2="12"></line>
							<line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
							<line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
						</svg>
					{:else}
						<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
						</svg>
					{/if}
				</button>

				<button
					type="button"
					class="pill-icon-btn lg-pressable"
					onclick={() => (soundMuted = !soundMuted)}
					aria-label={soundMuted ? 'فعال‌سازی صدا' : 'قطع صدا'}
					title={soundMuted ? 'فعال‌سازی صدا' : 'قطع صدا'}
				>
					{#if soundMuted}
						<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
							<line x1="23" y1="9" x2="17" y2="15"></line>
							<line x1="17" y1="9" x2="23" y2="15"></line>
						</svg>
					{:else}
						<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
							<path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>
						</svg>
					{/if}
				</button>

				<button type="button" class="pill-btn lg-pressable" onclick={() => (showGuideModal = true)}>
					{t.guideButton}
				</button>

				<button type="button" class="pill-btn lg-pressable" onclick={openRecordsModal}>
					{t.recordsButton}
				</button>

				{#if !showStartModal && !gameFinished}
					<button type="button" class="pill-btn lg-pressable" onclick={togglePause}>
						{isPaused ? t.resume : t.pause}
					</button>
				{/if}

				<button type="button" class="pill-btn pill-btn-dark lg-pressable" onclick={resetGame}>
					{t.startAgain}
				</button>

				<a
					href="https://github.com/Gorbekhan01"
					target="_blank"
					rel="noopener noreferrer"
					class="pill-icon-btn lg-pressable"
					aria-label="GitHub Profile"
				>
					<svg height="17" width="17" viewBox="0 0 16 16" aria-hidden="true" fill="currentColor">
						<path
							d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z"
						></path>
					</svg>
				</a>
			</div>
		</header>

		<!-- Main Bento Workspace -->
		<main class="bento-workspace">
			<!-- Typing Stage Bento Card -->
			<section class="typing-stage" aria-label="منطقه تایپ">
				{#if !gameFinished && !showStartModal}
					<div class="bento-card stage-card">
						<div class="stage-meta">
							<div class="stage-title-row">
								<span class="stage-caption">{t.stationNameLabel}</span>
								<span class="micro-badge badge-slate tnum">
									{currentIndex + 1} / {currentLine.stations.length}
								</span>
							</div>
							<div class="progress-meta">
								<span class="progress-label">{t.progress}</span>
								<span class="micro-badge badge-lime tnum">{Math.round(progressPercent)}%</span>
							</div>
						</div>

						<div class="progress-track" aria-hidden="true">
							<div
								class="progress-fill"
								style="width: {progressPercent}%; background: linear-gradient(90deg, {currentLine.color} 0%, #D9F93E 100%);"
							></div>
						</div>

						<div
							class="typing-prompt-surface"
							dir={lang === 'en' ? 'ltr' : 'rtl'}
							onclick={() => hiddenInputRef?.focus()}
							role="presentation"
						>
							<div class="ghost-text-wrapper" bind:this={promptContainerRef}>
								<div class="ghost-text-chars" bind:this={promptCharsRef}>
									{#each targetStationName.split('') as char, idx (idx)}<span
											data-char-idx={idx}
											class={getCharClass(idx)}>{char}</span
										>{/each}{#each extraChars.split('') as extraChar, eIdx (eIdx)}<span
											data-extra-idx={eIdx}
											class="char-extra">{extraChar}</span
										>{/each}
								</div>
								{#if caretVisible}
									<span
										class="fluid-caret"
										style="transform: translate3d({caretX}px, {caretY}px, 0); height: {caretHeight}px;"
										aria-hidden="true"
									></span>
								{/if}
								<input
									bind:this={hiddenInputRef}
									type="text"
									oninput={handleInput}
									onkeydown={handleInputKeydown}
									oncompositionstart={() => (isComposing = true)}
									oncompositionend={handleCompositionEnd}
									onfocus={pinInputCaretToEnd}
									onclick={pinInputCaretToEnd}
									onselect={pinInputCaretToEnd}
									class="hidden-typing-input"
									autocomplete="off"
									autocapitalize="off"
									spellcheck="false"
									aria-label={t.stationNameLabel}
								/>
							</div>
						</div>

						<div class="stage-footer">
							<span class="micro-badge badge-slate">
								{lang === 'fa' ? 'فارسی' : 'English'}
							</span>
							<span class="hint-text">
								{timerStarted
									? lang === 'fa'
										? 'برای توقف کلید Esc را بزنید'
										: 'Press Esc to pause'
									: lang === 'fa'
										? 'تایمر با اولین کلید شروع می‌شود'
										: 'Timer starts on first keypress'}
							</span>
						</div>
					</div>
				{:else if gameFinished}
					<div class="bento-card stage-card finish-card" transition:fade={{ duration: 180 }}>
						<div class="finish-hero-mesh">
							<span class="micro-badge badge-lime">{t.congrats}</span>
							<div class="finish-hero-kpi">
								<DotMatrixValue
									value={wpm}
									cellSize={5.2}
									dotRadius={1.9}
									charGap={5}
									color="#FFFFFF"
									dimColor="rgba(255, 255, 255, 0.16)"
								/>
								<span class="finish-hero-unit">NET WPM</span>
							</div>
						</div>

						<div class="finish-stats-grid">
							<div class="finish-stat">
								<span class="finish-stat-label">Raw WPM</span>
								<DotMatrixValue
									value={rawWpm}
									cellSize={3.0}
									dotRadius={1.1}
									charGap={3}
									color={isDark ? '#F4F5F7' : '#18181B'}
									dimColor={isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(24, 24, 27, 0.08)'}
								/>
							</div>
							<div class="finish-stat">
								<span class="finish-stat-label">{t.accuracy}</span>
								<DotMatrixValue
									value={`${accuracy}%`}
									cellSize={3.0}
									dotRadius={1.1}
									charGap={3}
									color={isDark ? '#86EFAC' : '#15803D'}
									dimColor={isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(24, 24, 27, 0.08)'}
								/>
							</div>
							<div class="finish-stat">
								<span class="finish-stat-label">{t.time}</span>
								<DotMatrixValue
									value={elapsedTime}
									cellSize={3.0}
									dotRadius={1.1}
									charGap={3}
									color={isDark ? '#F4F5F7' : '#18181B'}
									dimColor={isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(24, 24, 27, 0.08)'}
								/>
							</div>
						</div>

						<div class="char-breakdown tnum">
							<span class="micro-badge badge-mint">صحیح: {correctKeystrokes}</span>
							<span class="micro-badge badge-coral">غلط: {incorrectKeystrokes}</span>
							<span class="micro-badge badge-slate">کل: {totalKeystrokes}</span>
						</div>

						<button
							type="button"
							onclick={resetGame}
							class="pill-btn pill-btn-lime modal-cta lg-pressable"
						>
							{t.restart}
						</button>
					</div>
				{:else}
					<div class="bento-card stage-card stage-idle">
						<p class="idle-text">{t.subtitle}</p>
					</div>
				{/if}
			</section>

			<!-- Metro Map Bento Card -->
			<section class="bento-card map-card" aria-label="نقشه مترو">
				<div class="map-status-bar">
					<span class="map-station-chip">
						<span class="map-dot" style="background: {currentLine.color}" aria-hidden="true"></span>
						<span class="map-label">{t.currentStation}:</span>
						<strong>{targetStationName}</strong>
					</span>
					<span class="micro-badge badge-lime tnum">{Math.round(progressPercent)}%</span>
				</div>

				<div class="map-canvas">
					<svg viewBox="{camX.current} {camY.current} 200 200" class="metro-map">
						<defs>
							<pattern
								id="metro-dot-grid"
								width="16"
								height="16"
								patternUnits="userSpaceOnUse"
							>
								<circle cx="8" cy="8" r="0.7" fill={isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'} />
							</pattern>
						</defs>

						<rect
							x={camX.current - 20}
							y={camY.current - 20}
							width="240"
							height="240"
							fill="url(#metro-dot-grid)"
						/>

						<!-- Inactive metro lines -->
						{#each metroLinePaths as line (line.id)}
							{#if line.id !== currentLine.id}
								<path
									d={line.d}
									fill="none"
									stroke={line.color}
									stroke-width="2.2"
									stroke-linecap="round"
									stroke-linejoin="round"
									opacity="0.24"
								/>
							{/if}
						{/each}

						<!-- Active metro line (soft outer casing + crisp core) -->
						{#each metroLinePaths as line (line.id)}
							{#if line.id === currentLine.id}
								<path
									d={line.d}
									fill="none"
									stroke={line.color}
									stroke-width="9"
									stroke-linecap="round"
									stroke-linejoin="round"
									opacity="0.14"
								/>
								<path
									d={line.d}
									fill="none"
									stroke={line.color}
									stroke-width="4.4"
									stroke-linecap="round"
									stroke-linejoin="round"
									opacity="0.96"
								/>
							{/if}
						{/each}

						<!-- All stations along the active line -->
						{#each currentLine.stations as station, i (i)}
							{#if i !== currentIndex}
								<circle
									cx={station.x}
									cy={station.y}
									r={Math.abs(i - currentIndex) === 1 ? 3.8 : 2.3}
									fill={i < currentIndex ? currentLine.color : isDark ? '#11141B' : '#FFFFFF'}
									stroke={i < currentIndex
										? isDark
											? '#11141B'
											: '#FFFFFF'
										: currentLine.color}
									stroke-width={Math.abs(i - currentIndex) === 1 ? '1.6' : '1.2'}
									opacity={Math.abs(i - currentIndex) === 1 ? '1' : '0.65'}
								/>
							{/if}
						{/each}

						<!-- Adjacent station labels + active station node & label on top -->
						{#each visibleMapStations as { station, idx: i } (i)}
							{@const labelPos = getStationLabelPos(station, i)}
							<g class="station-group">
								{#if i === currentIndex}
									<circle
										cx={station.x}
										cy={station.y}
										r="13"
										fill="none"
										stroke={currentLine.color}
										stroke-width="1.8"
										class="pulse-ring"
									/>
									<circle
										cx={station.x}
										cy={station.y}
										r="6.5"
										fill={currentLine.color}
										stroke={isDark ? '#11141B' : '#FFFFFF'}
										stroke-width="2.2"
									/>
									<circle
										cx={station.x}
										cy={station.y}
										r="2.2"
										fill={isDark ? '#11141B' : '#FFFFFF'}
									/>
								{/if}
								<text
									x={labelPos.x}
									y={labelPos.y}
									text-anchor={labelPos.anchor}
									class="station-name"
									class:active-name={i === currentIndex}
									class:passed-name={i < currentIndex}
								>
									{getStationName(station)}
								</text>
							</g>
						{/each}
					</svg>
				</div>
			</section>
		</main>
	</div>

	<!-- Start / Language & Route Selection Modal (Light Frosted Soft-Bento) -->
	{#if showStartModal}
		<div
			class="modal-overlay"
			transition:fade={{ duration: 160 }}
			onclick={(e) => {
				if (e.target === e.currentTarget) {
					isLineDropdownOpen = false;
					isStationDropdownOpen = false;
				}
			}}
			role="presentation"
		>
			<div
				class="modal-panel glass"
				transition:fly={{ y: 12, duration: 220, easing: cubicOut }}
				role="dialog"
				aria-modal="true"
				aria-labelledby="start-modal-title"
				tabindex="-1"
			>
				<div class="modal-header">
					<h2 id="start-modal-title">{t.selectStartTitle}</h2>
					<p>{t.selectStartDesc}</p>
				</div>

				<div class="modal-form-group">
					<span class="form-label">{t.selectLangLabel}</span>
					<div class="segmented-bento" role="tablist" aria-label={t.selectLangLabel}>
						<button
							type="button"
							role="tab"
							aria-selected={lang === 'fa'}
							class="seg-btn lg-pressable"
							class:selected={lang === 'fa'}
							onclick={() => (lang = 'fa')}
						>
							فارسی (Persian)
						</button>
						<button
							type="button"
							role="tab"
							aria-selected={lang === 'en'}
							class="seg-btn lg-pressable"
							class:selected={lang === 'en'}
							onclick={() => (lang = 'en')}
						>
							English (EN)
						</button>
					</div>
				</div>

				<div class="modal-form-group">
					<label class="form-label" for="line-dropdown-trigger">{t.selectLineLabel}</label>
					<div class="custom-dropdown">
						<button
							id="line-dropdown-trigger"
							type="button"
							class="dropdown-trigger lg-pressable"
							onclick={() => {
								isLineDropdownOpen = !isLineDropdownOpen;
								isStationDropdownOpen = false;
							}}
						>
							<span class="trigger-text">
								<span class="color-indicator" style="background: {selectedStartLine.color}"></span>
								{getLineName(selectedStartLine)}
							</span>
							<span class="chevron" class:open={isLineDropdownOpen}>▾</span>
						</button>

						{#if isLineDropdownOpen}
							<div class="dropdown-menu scrollable" transition:fade={{ duration: 130 }}>
								{#each metroLines as line, i (line.id)}
									<button
										type="button"
										class="dropdown-item"
										class:selected={i === selectedStartLineIndex}
										onclick={() => {
											selectedStartLineIndex = i;
											selectedStartStationIndex = 0;
											isLineDropdownOpen = false;
										}}
									>
										<span class="color-indicator" style="background: {line.color}"></span>
										<span>{getLineName(line)}</span>
									</button>
								{/each}
							</div>
						{/if}
					</div>
				</div>

				<div class="modal-form-group">
					<label class="form-label" for="station-dropdown-trigger">{t.selectStationLabel}</label>
					<div class="custom-dropdown">
						<button
							id="station-dropdown-trigger"
							type="button"
							class="dropdown-trigger lg-pressable"
							onclick={() => {
								isStationDropdownOpen = !isStationDropdownOpen;
								isLineDropdownOpen = false;
							}}
						>
							<span class="trigger-text">{getStationName(selectedStartStation)}</span>
							<span class="chevron" class:open={isStationDropdownOpen}>▾</span>
						</button>

						{#if isStationDropdownOpen}
							<div class="dropdown-menu scrollable drop-up" transition:fade={{ duration: 130 }}>
								{#each selectedStartLine.stations as station, i (i)}
									<button
										type="button"
										class="dropdown-item"
										class:selected={i === selectedStartStationIndex}
										onclick={() => {
											selectedStartStationIndex = i;
											isStationDropdownOpen = false;
										}}
									>
										{getStationName(station)}
									</button>
								{/each}
							</div>
						{/if}
					</div>
				</div>

				<button
					type="button"
					class="pill-btn pill-btn-lime modal-cta lg-pressable"
					onclick={startJourney}
				>
					{t.startBtn}
				</button>
			</div>
		</div>
	{/if}

	<!-- Records Modal -->
	{#if showRecordsModal}
		<div class="modal-overlay" transition:fade={{ duration: 160 }}>
			<div
				class="modal-panel records-modal glass"
				transition:fly={{ y: 12, duration: 220, easing: cubicOut }}
				role="dialog"
				aria-modal="true"
				aria-labelledby="records-modal-title"
				tabindex="-1"
			>
				<div class="modal-header">
					<h2 id="records-modal-title">{t.recordsTitle}</h2>
				</div>

				{#if storedRecords.length === 0}
					<p class="empty-records">{t.noRecords}</p>
				{:else}
					<div class="records-list">
						{#each storedRecords as rec (rec.date + rec.wpm)}
							<div class="record-row">
								<div class="rec-header">
									<strong class="rec-line">{rec.lineName}</strong>
									<span class="micro-badge badge-slate">{rec.lang}</span>
								</div>
								<div class="rec-stats tnum">
									<span class="micro-badge badge-lime">{rec.wpm} WPM</span>
									<span class="micro-badge badge-mint">{rec.accuracy}%</span>
									<span class="micro-badge badge-slate">{rec.time}s</span>
								</div>
								<div class="rec-date">{new Date(rec.date).toLocaleString()}</div>
							</div>
						{/each}
					</div>
				{/if}

				<div class="modal-actions-stack">
					<button
						type="button"
						class="pill-btn pill-btn-dark modal-cta lg-pressable"
						onclick={() => (showRecordsModal = false)}
					>
						{t.close}
					</button>
					<button
						type="button"
						class="pill-btn modal-cta lg-pressable"
						onclick={backToMainFromRecords}
					>
						{t.backToMain}
					</button>
				</div>
			</div>
		</div>
	{/if}

	<!-- Line Collision / Interchange Modal -->
	{#if showCollisionModal}
		<div class="modal-overlay" transition:fade={{ duration: 160 }}>
			<div
				class="modal-panel glass"
				transition:fly={{ y: 12, duration: 220, easing: cubicOut }}
				role="dialog"
				aria-modal="true"
				tabindex="-1"
			>
				<div class="modal-header">
					<h2>{t.collisionTitle}</h2>
					<p>{t.collisionReached} <strong>{pendingStationName}</strong></p>
					<p class="sub-desc">{t.collisionDesc}</p>
				</div>

				<div class="modal-actions-stack">
					{#each interchangeOptions as optLine (optLine.id)}
						<button
							type="button"
							class="pill-btn modal-cta lg-pressable"
							onclick={() => selectInterchangeLine(optLine)}
						>
							<span class="color-indicator" style="background: {optLine.color}"></span>
							<span>{t.continueWith} {getLineName(optLine)}</span>
						</button>
					{/each}

					<button
						type="button"
						class="pill-btn pill-btn-lime modal-cta lg-pressable"
						onclick={continueSameLine}
					>
						{t.continueSame}
					</button>
				</div>
			</div>
		</div>
	{/if}

	<!-- Line End / Course End Modal -->
	{#if showLineEndModal}
		<div class="modal-overlay" transition:fade={{ duration: 160 }}>
			<div
				class="modal-panel glass"
				transition:fly={{ y: 12, duration: 220, easing: cubicOut }}
				role="dialog"
				aria-modal="true"
				tabindex="-1"
			>
				<div class="modal-header">
					<h2>{t.lineEndTitle}</h2>
					<p>{t.lineEndDesc}</p>
				</div>

				<div class="modal-actions-stack">
					<button
						type="button"
						class="pill-btn modal-cta lg-pressable"
						onclick={reverseDirectionAndContinue}
					>
						{t.reverseDir}
					</button>
					<button
						type="button"
						class="pill-btn pill-btn-lime modal-cta lg-pressable"
						onclick={finishCourse}
					>
						{t.finish}
					</button>
				</div>
			</div>
		</div>
	{/if}

	<!-- Guide Modal (Touch Typing Practice) -->
	{#if showGuideModal}
		<div
			class="modal-overlay"
			transition:fade={{ duration: 160 }}
			onclick={(e) => {
				if (e.target === e.currentTarget) showGuideModal = false;
			}}
			role="presentation"
		>
			<div
				class="modal-panel glass"
				transition:fly={{ y: 12, duration: 220, easing: cubicOut }}
				role="dialog"
				aria-modal="true"
				aria-labelledby="guide-modal-title"
				tabindex="-1"
			>
				<div class="modal-header">
					<span class="micro-badge badge-lime">تمرین تایپ ده انگشتی</span>
					<h2 id="guide-modal-title" style="margin-top: 8px;">{t.guideTitle}</h2>
					<p>{t.guideDesc}</p>
				</div>

				<div class="guide-list">
					<div class="guide-item">
						<span class="micro-badge badge-mint">۱</span>
						<div>
							<strong>موقعیت انگشتان (Home Row)</strong>
							<p>انگشتان را روی ردیف وسط کیبورد بگذارید و بدون نگاه کردن به کلیدها تایپ کنید.</p>
						</div>
					</div>
					<div class="guide-item">
						<span class="micro-badge badge-slate">۲</span>
						<div>
							<strong>دقت قبل از سرعت</strong>
							<p>هنگام زدن کلید اشتباه، مکان‌نما متوقف می‌شود تا حافظه عضلانی شما اصلاح شود.</p>
						</div>
					</div>
					<div class="guide-item">
						<span class="micro-badge badge-slate">۳</span>
						<div>
							<strong>نیم‌فاصله هوشمند و کنترل سریع</strong>
							<p>در کلمات مرکب فارسی می‌توانید از نیم‌فاصله، فاصله یا تایپ پیوسته استفاده کنید و با Esc توقف بزنید.</p>
						</div>
					</div>
				</div>

				<button
					type="button"
					class="pill-btn pill-btn-dark modal-cta lg-pressable"
					onclick={() => (showGuideModal = false)}
				>
					{t.close}
				</button>
			</div>
		</div>
	{/if}

	<!-- Pause Overlay -->
	{#if isPaused}
		<div class="modal-overlay" transition:fade={{ duration: 160 }}>
			<div
				class="modal-panel pause-modal glass"
				transition:fly={{ y: 12, duration: 220, easing: cubicOut }}
				role="dialog"
				aria-modal="true"
				tabindex="-1"
			>
				<div class="modal-header">
					<h2>{t.pausedTitle}</h2>
					<p>{t.pausedDesc}</p>
				</div>
				<button
					type="button"
					class="pill-btn pill-btn-lime modal-cta lg-pressable"
					onclick={togglePause}
				>
					{t.resume}
				</button>
			</div>
		</div>
	{/if}
</div>

<style>
	* {
		box-sizing: border-box;
	}

	.bento-shell {
		height: 100dvh;
		overflow: hidden;
		padding: clamp(10px, 1.6vw, 22px);
		background: var(--ground);
		display: flex;
		flex-direction: column;
		direction: rtl;
		text-align: right;
		font-family: var(--font);
	}

	.bento-frame {
		flex: 1;
		min-height: 0;
		width: 100%;
		max-width: 1220px;
		margin: 0 auto;
		display: flex;
		flex-direction: column;
		gap: clamp(12px, 1.6vh, 16px);
	}

	/* Standard Soft-Bento Card */
	.bento-card {
		background: var(--surface);
		border: 1px solid var(--bento-border);
		border-radius: var(--r-bento);
		box-shadow: var(--bento-shadow);
	}

	/* Header Telemetry Bar */
	.bento-header {
		flex-shrink: 0;
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: clamp(8px, 1.2vw, 14px);
		padding: clamp(10px, 1.2vw, 14px) clamp(14px, 1.6vw, 20px);
	}

	.brand-group {
		display: flex;
		align-items: center;
		gap: 10px;
		flex-wrap: wrap;
	}

	.brand-dot {
		width: 10px;
		height: 10px;
		border-radius: var(--r-pill);
		transition: background 220ms var(--ease-out);
	}

	.brand-title {
		margin: 0;
		font-size: var(--t-title-3);
		font-weight: 700;
		color: var(--label);
		letter-spacing: -0.02em;
	}

	.line-pill {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 4px 10px;
		border-radius: var(--r-pill);
		background: var(--badge-slate-bg);
		font-size: var(--t-caption-1);
		font-weight: 600;
		color: var(--label);
	}

	.line-pill-dot {
		width: 8px;
		height: 8px;
		border-radius: 50%;
	}

	/* 5x7 LED Dot-Matrix KPI Strip */
	.kpi-strip {
		display: flex;
		align-items: center;
		gap: 12px;
		flex-wrap: wrap;
	}

	.kpi-pill {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		padding: 5px 10px;
		border-radius: var(--r-pill);
		background: var(--surface-2);
		border: 1px solid var(--bento-border);
	}

	.kpi-readout {
		display: inline-flex;
		align-items: baseline;
		gap: 4px;
	}

	.kpi-unit {
		font-family: var(--font-display);
		font-size: 10px;
		font-weight: 700;
		color: var(--label-3);
	}

	/* Micro-Status Badges */
	.micro-badge {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 2px 10px;
		border-radius: var(--r-pill);
		font-size: 11px;
		font-weight: 600;
		line-height: 1.5;
	}

	.badge-lime {
		background: var(--badge-lime-bg);
		color: var(--badge-lime-fg);
	}

	.badge-coral {
		background: var(--badge-coral-bg);
		color: var(--badge-coral-fg);
	}

	.badge-mint {
		background: var(--badge-mint-bg);
		color: var(--badge-mint-fg);
	}

	.badge-slate {
		background: var(--badge-slate-bg);
		color: var(--badge-slate-fg);
	}

	/* Pill Actions */
	.toolbar-actions {
		display: flex;
		align-items: center;
		gap: 8px;
		flex-wrap: wrap;
	}

	.pill-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		min-height: 36px;
		padding: 7px 14px;
		border-radius: var(--r-pill);
		border: 1px solid var(--bento-border);
		background: var(--surface-2);
		color: var(--label);
		font-family: var(--font);
		font-size: var(--t-footnote);
		font-weight: 600;
		cursor: pointer;
		transition:
			background var(--dur-fast) var(--ease-out),
			transform var(--dur-fast) var(--ease-out),
			box-shadow var(--dur-fast) var(--ease-out);
	}

	.pill-btn:hover {
		background: var(--pill-hover);
	}

	.pill-btn-dark {
		background: var(--btn-dark-bg);
		color: var(--btn-dark-fg);
		border-color: transparent;
	}

	.pill-btn-dark:hover {
		background: var(--btn-dark-hover);
	}

	.pill-btn-lime {
		background: var(--badge-lime-bg);
		color: var(--badge-lime-fg);
		border-color: rgba(24, 24, 27, 0.08);
		box-shadow: 0 6px 18px rgba(217, 249, 62, 0.35);
	}

	.pill-btn-lime:hover {
		background: #cff326;
	}

	.pill-icon-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 36px;
		height: 36px;
		border-radius: var(--r-pill);
		border: 1px solid var(--bento-border);
		background: var(--surface-2);
		color: var(--label-2);
		cursor: pointer;
		transition:
			color var(--dur-fast) var(--ease-out),
			background var(--dur-fast) var(--ease-out),
			transform var(--dur-fast) var(--ease-out);
	}

	.pill-icon-btn:hover {
		color: var(--label);
		background: var(--pill-hover);
	}

	.lg-pressable:active {
		transform: scale(0.96);
	}

	/* Main Bento Grid */
	.bento-workspace {
		flex: 1;
		min-height: 0;
		min-width: 0;
		display: grid;
		grid-template-columns: 1.25fr 0.95fr;
		grid-template-rows: minmax(0, 1fr);
		gap: clamp(12px, 1.6vw, 16px);
		align-items: stretch;
	}

	.typing-stage,
	.map-card {
		display: flex;
		flex-direction: column;
		min-height: 0;
		min-width: 0;
	}

	.stage-card,
	.map-card {
		padding: clamp(16px, 2.2vw, 24px);
		height: 100%;
		min-height: 0;
		overflow: hidden;
	}

	.stage-card {
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		gap: clamp(10px, 1.6vh, 18px);
	}

	.stage-idle {
		justify-content: center;
		align-items: center;
	}

	.idle-text {
		color: var(--label-2);
		font-size: var(--t-headline);
		margin: 0;
	}

	.stage-meta {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
	}

	.stage-title-row {
		display: flex;
		align-items: center;
		gap: 8px;
	}

	.stage-caption {
		font-size: var(--t-subhead);
		font-weight: 600;
		color: var(--label-2);
	}

	.progress-meta {
		display: flex;
		align-items: center;
		gap: 8px;
		font-size: var(--t-footnote);
	}

	.progress-label {
		color: var(--label-3);
	}

	.progress-track {
		width: 100%;
		height: 7px;
		border-radius: var(--r-pill);
		background: var(--badge-slate-bg);
		overflow: hidden;
	}

	.progress-fill {
		height: 100%;
		border-radius: inherit;
		transition: width var(--dur-normal) var(--ease-out);
	}

	/* Pure White Bento Typing Prompt */
	.typing-prompt-surface {
		flex: 1;
		min-height: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: clamp(14px, 2.2vw, 28px) clamp(12px, 2vw, 24px);
		border-radius: var(--r-card);
		background: var(--surface-inset);
		border: 1px solid var(--bento-border);
		cursor: text;
		position: relative;
		overflow: hidden;
	}

	.ghost-text-wrapper {
		position: relative;
		width: 100%;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.ghost-text-chars {
		font-family: var(--font);
		font-size: clamp(26px, 3.4vw, 40px);
		font-weight: 600;
		line-height: 1.5;
		text-align: center;
		user-select: none;
		white-space: pre-wrap;
		font-variant-ligatures: no-common-ligatures contextual;
		font-feature-settings:
			'liga' 0,
			'dlig' 0,
			'calt' 1,
			'rlig' 1;
	}

	.ghost-text-chars span {
		display: inline;
		font-weight: inherit;
		font-family: inherit;
		letter-spacing: 0;
		transition:
			color 100ms ease,
			text-shadow 100ms ease;
	}

	.char-untyped {
		color: var(--untyped-ink);
	}

	.char-correct {
		color: var(--label);
		text-shadow: 0 0 0.025em currentColor;
	}

	.char-error {
		color: var(--badge-coral-fg);
		background: var(--badge-coral-bg);
		box-shadow: inset 0 -2px 0 var(--badge-coral-fg);
		border-radius: 4px;
	}

	.char-extra {
		color: var(--badge-coral-fg);
		background: var(--badge-coral-bg);
		border-radius: 4px;
		text-decoration: line-through rgba(220, 38, 38, 0.65);
	}

	.fluid-caret {
		position: absolute;
		top: 0;
		left: 0;
		width: 2.5px;
		border-radius: 2px;
		background: var(--caret-ink);
		box-shadow: 0 0 8px var(--caret-glow);
		pointer-events: none;
		transition: transform 90ms cubic-bezier(0.22, 1, 0.36, 1);
		animation: caret-blink 1.05s ease-in-out infinite;
	}

	@keyframes caret-blink {
		0%,
		49% {
			opacity: 1;
		}
		50%,
		100% {
			opacity: 0.22;
		}
	}

	.hidden-typing-input {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		opacity: 0;
		border: 0;
		outline: none;
		cursor: text;
	}

	.stage-footer {
		display: flex;
		align-items: center;
		justify-content: space-between;
		font-size: var(--t-caption-1);
		color: var(--label-3);
	}

	/* Finish Summary Card with Signature Mesh Gradient Hero */
	.finish-card {
		align-items: center;
		justify-content: center;
		text-align: center;
	}

	.finish-hero-mesh {
		width: 100%;
		padding: 20px 18px;
		border-radius: var(--r-card);
		background: linear-gradient(135deg, #528b9e 0%, #244d5e 100%);
		color: #ffffff;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 10px;
	}

	.finish-hero-kpi {
		display: flex;
		align-items: baseline;
		gap: 10px;
	}

	.finish-hero-unit {
		font-family: var(--font-display);
		font-size: 12px;
		font-weight: 700;
		letter-spacing: 0.06em;
		opacity: 0.85;
	}

	.finish-stats-grid {
		display: grid;
		grid-template-columns: repeat(3, minmax(84px, 1fr));
		gap: 10px;
		width: 100%;
	}

	.finish-stat {
		padding: 12px 10px;
		border-radius: var(--r-card);
		background: var(--surface-2);
		border: 1px solid var(--bento-border);
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8px;
	}

	.finish-stat-label {
		font-size: var(--t-caption-1);
		font-weight: 600;
		color: var(--label-3);
	}

	.char-breakdown {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-wrap: wrap;
		gap: 8px;
	}

	/* Metro Map Bento Card */
	.map-card {
		gap: 14px;
	}

	.map-status-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		font-size: var(--t-subhead);
	}

	.map-station-chip {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		color: var(--label);
	}

	.map-dot {
		width: 9px;
		height: 9px;
		border-radius: 50%;
	}

	.map-label {
		color: var(--label-2);
	}

	.map-canvas {
		flex: 1;
		min-height: 0;
		border-radius: var(--r-card);
		background: var(--map-bg);
		border: 1px solid var(--bento-border);
		overflow: hidden;
	}

	.metro-map {
		width: 100%;
		height: 100%;
		min-height: 0;
		display: block;
	}

	.station-name {
		font-family: var(--font);
		font-size: 7.5px;
		fill: var(--map-text);
		font-weight: 600;
		paint-order: stroke fill;
		stroke: var(--map-halo);
		stroke-width: 3.2px;
		stroke-linejoin: round;
	}

	.station-name.active-name {
		fill: var(--map-text-active);
		font-weight: 700;
		font-size: 9.2px;
	}

	.station-name.passed-name {
		fill: var(--map-text-passed);
	}

	.pulse-ring {
		transform-origin: center;
		animation: pulse 2s var(--ease-out) infinite;
	}

	@keyframes pulse {
		0% {
			opacity: 0.9;
			stroke-width: 1.8;
		}
		70% {
			opacity: 0.15;
			stroke-width: 0.6;
		}
		100% {
			opacity: 0.9;
			stroke-width: 1.8;
		}
	}

	/* Light Frosted Soft-Bento Modals */
	.modal-overlay {
		position: fixed;
		inset: 0;
		z-index: 80;
		display: flex;
		align-items: center;
		justify-content: center;
		overflow-y: auto;
		padding: 20px;
		background: var(--overlay-bg);
		-webkit-backdrop-filter: blur(8px);
		backdrop-filter: blur(8px);
	}

	.guide-list {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}

	.guide-item {
		display: flex;
		align-items: flex-start;
		gap: 10px;
		padding: 12px 14px;
		border-radius: var(--r-row);
		background: var(--surface-2);
		border: 1px solid var(--bento-border);
	}

	.guide-item strong {
		display: block;
		font-size: var(--t-footnote);
		color: var(--label);
		margin-bottom: 2px;
	}

	.guide-item p {
		margin: 0;
		font-size: var(--t-caption-1);
		color: var(--label-2);
		line-height: 1.55;
	}

	.modal-panel {
		width: 100%;
		max-width: 460px;
		margin: auto;
		overflow: visible;
		padding: clamp(20px, 2.5vw, 28px);
		border-radius: var(--r-bento);
		display: flex;
		flex-direction: column;
		gap: 16px;
	}

	.records-modal {
		max-width: 540px;
	}

	.modal-header h2 {
		margin: 0 0 6px;
		font-size: var(--t-title-2);
		font-weight: 700;
		color: var(--label);
		letter-spacing: -0.02em;
	}

	.modal-header p {
		margin: 0;
		font-size: var(--t-subhead);
		color: var(--label-2);
	}

	.sub-desc {
		margin-top: 6px !important;
		color: var(--label-3) !important;
	}

	.modal-form-group {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.form-label {
		font-size: var(--t-footnote);
		font-weight: 600;
		color: var(--label-2);
	}

	.segmented-bento {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 6px;
		padding: 4px;
		border-radius: var(--r-pill);
		background: var(--badge-slate-bg);
		border: 1px solid var(--bento-border);
	}

	.seg-btn {
		min-height: 38px;
		border: 0;
		border-radius: var(--r-pill);
		background: transparent;
		color: var(--label-2);
		font-family: var(--font);
		font-size: var(--t-footnote);
		font-weight: 600;
		cursor: pointer;
		transition:
			background var(--dur-fast) var(--ease-out),
			color var(--dur-fast) var(--ease-out),
			transform var(--dur-fast) var(--ease-out);
	}

	.seg-btn.selected {
		background: var(--badge-lime-bg);
		color: var(--badge-lime-fg);
		box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
	}

	.custom-dropdown {
		position: relative;
	}

	.dropdown-trigger {
		width: 100%;
		min-height: 44px;
		padding: 10px 14px;
		border-radius: var(--r-ctrl);
		border: 1px solid var(--separator);
		background: var(--surface);
		color: var(--label);
		font-family: var(--font);
		font-size: var(--t-subhead);
		font-weight: 500;
		display: flex;
		align-items: center;
		justify-content: space-between;
		cursor: pointer;
		transition: border-color var(--dur-fast) var(--ease-out);
	}

	.dropdown-trigger:hover {
		border-color: rgba(24, 24, 27, 0.22);
	}

	.trigger-text {
		display: inline-flex;
		align-items: center;
		gap: 8px;
	}

	.color-indicator {
		width: 10px;
		height: 10px;
		border-radius: 50%;
		flex: none;
	}

	.chevron {
		font-size: 12px;
		color: var(--label-3);
		transition: transform var(--dur-fast) var(--ease-out);
	}

	.chevron.open {
		transform: rotate(180deg);
	}

	.dropdown-menu {
		position: absolute;
		top: calc(100% + 6px);
		left: 0;
		right: 0;
		z-index: 60;
		border-radius: var(--r-row);
		padding: 6px;
		display: flex;
		flex-direction: column;
		gap: 2px;
		background: var(--dropdown-bg);
		border: 1px solid var(--bento-border);
		box-shadow: 0 20px 48px rgba(15, 23, 42, 0.18);
	}

	.dropdown-menu.drop-up {
		top: auto;
		bottom: calc(100% + 6px);
	}

	.dropdown-menu.scrollable {
		max-height: min(210px, 34dvh);
		overflow-y: auto;
		scrollbar-width: thin;
		scrollbar-color: rgba(24, 24, 27, 0.18) transparent;
	}

	.dropdown-menu.scrollable::-webkit-scrollbar,
	.records-list::-webkit-scrollbar {
		width: 5px;
	}

	.dropdown-menu.scrollable::-webkit-scrollbar-track,
	.records-list::-webkit-scrollbar-track {
		background: transparent;
	}

	.dropdown-menu.scrollable::-webkit-scrollbar-thumb,
	.records-list::-webkit-scrollbar-thumb {
		background: rgba(24, 24, 27, 0.18);
		border-radius: 999px;
	}

	.dropdown-item {
		width: 100%;
		min-height: 38px;
		padding: 8px 12px;
		border: 0;
		border-radius: 9px;
		background: transparent;
		color: var(--label);
		font-family: var(--font);
		font-size: var(--t-footnote);
		text-align: right;
		display: flex;
		align-items: center;
		gap: 8px;
		cursor: pointer;
		transition: background var(--dur-fast) var(--ease-out);
	}

	.dropdown-item:hover {
		background: var(--badge-slate-bg);
	}

	.dropdown-item.selected {
		background: var(--badge-lime-bg);
		color: var(--badge-lime-fg);
		font-weight: 600;
	}

	.modal-cta {
		width: 100%;
		min-height: 44px;
		font-size: var(--t-subhead);
	}

	.modal-actions-stack {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}

	.records-list {
		display: flex;
		flex-direction: column;
		gap: 10px;
		max-height: 280px;
		overflow-y: auto;
	}

	.record-row {
		padding: 12px 14px;
		border-radius: var(--r-row);
		background: var(--surface-2);
		border: 1px solid var(--bento-border);
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.rec-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		font-size: var(--t-footnote);
	}

	.rec-stats {
		display: flex;
		gap: 8px;
		flex-wrap: wrap;
	}

	.rec-date {
		font-size: var(--t-caption-2);
		color: var(--label-3);
	}

	.empty-records {
		margin: 0;
		color: var(--label-2);
		font-size: var(--t-subhead);
	}

	@media (max-width: 900px) {
		.bento-workspace {
			grid-template-columns: 1fr;
			grid-template-rows: minmax(0, 1.1fr) minmax(0, 0.9fr);
		}
	}

	@media (max-width: 600px) {
		.bento-shell {
			padding: 8px;
		}
		.bento-header {
			padding: 10px 12px;
			border-radius: 20px;
			gap: 8px;
		}
		.brand-title {
			font-size: 15px;
		}
		.kpi-strip {
			gap: 6px;
		}
		.kpi-pill {
			padding: 4px 8px;
			gap: 6px;
		}
		.pill-btn {
			min-height: 32px;
			padding: 5px 10px;
			font-size: 12px;
		}
		.pill-icon-btn {
			width: 32px;
			height: 32px;
		}
		.ghost-text-chars {
			font-size: clamp(20px, 5.2vw, 30px);
		}
		.finish-stats-grid {
			grid-template-columns: 1fr;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.pulse-ring,
		.fluid-caret {
			animation: none;
		}
		.fluid-caret {
			transition: none;
			opacity: 1;
		}
	}
</style>
