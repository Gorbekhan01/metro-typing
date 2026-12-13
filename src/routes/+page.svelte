<script lang="ts">
	import { metroLines, getInterchangeLines } from '$lib/metroLib';
	import { refract } from '$lib/utils/refraction';
	import type { LanguageMode, MetroLine, MetroStation, TypingRecord } from '$lib/types';
	import { fade, fly } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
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
	let gameFinished = $state(false);
	let isPaused = $state(false);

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
		ambientGlow: string;
	}

	const defaultLimeTheme: ThemePalette = {
		tint: '#a3e635',
		tintHover: '#bef264',
		tintSoft: 'rgba(163, 230, 53, 0.14)',
		tintGlow: 'rgba(163, 230, 53, 0.24)',
		onTint: '#091102',
		ambientGlow: 'rgba(163, 230, 53, 0.10)'
	};

	const pausedAmberTheme: ThemePalette = {
		tint: '#f59e0b',
		tintHover: '#fbbf24',
		tintSoft: 'rgba(245, 158, 11, 0.15)',
		tintGlow: 'rgba(245, 158, 11, 0.25)',
		onTint: '#140c02',
		ambientGlow: 'rgba(245, 158, 11, 0.10)'
	};

	const lineThemes: Record<number, ThemePalette> = {
		1: {
			tint: '#e31e24',
			tintHover: '#f04449',
			tintSoft: 'rgba(227, 30, 36, 0.16)',
			tintGlow: 'rgba(227, 30, 36, 0.28)',
			onTint: '#ffffff',
			ambientGlow: 'rgba(227, 30, 36, 0.12)'
		},
		2: {
			tint: '#005eb8',
			tintHover: '#2b7de0',
			tintSoft: 'rgba(0, 94, 184, 0.18)',
			tintGlow: 'rgba(0, 94, 184, 0.30)',
			onTint: '#ffffff',
			ambientGlow: 'rgba(0, 94, 184, 0.13)'
		},
		3: {
			tint: '#68c63f',
			tintHover: '#84d85f',
			tintSoft: 'rgba(104, 198, 63, 0.15)',
			tintGlow: 'rgba(104, 198, 63, 0.26)',
			onTint: '#061402',
			ambientGlow: 'rgba(104, 198, 63, 0.11)'
		},
		4: {
			tint: '#fbb03b',
			tintHover: '#fcc364',
			tintSoft: 'rgba(251, 176, 59, 0.16)',
			tintGlow: 'rgba(251, 176, 59, 0.26)',
			onTint: '#171002',
			ambientGlow: 'rgba(251, 176, 59, 0.11)'
		},
		5: {
			tint: '#7ac943',
			tintHover: '#94d864',
			tintSoft: 'rgba(122, 201, 67, 0.15)',
			tintGlow: 'rgba(122, 201, 67, 0.26)',
			onTint: '#071402',
			ambientGlow: 'rgba(122, 201, 67, 0.11)'
		},
		6: {
			tint: '#9465bd',
			tintHover: '#ac84cf',
			tintSoft: 'rgba(148, 101, 189, 0.17)',
			tintGlow: 'rgba(148, 101, 189, 0.28)',
			onTint: '#ffffff',
			ambientGlow: 'rgba(148, 101, 189, 0.12)'
		},
		7: {
			tint: '#f37021',
			tintHover: '#f78c4b',
			tintSoft: 'rgba(243, 112, 33, 0.16)',
			tintGlow: 'rgba(243, 112, 33, 0.27)',
			onTint: '#170a02',
			ambientGlow: 'rgba(243, 112, 33, 0.11)'
		}
	};

	let activeTheme = $derived.by<ThemePalette>(() => {
		if (isPaused) return pausedAmberTheme;
		if (showStartModal) return lineThemes[selectedStartLine.id] ?? defaultLimeTheme;
		return lineThemes[currentLine.id] ?? defaultLimeTheme;
	});

	const getStationName = (station: MetroStation): string =>
		lang === 'en' ? station.nameEn : station.nameFa;

	const getLineName = (line: MetroLine): string => (lang === 'en' ? line.nameEn : line.nameFa);

	let targetStationName = $derived(targetStation ? getStationName(targetStation) : '');

	function normalizeChar(ch: string): string {
		return ch
			.normalize('NFKC')
			.replace(/\u064A/g, '\u06CC') // Arabic Yeh -> Persian Yeh
			.replace(/\u0649/g, '\u06CC') // Alef Maksura -> Persian Yeh
			.replace(/\u0643/g, '\u06A9') // Arabic Kaf -> Persian Kaf
			.replace(/\u0629/g, '\u0647') // Teh Marbuta -> Heh
			.replace(/\u06C0/g, '\u0647') // Heh with Yeh above -> Heh
			.replace(/[\u0623\u0625]/g, '\u0627') // Alef with Hamza -> Alef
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

	let viewBoxX = $derived(targetStation ? targetStation.x - 60 : 0);
	let viewBoxY = $derived(targetStation ? targetStation.y - 60 : 0);

	let selectedStartLine = $derived<MetroLine>(metroLines[selectedStartLineIndex]);
	let selectedStartStation = $derived<MetroStation>(
		selectedStartLine.stations[selectedStartStationIndex] || selectedStartLine.stations[0]
	);

	function getStationLabelPos(
		station: MetroStation,
		idx: number
	): { x: number; y: number; anchor: 'start' | 'middle' | 'end' } {
		if (idx === currentIndex) {
			return { x: station.x, y: station.y - 10, anchor: 'middle' };
		}
		const active = targetStation;
		if (!active) {
			return { x: station.x, y: station.y + 11, anchor: 'middle' };
		}
		const dx = station.x - active.x;
		const dy = station.y - active.y;
		if (Math.abs(dy) >= Math.abs(dx)) {
			// Vertical segment: stagger left and right so labels never collide with the line or active label
			return idx < currentIndex
				? { x: station.x + 7, y: station.y + 1.5, anchor: 'start' }
				: { x: station.x - 7, y: station.y + 1.5, anchor: 'end' };
		}
		// Horizontal segment: place adjacent labels below the dot, away from the active label above
		return { x: station.x, y: station.y + 11, anchor: 'middle' };
	}

	let visibleMapStations = $derived.by(() => {
		const items: Array<{ station: MetroStation; idx: number }> = [];
		currentLine.stations.forEach((station, idx) => {
			if (Math.abs(idx - currentIndex) <= 1) {
				items.push({ station, idx });
			}
		});
		// Render active station last so its label always sits on top
		return items.sort((a, b) => (a.idx === currentIndex ? 1 : b.idx === currentIndex ? -1 : a.idx - b.idx));
	});

	let hasOpenModal = $derived(
		showStartModal || showRecordsModal || showCollisionModal || showLineEndModal || isPaused
	);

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

	function handleInput(e: Event): void {
		if (gameFinished || showCollisionModal || showLineEndModal || isPaused) return;
		const target = e.currentTarget as HTMLInputElement;
		const val = expandLigatures(target.value);
		const prevLen = typedText.length;

		if (val.length > 0 && !timerStarted) {
			ensureTimerStarted();
		}

		// Handle backspace / deletion cleanly
		if (val.length <= prevLen) {
			errorBlocked = false;
			typedText = val;
			if (target.value !== val) {
				target.value = val;
			}
			pinInputCaretToEnd();
			return;
		}

		let added: string;
		if (val.startsWith(typedText)) {
			added = val.slice(prevLen);
		} else {
			let diffIdx = 0;
			while (diffIdx < prevLen && val[diffIdx] === typedText[diffIdx]) {
				diffIdx++;
			}
			added = val.slice(diffIdx, diffIdx + (val.length - prevLen));
		}

		let nextTyped = typedText;
		let blocked = false;

		for (let offset = 0; offset < added.length; offset++) {
			const idx = nextTyped.length;
			const typedChar = added[offset];
			totalKeystrokes++;

			if (idx >= targetStationName.length) {
				errorBlocked = true;
				blocked = true;
				playErrorSound();
				break;
			}

			const expectedChar = targetStationName[idx] || '';

			if (expectedChar === '\u200C') {
				// Accept explicit ZWNJ (Shift+Space) or standard Space for half-space
				if (typedChar === '\u200C' || typedChar === ' ') {
					correctKeystrokes++;
					nextTyped += '\u200C';
					errorBlocked = false;
					continue;
				}
				// Or allow continuous typing by bridging ZWNJ when the next real character matches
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

			if (normalizeChar(typedChar) === normalizeChar(expectedChar)) {
				correctKeystrokes++;
				nextTyped += expectedChar;
				errorBlocked = false;
			} else {
				// Block progression on mistyped character and trigger error state + sound
				errorBlocked = true;
				blocked = true;
				playErrorSound();
				break;
			}
		}

		typedText = nextTyped;
		if (blocked || target.value !== nextTyped) {
			target.value = nextTyped;
		}
		pinInputCaretToEnd();

		if (normalizeForCompletion(nextTyped) === normalizeForCompletion(targetStationName)) {
			completedCharsCount += targetStationName.length;
			const interchanges = getInterchangeLines(targetStationName, currentLine.id, lang);

			if (interchanges.length > 0) {
				pauseClock();
				pendingStationName = targetStationName;
				interchangeOptions = interchanges;
				showCollisionModal = true;
				typedText = '';
				target.value = '';
				errorBlocked = false;
				return;
			}

			target.value = '';
			advanceStation();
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

<div
	class="app-shell"
	dir="rtl"
	style="--tint: {activeTheme.tint}; --tint-hover: {activeTheme.tintHover}; --tint-soft: {activeTheme.tintSoft}; --tint-glow: {activeTheme.tintGlow}; --on-tint: {activeTheme.onTint}; --ambient-glow: {activeTheme.ambientGlow};"
>
	<div class="outer-frame">
		<!-- Top Floating Liquid Glass Toolbar (Functional Layer) -->
		<header class="toolbar-wrap">
			<div class="toolbar glass glass-text" data-refract use:refract>
				<div class="brand-group">
					<span class="brand-dot" aria-hidden="true"></span>
					<h1 class="brand-title">{t.title}</h1>
					<span class="line-pill" style="--line-color: {currentLine.color}">
						<span class="line-pill-dot" aria-hidden="true"></span>
						<span>{getLineName(currentLine)}</span>
					</span>
				</div>

				<div class="metrics-strip" aria-label="آمار زنده">
					<div class="metric-item">
						<span class="metric-label">{t.speed}</span>
						<span class="metric-value accent tnum">{wpm} <small>WPM</small></span>
					</div>
					<span class="metric-sep" aria-hidden="true"></span>
					<div class="metric-item">
						<span class="metric-label">{t.accuracy}</span>
						<span class="metric-value tnum">{accuracy}%</span>
					</div>
					<span class="metric-sep" aria-hidden="true"></span>
					<div class="metric-item">
						<span class="metric-label">{t.time}</span>
						<span class="metric-value tnum">{elapsedTime}s</span>
					</div>
				</div>

				<div class="toolbar-actions">
					<button
						type="button"
						class="glass-icon-btn lg-pressable"
						data-refract
						use:refract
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

					<button
						type="button"
						class="glass-btn lg-pressable"
						data-refract
						use:refract
						onclick={openRecordsModal}
					>
						{t.recordsButton}
					</button>

					{#if !showStartModal && !gameFinished}
						<button
							type="button"
							class="glass-btn lg-pressable"
							data-refract
							use:refract
							onclick={togglePause}
						>
							{isPaused ? t.resume : t.pause}
						</button>
					{/if}

					<button
						type="button"
						class="glass-btn lg-pressable"
						data-refract
						use:refract
						onclick={resetGame}
					>
						{t.startAgain}
					</button>

					<a
						href="https://github.com/Gorbekhan01"
						target="_blank"
						rel="noopener noreferrer"
						class="glass-icon-btn lg-pressable"
						data-refract
						use:refract
						aria-label="GitHub Profile"
					>
						<svg height="18" width="18" viewBox="0 0 16 16" aria-hidden="true" fill="currentColor">
							<path
								d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z"
							></path>
						</svg>
					</a>
				</div>
			</div>
		</header>

		<!-- Main Content Workspace (Opaque Content Layer — No Glass on Typing Area) -->
		<main class="main-workspace">
			<!-- Typing Stage -->
			<section class="typing-stage" aria-label="منطقه تایپ">
				{#if !gameFinished && !showStartModal}
					<div class="stage-card">
						<div class="stage-meta">
							<span class="stage-caption">{t.stationNameLabel}</span>
							<div class="progress-meta">
								<span class="progress-label">{t.progress}</span>
								<span class="progress-pct tnum">{Math.round(progressPercent)}%</span>
							</div>
						</div>

						<div class="progress-track" aria-hidden="true">
							<div class="progress-fill" style="width: {progressPercent}%"></div>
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
									value={typedText}
									oninput={handleInput}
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
							<span class="station-index tnum">
								{currentIndex + 1} / {currentLine.stations.length}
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
					<div class="stage-card finish-card" transition:fade={{ duration: 180 }}>
						<div class="finish-badge">{t.congrats}</div>
						<div class="finish-stats-grid">
							<div class="finish-stat primary">
								<span class="finish-stat-label">Net WPM</span>
								<span class="finish-stat-val accent tnum">{wpm}</span>
							</div>
							<div class="finish-stat">
								<span class="finish-stat-label">Raw WPM</span>
								<span class="finish-stat-val tnum">{rawWpm}</span>
							</div>
							<div class="finish-stat">
								<span class="finish-stat-label">{t.accuracy}</span>
								<span class="finish-stat-val tnum">{accuracy}%</span>
							</div>
							<div class="finish-stat">
								<span class="finish-stat-label">{t.time}</span>
								<span class="finish-stat-val tnum">{elapsedTime}s</span>
							</div>
						</div>
						<div class="char-breakdown tnum">
							<span>کاراکترها (صحیح / غلط / کل):</span>
							<strong class="breakdown-nums">
								<span class="bd-correct">{correctKeystrokes}</span>
								<span>/</span>
								<span class="bd-error">{incorrectKeystrokes}</span>
								<span>/</span>
								<span>{totalKeystrokes}</span>
							</strong>
						</div>
						<button
							type="button"
							onclick={resetGame}
							class="glass-btn glass-btn-primary lg-pressable"
							data-refract
							use:refract
						>
							{t.restart}
						</button>
					</div>
				{:else}
					<div class="stage-card stage-idle">
						<p class="idle-text">{t.subtitle}</p>
					</div>
				{/if}
			</section>

			<!-- Metro Map Viewport (Content Layer Card) -->
			<section class="map-card" aria-label="نقشه مترو">
				<div class="map-status-bar">
					<span class="map-station-chip">
						<span class="map-dot" aria-hidden="true"></span>
						<span class="map-label">{t.currentStation}:</span>
						<strong>{targetStationName}</strong>
					</span>
					<span class="map-progress tnum">{Math.round(progressPercent)}%</span>
				</div>

				<div class="map-canvas">
					<svg viewBox="{viewBoxX} {viewBoxY} 120 120" class="metro-map">
						{#each metroLines as line (line.id)}
							<polyline
								points={line.stations.map((s) => `${s.x},${s.y}`).join(' ')}
								fill="none"
								stroke={line.color}
								stroke-width={line.id === currentLine.id ? '4.5' : '1.8'}
								stroke-linecap="round"
								stroke-linejoin="round"
								opacity={line.id === currentLine.id ? '0.95' : '0.38'}
							/>
						{/each}

						{#each visibleMapStations as { station, idx: i } (i)}
							{@const labelPos = getStationLabelPos(station, i)}
							<g class="station-group">
								<circle
									cx={station.x}
									cy={station.y}
									r={i === currentIndex ? 5.5 : 3.2}
									fill={i === currentIndex
										? activeTheme.tint
										: i < currentIndex
											? currentLine.color
											: '#6b7280'}
									stroke={i === currentIndex ? '#0A0B0E' : '#12141A'}
									stroke-width="1.5"
								/>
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

						{#if !gameFinished && targetStation}
							<circle
								cx={targetStation.x}
								cy={targetStation.y}
								r="9.5"
								fill="none"
								stroke={activeTheme.tint}
								stroke-width="1.6"
								class="pulse-ring"
							/>
						{/if}
					</svg>
				</div>
			</section>
		</main>
	</div>

	<!-- Start / Language & Route Selection Modal (Liquid Glass Panel) -->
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
				class="modal-panel glass glass-text"
				data-refract
				use:refract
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
					<div class="segmented-glass" role="tablist" aria-label={t.selectLangLabel}>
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
					class="glass-btn glass-btn-primary modal-cta lg-pressable"
					data-refract
					use:refract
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
				class="modal-panel records-modal glass glass-text"
				data-refract
				use:refract
				transition:fly={{ y: 12, duration: 220, easing: cubicOut }}
				role="dialog"
				aria-modal="true"
				aria-labelledby="records-modal-title"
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
									<span class="rec-lang">{rec.lang}</span>
								</div>
								<div class="rec-stats tnum">
									<span>{t.speed}: <strong class="accent">{rec.wpm} WPM</strong></span>
									<span>{t.accuracy}: <strong>{rec.accuracy}%</strong></span>
									<span>{t.time}: <strong>{rec.time}s</strong></span>
								</div>
								<div class="rec-date">{new Date(rec.date).toLocaleString()}</div>
							</div>
						{/each}
					</div>
				{/if}

				<div class="modal-actions-stack">
					<button
						type="button"
						class="glass-btn glass-btn-primary modal-cta lg-pressable"
						data-refract
						use:refract
						onclick={() => (showRecordsModal = false)}
					>
						{t.close}
					</button>
					<button
						type="button"
						class="glass-btn modal-cta lg-pressable"
						data-refract
						use:refract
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
				class="modal-panel glass glass-text"
				data-refract
				use:refract
				transition:fly={{ y: 12, duration: 220, easing: cubicOut }}
				role="dialog"
				aria-modal="true"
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
							class="glass-btn modal-cta lg-pressable"
							style="--opt-color: {optLine.color}"
							data-refract
							use:refract
							onclick={() => selectInterchangeLine(optLine)}
						>
							<span class="color-indicator" style="background: {optLine.color}"></span>
							<span>{t.continueWith} {getLineName(optLine)}</span>
						</button>
					{/each}

					<button
						type="button"
						class="glass-btn glass-btn-primary modal-cta lg-pressable"
						data-refract
						use:refract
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
				class="modal-panel glass glass-text"
				data-refract
				use:refract
				transition:fly={{ y: 12, duration: 220, easing: cubicOut }}
				role="dialog"
				aria-modal="true"
			>
				<div class="modal-header">
					<h2>{t.lineEndTitle}</h2>
					<p>{t.lineEndDesc}</p>
				</div>

				<div class="modal-actions-stack">
					<button
						type="button"
						class="glass-btn modal-cta lg-pressable"
						data-refract
						use:refract
						onclick={reverseDirectionAndContinue}
					>
						{t.reverseDir}
					</button>
					<button
						type="button"
						class="glass-btn glass-btn-primary modal-cta lg-pressable"
						data-refract
						use:refract
						onclick={finishCourse}
					>
						{t.finish}
					</button>
				</div>
			</div>
		</div>
	{/if}

	<!-- Pause Overlay -->
	{#if isPaused}
		<div class="modal-overlay" transition:fade={{ duration: 160 }}>
			<div
				class="modal-panel pause-modal glass glass-text"
				data-refract
				use:refract
				transition:fly={{ y: 12, duration: 220, easing: cubicOut }}
				role="dialog"
				aria-modal="true"
			>
				<div class="modal-header">
					<h2>{t.pausedTitle}</h2>
					<p>{t.pausedDesc}</p>
				</div>
				<button
					type="button"
					class="glass-btn glass-btn-primary modal-cta lg-pressable"
					data-refract
					use:refract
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

	.app-shell {
		height: 100dvh;
		overflow: hidden;
		padding: clamp(8px, 1.6vw, 20px);
		display: flex;
		flex-direction: column;
		direction: rtl;
		text-align: right;
		font-family: var(--font);
		position: relative;
	}

	.app-shell::before {
		content: '';
		position: fixed;
		inset: 0;
		z-index: 0;
		pointer-events: none;
		background: radial-gradient(
			840px 520px at 18% -4%,
			var(--ambient-glow, rgba(163, 230, 53, 0.08)),
			transparent 62%
		);
		transition: background 320ms var(--ease-out);
	}

	/* Metallic / lit outer frame border */
	.outer-frame {
		flex: 1;
		min-height: 0;
		width: 100%;
		max-width: 1180px;
		margin: 0 auto;
		padding: clamp(10px, 1.8vw, 20px) clamp(12px, 2vw, 22px);
		border-radius: clamp(18px, 2.4vw, 28px);
		background: linear-gradient(180deg, rgba(18, 20, 26, 0.92) 0%, rgba(11, 12, 15, 0.96) 100%);
		border: 1px solid var(--frame-border);
		box-shadow: var(--frame-shadow);
		display: flex;
		flex-direction: column;
		gap: clamp(10px, 1.6vh, 18px);
		position: relative;
		overflow: hidden;
	}

	.outer-frame::before {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: inherit;
		padding: 1px;
		pointer-events: none;
		background: linear-gradient(
			145deg,
			rgba(255, 255, 255, 0.22) 0%,
			rgba(255, 255, 255, 0.04) 38%,
			var(--tint-soft) 100%
		);
		-webkit-mask:
			linear-gradient(#000 0 0) content-box,
			linear-gradient(#000 0 0);
		-webkit-mask-composite: xor;
		mask:
			linear-gradient(#000 0 0) content-box exclude,
			linear-gradient(#000 0 0);
		mask-composite: exclude;
	}

	/* Toolbar (Liquid Glass) */
	.toolbar-wrap {
		flex-shrink: 0;
		z-index: 40;
	}

	.toolbar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: clamp(8px, 1.2vw, 14px);
		padding: clamp(8px, 1vw, 10px) clamp(10px, 1.4vw, 14px);
		border-radius: var(--r-panel);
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
		background: var(--tint);
		box-shadow: 0 0 12px var(--tint-glow);
	}

	.brand-title {
		margin: 0;
		font-size: var(--t-title-3);
		font-weight: 700;
		color: var(--label);
		letter-spacing: 0;
	}

	.line-pill {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 4px 10px;
		border-radius: var(--r-pill);
		background: rgba(255, 255, 255, 0.06);
		border: 0.5px solid var(--separator);
		font-size: var(--t-caption-1);
		font-weight: 600;
		color: var(--label);
	}

	.line-pill-dot {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: var(--line-color);
	}

	.metrics-strip {
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 6px 14px;
		border-radius: var(--r-pill);
		background: rgba(10, 11, 14, 0.55);
		border: 0.5px solid var(--separator);
	}

	.metric-item {
		display: flex;
		align-items: baseline;
		gap: 6px;
	}

	.metric-label {
		font-size: var(--t-caption-1);
		color: var(--label-2);
	}

	.metric-value {
		font-size: var(--t-subhead);
		font-weight: 700;
		color: var(--label);
	}

	.metric-value small {
		font-size: 11px;
		font-weight: 600;
		opacity: 0.75;
	}

	.accent {
		color: var(--tint);
	}

	.metric-sep {
		width: 1px;
		height: 16px;
		background: var(--separator);
	}

	.toolbar-actions {
		display: flex;
		align-items: center;
		gap: 8px;
		flex-wrap: wrap;
	}

	/* Liquid Glass Buttons */
	.glass-btn {
		position: relative;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		min-height: 38px;
		padding: 8px 15px;
		border-radius: var(--r-ctrl);
		border: 0;
		font-family: var(--font);
		font-size: var(--t-footnote);
		font-weight: 600;
		color: var(--label);
		cursor: pointer;
		background: rgba(255, 255, 255, 0.08);
		box-shadow:
			inset 0 0.5px 0 rgba(255, 255, 255, 0.28),
			inset 0 0 0 0.5px rgba(255, 255, 255, 0.1),
			0 4px 12px rgba(0, 0, 0, 0.28);
		-webkit-backdrop-filter: blur(18px) saturate(160%);
		backdrop-filter: blur(18px) saturate(160%);
		transition:
			background var(--dur-fast) var(--ease-out),
			transform var(--dur-fast) var(--ease-out),
			box-shadow var(--dur-fast) var(--ease-out);
	}

	.glass-btn:hover {
		background: rgba(255, 255, 255, 0.13);
	}

	.glass-btn-primary {
		background: var(--tint);
		color: var(--on-tint);
		box-shadow:
			inset 0 0.5px 0 rgba(255, 255, 255, 0.55),
			0 8px 24px var(--tint-glow);
	}

	.glass-btn-primary:hover {
		background: var(--tint-hover);
	}

	.glass-icon-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 38px;
		height: 38px;
		border-radius: var(--r-ctrl);
		color: var(--label-2);
		background: rgba(255, 255, 255, 0.07);
		box-shadow:
			inset 0 0.5px 0 rgba(255, 255, 255, 0.24),
			inset 0 0 0 0.5px rgba(255, 255, 255, 0.09);
		transition:
			color var(--dur-fast) var(--ease-out),
			background var(--dur-fast) var(--ease-out),
			transform var(--dur-fast) var(--ease-out);
	}

	.glass-icon-btn:hover {
		color: var(--label);
		background: rgba(255, 255, 255, 0.13);
	}

	.lg-pressable:active {
		transform: scale(0.96);
	}

	/* Main Workspace (Opaque Content Layer) */
	.main-workspace {
		flex: 1;
		min-height: 0;
		min-width: 0;
		display: grid;
		grid-template-columns: 1.25fr 0.95fr;
		grid-template-rows: minmax(0, 1fr);
		gap: clamp(10px, 1.6vw, 18px);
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
		background: var(--surface);
		border: 1px solid var(--frame-border);
		border-radius: var(--r-panel);
		box-shadow: var(--card-shadow);
		padding: clamp(14px, 2vw, 24px);
		height: 100%;
		min-height: 0;
		overflow: hidden;
	}

	.stage-card {
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		gap: clamp(10px, 1.6vh, 20px);
	}

	.stage-idle {
		justify-content: center;
		align-items: center;
		min-height: 0;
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

	.progress-pct {
		font-weight: 700;
		color: var(--tint);
	}

	.progress-track {
		width: 100%;
		height: 6px;
		border-radius: var(--r-pill);
		background: rgba(255, 255, 255, 0.07);
		overflow: hidden;
	}

	.progress-fill {
		height: 100%;
		border-radius: inherit;
		background: linear-gradient(90deg, var(--tint) 0%, var(--tint-hover) 100%);
		box-shadow: 0 0 12px var(--tint-glow);
		transition:
			width var(--dur-normal) var(--ease-out),
			background 240ms var(--ease-out);
	}

	/* Opaque Typing Area — strictly NO glass/blur/refraction */
	.typing-prompt-surface {
		flex: 1;
		min-height: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: clamp(14px, 2.2vw, 28px) clamp(12px, 2vw, 24px);
		border-radius: var(--r-card);
		background: var(--ground);
		border: 1px solid rgba(255, 255, 255, 0.06);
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
		font-feature-settings:
			'liga' 1,
			'calt' 1;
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
		color: rgba(244, 245, 247, 0.26);
	}

	.char-correct {
		color: #ffffff;
		text-shadow:
			0 0 0.035em currentColor,
			0 0 10px rgba(255, 255, 255, 0.22);
	}

	.char-error {
		color: var(--sys-red);
		background: var(--sys-red-soft);
		box-shadow: inset 0 -2px 0 var(--sys-red);
		border-radius: 3px;
	}

	.char-extra {
		color: #ff6b6b;
		background: rgba(255, 77, 79, 0.22);
		border-radius: 3px;
		text-decoration: line-through rgba(255, 77, 79, 0.7);
	}

	.fluid-caret {
		position: absolute;
		top: 0;
		left: 0;
		width: 2.5px;
		border-radius: 2px;
		background: #ffffff;
		box-shadow: 0 0 10px rgba(255, 255, 255, 0.55);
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
			opacity: 0.25;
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

	.station-index {
		font-weight: 600;
		color: var(--label-2);
	}

	/* Finish Summary Card */
	.finish-card {
		align-items: center;
		justify-content: center;
		text-align: center;
	}

	.finish-badge {
		padding: 6px 16px;
		border-radius: var(--r-pill);
		background: var(--tint-soft);
		color: var(--tint);
		font-size: var(--t-headline);
		font-weight: 700;
	}

	.finish-stats-grid {
		display: grid;
		grid-template-columns: repeat(4, minmax(84px, 1fr));
		gap: 10px;
		width: 100%;
	}

	.finish-stat {
		padding: 14px 10px;
		border-radius: var(--r-card);
		background: var(--surface-2);
		border: 0.5px solid var(--separator);
		display: flex;
		flex-direction: column;
		gap: 6px;
	}

	.finish-stat.primary {
		border-color: var(--tint-glow);
		background: var(--tint-soft);
	}

	.finish-stat-label {
		font-size: var(--t-caption-1);
		color: var(--label-2);
	}

	.finish-stat-val {
		font-size: var(--t-title-2);
		font-weight: 700;
		color: var(--label);
	}

	.char-breakdown {
		display: flex;
		align-items: center;
		gap: 8px;
		font-size: var(--t-footnote);
		color: var(--label-2);
	}

	.breakdown-nums {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		color: var(--label);
	}

	.bd-correct {
		color: var(--tint);
	}

	.bd-error {
		color: var(--sys-red);
	}

	/* Map Card */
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
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: var(--tint);
	}

	.map-label {
		color: var(--label-2);
	}

	.map-progress {
		font-weight: 700;
		color: var(--tint);
	}

	.map-canvas {
		flex: 1;
		min-height: 0;
		border-radius: var(--r-card);
		background: var(--ground);
		border: 1px solid rgba(255, 255, 255, 0.06);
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
		font-size: 5.2px;
		fill: #cbd5e1;
		font-weight: 600;
		paint-order: stroke fill;
		stroke: #0a0b0e;
		stroke-width: 2.2px;
		stroke-linejoin: round;
	}

	.station-name.active-name {
		fill: #ffffff;
		font-weight: 700;
		font-size: 6.5px;
	}

	.station-name.passed-name {
		fill: #94a3b8;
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

	/* Modals (Liquid Glass Panels) */
	.modal-overlay {
		position: fixed;
		inset: 0;
		z-index: 80;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 20px;
		background: rgba(5, 6, 8, 0.72);
		-webkit-backdrop-filter: blur(8px);
		backdrop-filter: blur(8px);
	}

	.modal-panel {
		width: 100%;
		max-width: 460px;
		max-height: calc(100dvh - 24px);
		overflow-y: auto;
		padding: clamp(18px, 2.5vw, 26px);
		border-radius: var(--r-panel);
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

	.segmented-glass {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 6px;
		padding: 4px;
		border-radius: var(--r-ctrl);
		background: rgba(10, 11, 14, 0.55);
		border: 0.5px solid var(--separator);
	}

	.seg-btn {
		min-height: 40px;
		border: 0;
		border-radius: calc(var(--r-ctrl) - 2px);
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
		background: var(--tint);
		color: var(--on-tint);
		box-shadow: 0 4px 12px var(--tint-glow);
	}

	.custom-dropdown {
		position: relative;
	}

	.dropdown-trigger {
		width: 100%;
		min-height: 44px;
		padding: 10px 14px;
		border-radius: var(--r-ctrl);
		border: 0.5px solid var(--separator);
		background: rgba(10, 11, 14, 0.55);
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
		border-color: rgba(255, 255, 255, 0.24);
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
		color: var(--label-2);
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
		background: rgba(16, 19, 26, 0.97);
		border: 1px solid rgba(255, 255, 255, 0.14);
		box-shadow:
			0 20px 48px rgba(0, 0, 0, 0.72),
			inset 0 0.5px 0 rgba(255, 255, 255, 0.2);
	}

	.dropdown-menu.drop-up {
		top: auto;
		bottom: calc(100% + 6px);
	}

	.dropdown-menu.scrollable {
		max-height: min(210px, 34dvh);
		overflow-y: auto;
		scrollbar-width: thin;
		scrollbar-color: rgba(255, 255, 255, 0.22) transparent;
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
		background: rgba(255, 255, 255, 0.2);
		border-radius: 999px;
	}

	.dropdown-item {
		width: 100%;
		min-height: 38px;
		padding: 8px 12px;
		border: 0;
		border-radius: 8px;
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
		background: rgba(255, 255, 255, 0.08);
	}

	.dropdown-item.selected {
		background: var(--tint-soft);
		color: var(--tint);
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
		background: rgba(10, 11, 14, 0.55);
		border: 0.5px solid var(--separator);
		display: flex;
		flex-direction: column;
		gap: 6px;
	}

	.rec-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		font-size: var(--t-footnote);
	}

	.rec-lang {
		color: var(--label-2);
		font-size: var(--t-caption-1);
	}

	.rec-stats {
		display: flex;
		gap: 16px;
		font-size: var(--t-footnote);
		color: var(--label-2);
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
		.main-workspace {
			grid-template-columns: 1fr;
			grid-template-rows: minmax(0, 1.1fr) minmax(0, 0.9fr);
		}
	}

	@media (max-width: 600px) {
		.app-shell {
			padding: 8px;
		}
		.outer-frame {
			padding: 10px;
			border-radius: 18px;
			gap: 10px;
		}
		.toolbar {
			gap: 8px;
			padding: 8px 10px;
			border-radius: 16px;
		}
		.brand-title {
			font-size: 15px;
		}
		.metrics-strip {
			gap: 8px;
			padding: 4px 10px;
		}
		.metric-label {
			font-size: 11px;
		}
		.metric-value {
			font-size: 12px;
		}
		.glass-btn {
			min-height: 32px;
			padding: 5px 10px;
			font-size: 12px;
		}
		.glass-icon-btn {
			width: 32px;
			height: 32px;
		}
		.ghost-text-chars {
			font-size: clamp(20px, 5.2vw, 30px);
		}
		.finish-stats-grid {
			grid-template-columns: repeat(2, 1fr);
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
