<script>
	import { metroLines, getInterchangeLines } from '$lib/metroLib';
	import { fade } from 'svelte/transition';
	import { tick } from 'svelte';

	let lang = $state('fa'); // 'fa' or 'en'

	const t = {
		title: '🚇 مترو تایپینگ',
		speed: 'سرعت',
		accuracy: 'دقت',
		time: 'زمان',
		pause: '⏸️ توقف',
		resume: '▶️ ادامه',
		changeStart: 'تغییر مبدأ 📍',
		startAgain: 'شروع مجدد',
		langButton: '🌐 زبان / Lang',
		recordsButton: '📊 سوابق / Records',
		selectStartTitle: 'انتخاب زبان و ایستگاه شروع مسیر',
		selectStartDesc: 'لطفاً زبان تایپ، خط و ایستگاه آغازین خود را انتخاب کنید:',
		selectLangLabel: 'انتخاب زبان تایپ (Language):',
		selectLineLabel: 'انتخاب خط مترو:',
		selectStationLabel: 'انتخاب ایستگاه مبدأ:',
		startBtn: 'شروع 🚀',
		collisionTitle: '🔀 تقاطع خطوط مترو',
		collisionReached: ' ایستگاه تقاطعی',
		collisionDesc: 'مایلید مسیر را با کدام خط دیگر ادامه دهید؟',
		continueWith: 'ادامه با',
		continueSame: 'ادامه همین مسیر ➔',
		lineEndTitle: '🏁 پایان خط',
		lineEndDesc:
			'شما به انتهای این خط مترو رسیدید. مایلید دوره را به پایان برسانید یا مسیر را به صورت معکوس (برگشت) ادامه دهید؟',
		reverseDir: 'ادامه مسیر به صورت معکوس ◀',
		finish: 'پایان',
		pausedTitle: '⏸️ حرکت متوقف شده است',
		pausedDesc: 'برای ادامه تایپ روی دکمه زیر کلیک کنید.',
		congrats: '🎉 تبریک! مسیر کامل شد',
		restart: 'شروع مجدد 🔄',
		currentStation: '📍 ایستگاه فعلی:',
		progress: 'پیشرفت:',
		stationNameLabel: 'نام ایستگاه'
	};

	let currentLineIndex = $state(0);
	let currentLine = $derived(metroLines[currentLineIndex]);

	let currentIndex = $state(0);
	let direction = $state(1); // 1 for forward, -1 for backward
	let typedText = $state('');
	let gameFinished = $state(false);
	let isPaused = $state(false);

	// Starting station selection modal state
	let showStartModal = $state(true);
	let selectedStartLineIndex = $state(0);
	let selectedStartStationIndex = $state(0);

	// Records modal state
	let showRecordsModal = $state(false);
	/** @type {any[]} */
	let storedRecords = $state([]);

	// Custom dropdown open states
	let isLineDropdownOpen = $state(false);
	let isStationDropdownOpen = $state(false);

	// Line collision / interchange popup state
	let showCollisionModal = $state(false);
	/** @type {any[]} */
	let interchangeOptions = $state([]);
	let pendingStationName = $state('');

	// Line End / Course End modal state
	let showLineEndModal = $state(false);

	// Typing stats
	/** @type {number | null} */
	let startTime = $state(null);
	let accumulatedMs = $state(0);
	let timerStarted = $state(false);
	let totalKeystrokes = $state(0);
	let correctKeystrokes = $state(0);
	let completedCharsCount = $state(0);
	let elapsedTime = $state(0);
	/** @type {any} */
	let timerInterval = $state(null);

	/** @type {HTMLInputElement | null} */
	let hiddenInputRef = $state(null);
	/** @type {HTMLDivElement | null} */
	let promptContainerRef = $state(null);
	/** @type {HTMLDivElement | null} */
	let promptCharsRef = $state(null);

	let caretX = $state(0);
	let caretY = $state(0);
	let caretHeight = $state(36);
	let caretVisible = $state(false);
	let typingInputRef = $state<HTMLInputElement | null>(null);
	let hiddenInputRef = $state<HTMLInputElement | null>(null);
	let typingInputRef = $state(null);
	/** @type {HTMLInputElement | null} */
	let hiddenInputRef = $state(null);

	let targetStation = $derived(currentLine.stations[currentIndex]);

	/** @param {any} station */
	const getStationName = (station) => (lang === 'en' ? station.nameEn : station.nameFa);
	/** @param {any} line */
	const getLineName = (line) => (lang === 'en' ? line.nameEn : line.nameFa);

	let targetStationName = $derived(targetStation ? getStationName(targetStation) : '');

	/** @param {string} ch */
	function normalizeChar(ch) {
		return ch
			.replace(/\u064A/g, '\u06CC') // Arabic Yeh -> Persian Yeh
			.replace(/\u0643/g, '\u06A9') // Arabic Kaf -> Persian Kaf
			.toLowerCase();
	}

	/** @param {number} idx */
	function getCharClass(idx) {
	function getEnglishCharClass(_char: string, idx: number): string {
	/** @param {string} _char @param {number} idx */
	function getEnglishCharClass(_char, idx) {
		if (idx >= typedText.length) return 'char-untyped';
		const typedCh = normalizeChar(typedText[idx] || '');
		const targetCh = normalizeChar(targetStationName[idx] || '');
		return typedCh === targetCh ? 'char-correct' : 'char-error';
	}

	let extraChars = $derived(
		typedText.length > targetStationName.length ? typedText.slice(targetStationName.length) : ''
	);

	function updateCaretPosition() {
		if (!promptContainerRef || !promptCharsRef || gameFinished || showStartModal) {
			caretVisible = false;
			return;
		}
		const containerRect = promptContainerRef.getBoundingClientRect();
		const isRtl = lang === 'fa';
		const totalTarget = targetStationName.length;
		const typedLen = typedText.length;

		/** @type {HTMLElement | null} */
		let targetEl = null;
		let alignToEnd = false;

		if (typedLen < totalTarget) {
			targetEl = promptCharsRef.querySelector(`[data-char-idx="${typedLen}"]`);
			alignToEnd = false;
		} else if (extraChars.length > 0) {
			targetEl = promptCharsRef.querySelector(`[data-extra-idx="${extraChars.length - 1}"]`);
			alignToEnd = true;
		} else if (totalTarget > 0) {
			targetEl = promptCharsRef.querySelector(`[data-char-idx="${totalTarget - 1}"]`);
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
		// Recompute caret whenever typedText, targetStationName, lang, or game state changes
		void typedText;
		void targetStationName;
		void lang;
		void gameFinished;
		void showStartModal;
		tick().then(() => {
			updateCaretPosition();
		});
	});

	// Calculate progress percent based on direction
	let progressPercent = $derived(
		direction === 1
			? (currentIndex / (currentLine.stations.length - 1)) * 100
			: ((currentLine.stations.length - 1 - currentIndex) / (currentLine.stations.length - 1)) * 100
	);

	let totalTypedChars = $derived(completedCharsCount + typedText.length);

	let uncorrectedErrors = $derived.by(() => {
		const minLen = Math.min(typedText.length, targetStationName.length);
		let errors = Math.max(0, typedText.length - targetStationName.length);
		for (let i = 0; i < minLen; i++) {
			if ((typedText[i] || '').toLowerCase() !== (targetStationName[i] || '').toLowerCase()) {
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

	let isError = $derived(
		typedText.length > 0 && !targetStationName.toLowerCase().startsWith(typedText.toLowerCase())
	);

	let viewBoxX = $derived(targetStation ? targetStation.x - 60 : 0);
	let viewBoxY = $derived(targetStation ? targetStation.y - 60 : 0);

	let selectedStartLine = $derived(metroLines[selectedStartLineIndex]);
	let selectedStartStation = $derived(
		selectedStartLine.stations[selectedStartStationIndex] || selectedStartLine.stations[0]
	);

	function stopTimerInterval() {
		if (timerInterval) {
			clearInterval(timerInterval);
			timerInterval = null;
		}
	}

	function pauseClock() {
		if (timerStarted && startTime !== null) {
			accumulatedMs += Date.now() - startTime;
			startTime = null;
			elapsedTime = Math.floor(accumulatedMs / 1000);
		}
	}

	function resumeClock() {
		if (timerStarted && startTime === null && !gameFinished && !isPaused) {
			startTime = Date.now();
		}
	}

	function ensureTimerStarted() {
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

	function resetGame() {
		stopTimerInterval();
		showStartModal = true;
		showRecordsModal = false;
		showLineEndModal = false;
		showCollisionModal = false;
		gameFinished = false;
		typedText = '';
		isPaused = false;
		timerStarted = false;
		startTime = null;
		accumulatedMs = 0;
		elapsedTime = 0;
		totalKeystrokes = 0;
		correctKeystrokes = 0;
		completedCharsCount = 0;
	}

	function openRecordsModal() {
		if (typeof window !== 'undefined') {
			storedRecords = JSON.parse(localStorage.getItem('metro_typing_records') || '[]');
		}
		showRecordsModal = true;
	}

	function backToMainFromRecords() {
		showRecordsModal = false;
		resetGame();
	}

	function startJourney() {
		stopTimerInterval();
		currentLineIndex = selectedStartLineIndex;
		currentIndex = selectedStartStationIndex;
		direction = 1;
		typedText = '';
		gameFinished = false;
		isPaused = false;
		showStartModal = false;
		showLineEndModal = false;
		timerStarted = false;
		startTime = null;
		accumulatedMs = 0;
		totalKeystrokes = 0;
		correctKeystrokes = 0;
		completedCharsCount = 0;
		elapsedTime = 0;

		tick().then(() => {
			hiddenInputRef?.focus();
			focusActiveInput();
			if (lang === 'en') {
				hiddenInputRef?.focus();
			} else {
				typingInputRef?.focus();
			}
		});
	}

	function togglePause() {
		if (!isPaused) {
			pauseClock();
			isPaused = true;
		} else {
			isPaused = false;
			resumeClock();
		}
	}

	/** @param {any} e */
	function handleInput(e) {
		if (gameFinished || showCollisionModal || showLineEndModal || isPaused) return;
		const val = e.target.value;
		const prevLen = typedText.length;

		if (val.length > 0 && !timerStarted) {
			ensureTimerStarted();
		}

		if (val.length > prevLen) {
			const added = val.slice(prevLen);
			for (let offset = 0; offset < added.length; offset++) {
				const idx = prevLen + offset;
				totalKeystrokes++;
				if (
					idx < targetStationName.length &&
					added[offset].toLowerCase() === (targetStationName[idx] || '').toLowerCase()
				) {
					correctKeystrokes++;
				}
			}
		}

		typedText = val;

		if (normalizeChar(val.trim()) === normalizeChar(targetStationName.trim())) {
		if (val.trim().toLowerCase() === targetStationName.trim().toLowerCase()) {
			completedCharsCount += targetStationName.length;
			const interchanges = getInterchangeLines(targetStationName, currentLine.id, lang);

			if (interchanges.length > 0) {
				pauseClock();
				pendingStationName = targetStationName;
				interchangeOptions = interchanges;
				showCollisionModal = true;
				typedText = '';
				return;
			}

			advanceStation();
		}
	}

	async function advanceStation() {
		const nextIndex = currentIndex + direction;
		if (nextIndex >= 0 && nextIndex < currentLine.stations.length) {
			currentIndex = nextIndex;
			typedText = '';
		} else {
			pauseClock();
			showLineEndModal = true;
			typedText = '';
		}
	}

	/** @param {any} line */
	async function selectInterchangeLine(line) {
		const targetLineIdx = metroLines.findIndex((l) => l.id === line.id);
		if (targetLineIdx !== -1) {
			currentLineIndex = targetLineIdx;
			const stationsList = metroLines[targetLineIdx].stations;
			const stationIdx = stationsList.findIndex((s) => {
				const sName = getStationName(s);
				return sName.trim().toLowerCase() === pendingStationName.trim().toLowerCase();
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
		resumeClock();
		await tick();
		hiddenInputRef?.focus();
		focusActiveInput();
		if (lang === 'en') {
			hiddenInputRef?.focus();
		} else {
			typingInputRef?.focus();
		}
	}

	async function continueSameLine() {
		showCollisionModal = false;
		advanceStation();
		resumeClock();
		await tick();
		hiddenInputRef?.focus();
		focusActiveInput();
		if (lang === 'en') {
			hiddenInputRef?.focus();
		} else {
			typingInputRef?.focus();
		}
	}

	async function reverseDirectionAndContinue() {
		showLineEndModal = false;
		direction = direction * -1;
		advanceStation();
		resumeClock();
		await tick();
		hiddenInputRef?.focus();
		focusActiveInput();
		if (lang === 'en') {
			hiddenInputRef?.focus();
		} else {
			typingInputRef?.focus();
		}
	}

	function finishCourse() {
		pauseClock();
		showLineEndModal = false;
		gameFinished = true;
		stopTimerInterval();

		if (typeof window !== 'undefined') {
			const record = {
				date: new Date().toISOString(),
				lineName: getLineName(currentLine),
				lang: lang === 'fa' ? 'فارسی (FA)' : 'English (EN)',
				wpm,
				accuracy,
				time: elapsedTime
			};
			const existing = JSON.parse(localStorage.getItem('metro_typing_records') || '[]');
			existing.unshift(record);
			localStorage.setItem('metro_typing_records', JSON.stringify(existing));
		}
	}
</script>

<div class="game-container" dir="rtl">
	<!-- Compact Header -->
	<header class="compact-header">
		<div class="header-title-wrapper">
			<h1>{t.title}</h1>
			<button class="records-btn-header" onclick={openRecordsModal}>{t.recordsButton}</button>
		</div>
		<div style="display: flex; align-items: center; gap: 12px;">
			<span class="line-badge" style="background: {currentLine.color}">
				{getLineName(currentLine)}
			</span>
		</div>

		<div class="stats-bar">
			<div class="stat-box">{t.speed}: <strong>{wpm} WPM</strong></div>
			<div class="stat-box">{t.accuracy}: <strong>{accuracy}%</strong></div>
			<div class="stat-box">{t.time}: <strong>{elapsedTime}s</strong></div>
			<button class="start-again-btn" onclick={resetGame}>
				{t.startAgain}
			</button>
			{#if !showStartModal && !gameFinished}
				<button class="pause-btn" onclick={togglePause}>
					{isPaused ? t.resume : t.pause}
				</button>
			{/if}
			<!-- <button class="select-start-btn" onclick={resetGame}>{t.changeStart}</button> -->
			<a
				href="https://github.com/Gorbekhan01"
				target="_blank"
				rel="noopener noreferrer"
				class="github-btn"
				aria-label="GitHub Profile"
			>
				<svg
					height="24"
					width="24"
					viewBox="0 0 16 16"
					version="1.1"
					aria-hidden="true"
					fill="currentColor"
				>
					<path
						d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z"
					></path>
				</svg>
			</a>
		</div>
	</header>

	<!-- Start / Language Selection Modal -->
	{#if showStartModal}
		<div class="modal-overlay" transition:fade>
			<div class="modal-content">
				<h2>{t.selectStartTitle}</h2>
				<p>{t.selectStartDesc}</p>

				<div class="modal-form-group">
					<span class="form-label">{t.selectLangLabel}</span>
					<div class="lang-options-row">
						<button
							type="button"
							class="lang-option-btn"
							class:selected={lang === 'fa'}
							onclick={() => (lang = 'fa')}
						>
							فارسی (Persian)
						</button>
						<button
							type="button"
							class="lang-option-btn"
							class:selected={lang === 'en'}
							onclick={() => (lang = 'en')}
						>
							English (EN)
						</button>
					</div>
				</div>

				<div class="modal-form-group">
					<label for="line-dropdown-trigger">{t.selectLineLabel}</label>
					<div class="custom-dropdown">
						<button
							id="line-dropdown-trigger"
							type="button"
							class="dropdown-trigger"
							onclick={() => {
								isLineDropdownOpen = !isLineDropdownOpen;
								isStationDropdownOpen = false;
							}}
						>
							<span class="trigger-text">
								<span class="color-indicator" style="background: {selectedStartLine.color}"></span>
								{getLineName(selectedStartLine)}
							</span>
							<span class="chevron">▼</span>
						</button>

						{#if isLineDropdownOpen}
							<div class="dropdown-menu" transition:fade={{ duration: 150 }}>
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
										{getLineName(line)}
									</button>
								{/each}
							</div>
						{/if}
					</div>
				</div>

				<div class="modal-form-group">
					<label for="station-dropdown-trigger">{t.selectStationLabel}</label>
					<div class="custom-dropdown">
						<button
							id="station-dropdown-trigger"
							type="button"
							class="dropdown-trigger"
							onclick={() => {
								isStationDropdownOpen = !isStationDropdownOpen;
								isLineDropdownOpen = false;
							}}
						>
							<span class="trigger-text">{getStationName(selectedStartStation)}</span>
							<span class="chevron">▼</span>
						</button>

						{#if isStationDropdownOpen}
							<div class="dropdown-menu scrollable" transition:fade={{ duration: 150 }}>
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

				<button class="modal-start-btn" onclick={startJourney}>{t.startBtn}</button>
			</div>
		</div>
	{/if}

	<!-- Records Modal -->
	{#if showRecordsModal}
		<div class="modal-overlay" transition:fade>
			<div class="modal-content records-modal">
				<h2>📊 سوابق تایپ / Typing Records</h2>
				{#if storedRecords.length === 0}
					<p>هنوز سوابقی ثبت نشده است. مسیر را به پایان برسانید تا رکورد شما ثبت شود!</p>
				{:else}
					<div class="records-list">
						{#each storedRecords as rec (rec.date + rec.wpm)}
							<div class="record-card">
								<div class="rec-header">
									<span class="rec-line"><strong>{rec.lineName}</strong></span>
									<span class="rec-lang">{rec.lang}</span>
								</div>
								<div class="rec-stats">
									<span>سرعت: <strong>{rec.wpm} WPM</strong></span>
									<span>دقت: <strong>{rec.accuracy}%</strong></span>
									<span>زمان: <strong>{rec.time}s</strong></span>
								</div>
								<div class="rec-date">{new Date(rec.date).toLocaleString()}</div>
							</div>
						{/each}
					</div>
				{/if}
				<button class="modal-start-btn" onclick={() => (showRecordsModal = false)}
					>بستن / Close</button
				>
				<button class="continue-same-btn" onclick={backToMainFromRecords}
					>بازگشت به منوی اصلی / Back to Main</button
				>
			</div>
		</div>
	{/if}

	<!-- Line Collision / Interchange Modal -->
	{#if showCollisionModal}
		<div class="modal-overlay" transition:fade>
			<div class="modal-content collision-modal">
				<h2>{t.collisionTitle}</h2>
				<p>{t.collisionReached} <strong>{pendingStationName}</strong>!</p>
				<p class="collision-desc">{t.collisionDesc}</p>

				<div class="collision-options">
					{#each interchangeOptions as optLine (optLine.id)}
						<button
							class="collision-line-btn"
							style="border-color: {optLine.color}; color: #fff;"
							onclick={() => selectInterchangeLine(optLine)}
						>
							{t.continueWith}
							{getLineName(optLine)}
						</button>
					{/each}
				</div>

				<button class="continue-same-btn" onclick={continueSameLine}>{t.continueSame}</button>
			</div>
		</div>
	{/if}

	<!-- Line End / Course End Modal -->
	{#if showLineEndModal}
		<div class="modal-overlay" transition:fade>
			<div class="modal-content">
				<h2>{t.lineEndTitle}</h2>
				<p>{t.lineEndDesc}</p>

				<div class="collision-options">
					<button
						class="collision-line-btn"
						style="border-color: #0072F5; color: #fff;"
						onclick={reverseDirectionAndContinue}
					>
						{t.reverseDir}
					</button>
				</div>

				<button class="continue-same-btn" onclick={finishCourse}>{t.finish}</button>
			</div>
		</div>
	{/if}

	<!-- Pause Overlay -->
	{#if isPaused}
		<div class="modal-overlay" transition:fade>
			<div class="modal-content pause-modal">
				<h2>{t.pausedTitle}</h2>
				<p>{t.pausedDesc}</p>
				<button class="modal-start-btn" onclick={togglePause}>{t.resume}</button>
			</div>
		</div>
	{/if}

	<div class="main-workspace">
		<!-- Typing Section -->
		<div class="typing-section">
			{#if !gameFinished && !showStartModal}
				<div
					class="ghost-prompt-box"
					onclick={() => hiddenInputRef?.focus()}
					role="presentation"
				>
					<div class="ghost-label">{t.stationNameLabel}</div>
					<div
						class="ghost-text-wrapper"
						bind:this={promptContainerRef}
						dir={lang === 'en' ? 'ltr' : 'rtl'}
					>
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
							class="hidden-typing-input"
							autocomplete="off"
							autocapitalize="off"
							spellcheck="false"
							aria-label={t.stationNameLabel}
						/>
					</div>
				</div>
			{:else if gameFinished}
				<div class="finish-screen" transition:fade>
					<h2>{t.congrats}</h2>
					<div class="summary-grid">
						<div class="summary-card primary">
							<span class="summary-label">Net WPM</span>
							<strong class="summary-value">{wpm}</strong>
						</div>
						<div class="summary-card">
							<span class="summary-label">Raw WPM</span>
							<strong class="summary-value">{rawWpm}</strong>
						</div>
						<div class="summary-card">
							<span class="summary-label">{t.accuracy}</span>
							<strong class="summary-value">{accuracy}%</strong>
						</div>
						<div class="summary-card">
							<span class="summary-label">{t.time}</span>
							<strong class="summary-value">{elapsedTime}s</strong>
						</div>
					</div>
					<div class="char-breakdown">
						<span>کاراکترها (صحیح / غلط / کل):</span>
						<strong class="breakdown-nums">
							<span class="bd-correct">{correctKeystrokes}</span> /
							<span class="bd-error">{incorrectKeystrokes}</span> /
							<span>{totalKeystrokes}</span>
						</strong>
					</div>
					<button onclick={resetGame} class="glass-restart-btn">{t.restart}</button>
				</div>
			{/if}
		</div>

		<!-- 2X Zoomed Map Viewport -->
		<div class="map-wrapper">
			<div class="map-status-bar">
				<span>{t.currentStation} <strong>{targetStationName}</strong></span>
				<span>{t.progress} {Math.round(progressPercent)}%</span>
			</div>

			<svg viewBox="{viewBoxX} {viewBoxY} 120 120" class="metro-map">
				{#each metroLines as line (line.id)}
					<polyline
						points={line.stations.map((s) => `${s.x},${s.y}`).join(' ')}
						fill="none"
						stroke={line.id === currentLine.id ? line.color : '#222222'}
						stroke-width={line.id === currentLine.id ? '5' : '1.5'}
						stroke-linecap="round"
						stroke-linejoin="round"
						opacity={line.id === currentLine.id ? '0.95' : '0.2'}
					/>
				{/each}

				{#each currentLine.stations as station, i (i)}
					{#if Math.abs(i - currentIndex) <= 1}
						<g class="station-group">
							<circle
								cx={station.x}
								cy={station.y}
								r={i === currentIndex ? 6 : 3.5}
								fill={i === currentIndex
									? '#ffffff'
									: i < currentIndex
										? currentLine.color
										: '#666666'}
								stroke={i === currentIndex ? currentLine.color : '#121212'}
								stroke-width="1.5"
							/>
							<text
								x={station.x + 6}
								y={station.y + 2}
								class="station-name"
								class:active-name={i === currentIndex}
								class:passed-name={i < currentIndex}
							>
								{getStationName(station)}
							</text>
						</g>
					{/if}
				{/each}

				{#if !gameFinished}
					<circle
						cx={targetStation.x}
						cy={targetStation.y}
						r="10"
						fill="none"
						stroke="#ffffff"
						stroke-width="2"
						class="pulse-ring"
					/>
				{/if}
			</svg>
		</div>
	</div>
</div>

<style>
	@import url('https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/Vazirmatn-font-face.css');

	:global(html, body) {
		margin: 0;
		padding: 0;
		width: 100%;
		min-height: 100%;
		background-color: #0f0f0f;
		color: #ffffff;
		font-family: 'Vazirmatn', sans-serif;
	}

	* {
		box-sizing: border-box;
	}

	.game-container {
		width: 100%;
		min-height: 100vh;
		margin: 0;
		padding: 16px 24px;
		background: #0f0f0f;
		color: #ffffff;
		display: flex;
		flex-direction: column;
		direction: rtl;
		text-align: right;
	}

	@media (max-width: 600px) {
		.game-container {
			padding: 12px 12px;
		}
	}

	/* Compact Header */
	.compact-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		background: #181818;
		box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.08);
		padding: 10px 20px;
		border-radius: 8px;
		margin-bottom: 16px;
		flex-wrap: wrap;
		gap: 12px;
	}

	@media (max-width: 768px) {
		.compact-header {
			padding: 10px 14px;
			gap: 10px;
		}
	}

	.header-title-wrapper {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}

	h1 {
		font-size: 1.4rem;
		font-weight: 600;
		margin: 0;
		color: #ffffff;
		letter-spacing: -0.5px;
	}

	.records-btn-header {
		background: transparent;
		border: none;
		color: #888888;
		font-family: inherit;
		font-size: 0.78rem;
		cursor: pointer;
		text-align: right;
		padding: 0;
		transition: color 0.2s;
	}
	.records-btn-header:hover {
		color: #ffffff;
	}

	.line-badge {
		font-size: 0.8rem;
		padding: 4px 10px;
		border-radius: 4px;
		color: #fff;
		font-weight: 500;
	}

	.stats-bar {
		display: flex;
		gap: 10px;
		align-items: center;
		flex-wrap: wrap;
	}

	@media (max-width: 768px) {
		.stats-bar {
			gap: 8px;
		}
	}

	.stat-box {
		background: #121212;
		box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.06);
		padding: 6px 12px;
		border-radius: 6px;
		font-size: 0.85rem;
		color: #888888;
	}

	.stat-box strong {
		color: #ffffff;
		font-weight: 500;
	}

	.pause-btn,
	.select-start-btn,
	.start-again-btn,
	.github-btn {
		background: #222222;
		color: #ffffff;
		box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.1);
		padding: 6px 14px;
		border-radius: 6px;
		cursor: pointer;
		font-family: inherit;
		font-size: 0.85rem;
		font-weight: 500;
		border: none;
		text-decoration: none;
		display: inline-flex;
		align-items: center;
		gap: 6px;
		transition: background 0.2s;
	}
	.pause-btn:hover,
	.select-start-btn:hover,
	.start-again-btn:hover,
	.github-btn:hover {
		background: #333333;
		color: #ffffff;
	}

	.start-again-btn {
		color : #333333;
		background: #ffffff;
	}

	/* Language Options Row */
	.lang-options-row {
		display: flex;
		gap: 10px;
	}
	.lang-option-btn {
		flex: 1;
		padding: 10px;
		background: #121212;
		box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.1);
		color: #888;
		border: none;
		border-radius: 6px;
		cursor: pointer;
		font-family: inherit;
		font-size: 0.9rem;
		font-weight: 500;
		transition: all 0.2s;
	}
	.lang-option-btn:hover {
		background: #222;
		color: #fff;
	}
	.lang-option-btn.selected {
		background: rgba(0, 114, 245, 0.2);
		box-shadow: 0 0 0 1px #0072f5;
		color: #fff;
	}

	.form-label {
		display: block;
		margin-bottom: 8px;
		color: #888888;
		font-size: 0.9rem;
	}

	/* Custom Cool Dropdown UI */
	.custom-dropdown {
		position: relative;
		width: 100%;
	}

	.dropdown-trigger {
		width: 100%;
		padding: 12px 16px;
		background: #121212;
		box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.1);
		color: #ffffff;
		border-radius: 6px;
		font-family: inherit;
		font-size: 1rem;
		border: none;
		display: flex;
		justify-content: space-between;
		align-items: center;
		cursor: pointer;
		transition: box-shadow 0.2s;
	}
	.dropdown-trigger:hover {
		box-shadow: 0 0 0 1px #0072f5;
	}

	.trigger-text {
		display: flex;
		align-items: center;
		gap: 10px;
	}

	.color-indicator {
		width: 10px;
		height: 10px;
		border-radius: 50%;
		display: inline-block;
	}

	.chevron {
		font-size: 0.75rem;
		color: #888;
	}

	.dropdown-menu {
		position: absolute;
		top: calc(100% + 4px);
		right: 0;
		width: 100%;
		background: #161616;
		box-shadow:
			0 0 0 1px rgba(255, 255, 255, 0.15),
			0 10px 25px rgba(0, 0, 0, 0.7);
		border-radius: 8px;
		z-index: 10;
		overflow: hidden;
	}

	.dropdown-menu.scrollable {
		max-height: 220px;
		overflow-y: auto;
	}

	.dropdown-item {
		width: 100%;
		padding: 10px 16px;
		background: transparent;
		border: none;
		color: #ccc;
		text-align: right;
		font-family: inherit;
		font-size: 0.95rem;
		cursor: pointer;
		display: flex;
		align-items: center;
		gap: 10px;
		transition:
			background 0.15s,
			color 0.15s;
	}
	.dropdown-item:hover {
		background: #222;
		color: #fff;
	}
	.dropdown-item.selected {
		background: rgba(0, 114, 245, 0.2);
		color: #fff;
		font-weight: 500;
	}

	/* Workspace */
	.main-workspace {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 20px;
		align-items: center;
		flex-grow: 1;
	}

	@media (max-width: 900px) {
		.main-workspace {
			grid-template-columns: 1fr;
			gap: 16px;
		}
	}

	/* Modals */
	.modal-overlay {
		position: fixed;
		top: 0;
		left: 0;
		width: 100%;
		height: 100%;
		background: rgba(0, 0, 0, 0.85);
		display: flex;
		justify-content: center;
		align-items: center;
		z-index: 1000;
		backdrop-filter: blur(4px);
	}

	.modal-content {
		background: #181818;
		box-shadow:
			0 0 0 1px rgba(255, 255, 255, 0.12),
			0 24px 32px -8px rgba(0, 0, 0, 0.6);
		padding: 32px;
		border-radius: 12px;
		width: 440px;
		max-width: 90%;
		text-align: center;
	}

	@media (max-width: 480px) {
		.modal-content {
			padding: 20px;
			max-width: 95%;
		}
	}

	.records-modal {
		width: 500px;
		max-width: 95%;
		max-height: 80vh;
		overflow-y: auto;
	}

	.records-list {
		display: flex;
		flex-direction: column;
		gap: 10px;
		max-height: 300px;
		overflow-y: auto;
		margin-bottom: 20px;
		text-align: right;
	}

	.record-card {
		background: #121212;
		padding: 12px;
		border-radius: 8px;
		box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.08);
	}

	.rec-header {
		display: flex;
		justify-content: space-between;
		font-size: 0.85rem;
		margin-bottom: 6px;
		color: #aaaaaa;
	}

	.rec-stats {
		display: flex;
		gap: 15px;
		font-size: 0.9rem;
		margin-bottom: 6px;
		color: #ffffff;
	}

	.rec-date {
		font-size: 0.75rem;
		color: #666666;
	}

	.modal-content h2 {
		margin-bottom: 12px;
		color: #ffffff;
		font-size: 1.4rem;
		font-weight: 600;
	}

	.modal-content p {
		color: #888888;
		margin-bottom: 24px;
		font-size: 0.95rem;
	}

	.modal-form-group {
		text-align: right;
		margin-bottom: 20px;
	}

	.modal-form-group label {
		display: block;
		margin-bottom: 8px;
		color: #888888;
		font-size: 0.9rem;
	}

	.modal-start-btn,
	.continue-same-btn {
		width: 100%;
		margin-top: 16px;
		padding: 12px;
		background: #ffffff;
		color: #000000;
		border: none;
		border-radius: 6px;
		font-size: 1rem;
		font-weight: 500;
		cursor: pointer;
		font-family: inherit;
		transition: background 0.2s;
	}
	.modal-start-btn:hover,
	.continue-same-btn:hover {
		background: #e0e0e0;
	}

	.collision-options {
		display: flex;
		flex-direction: column;
		gap: 12px;
		margin-bottom: 16px;
	}

	.collision-line-btn {
		padding: 12px;
		background: #121212;
		box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.1);
		border-radius: 6px;
		cursor: pointer;
		font-family: inherit;
		font-size: 1rem;
		font-weight: 500;
		border: none;
		transition: background 0.2s;
	}
	.collision-line-btn:hover {
		background: #222222;
	}

	.continue-same-btn {
		background: #222222;
		color: #ffffff;
		box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.1);
	}

	/* Typing Section */
	.typing-section {
		width: 100%;
	}

	.ghost-prompt-box {
		background: #161616;
		box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.08);
		padding: clamp(20px, 4vw, 35px) 16px;
		border-radius: 12px;
		text-align: center;
		position: relative;
	}

	.ghost-label {
		font-size: 0.85rem;
		color: #888888;
		margin-bottom: 12px;
	}

	.ghost-text-wrapper {
		position: relative;
		display: inline-block;
		width: 100%;
	}

	.ghost-text {
		font-size: clamp(1.8rem, 4.5vw, 3rem);
		font-weight: 600;
		color: #ffffff;
		opacity: 0.25;
		letter-spacing: normal;
		display: block;
		user-select: none;
		text-align: center;
	}

	.ghost-text-chars {
		font-size: clamp(1.8rem, 4.5vw, 3rem);
		font-weight: 600;
		text-align: center;
		user-select: none;
		line-height: 1.5;
		font-feature-settings: 'liga' 1, 'calt' 1;
	}

	.ghost-text-chars span {
		display: inline;
		font-weight: inherit;
		font-family: inherit;
		letter-spacing: 0;
		transition: color 100ms ease, text-shadow 100ms ease;
	}

	.char-correct {
		color: #a3e635;
		opacity: 1;
		text-shadow: 0 0 0.035em currentColor, 0 0 12px rgba(163, 230, 53, 0.25);
	}

	.char-error {
		color: #ff4d4f;
		opacity: 1;
		background: rgba(255, 77, 79, 0.16);
		border-radius: 3px;
	}

	.char-extra {
		color: #ff6b6b;
		opacity: 1;
		background: rgba(255, 77, 79, 0.22);
		border-radius: 3px;
		text-decoration: line-through rgba(255, 77, 79, 0.7);
	.trigger-text {
		display: inline-flex;
		align-items: center;
		gap: 8px;
	}

	.char-correct {
		color: #ffffff;
		opacity: 1;
	}

	.char-error {
		color: #e5484d;
		opacity: 1;
	}

	.char-untyped {
		color: #ffffff;
		opacity: 0.25;
	}

	.fluid-caret {
		position: absolute;
		top: 0;
		left: 0;
		width: 2.5px;
		border-radius: 2px;
		background: #a3e635;
		box-shadow: 0 0 10px rgba(163, 230, 53, 0.65);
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

	@media (prefers-reduced-motion: reduce) {
		.fluid-caret {
			transition: none;
			animation: none;
			opacity: 1;
		}
	}

	.hidden-typing-input {
	.dropdown-menu {
	.hidden-typing-input {
		position: absolute;
		top: 0;
		left: 0;
		width: 100%;
		height: 100%;
		opacity: 0;
		cursor: default;
		border: none;
		outline: none;
	}

	.typing-input-overlay {
		position: absolute;
		top: 0;
		left: 0;
		width: 100%;
		height: 100%;
		background: transparent;
		border: none;
		font-size: clamp(1.8rem, 4.5vw, 3rem);
		font-weight: 600;
		font-family: inherit;
		text-align: center;
		color: #ffffff;
		outline: none;
		letter-spacing: normal;
	}

	.typing-input-overlay.error-input {
		color: #e5484d !important;
	}

	.finish-screen {
		text-align: center;
		background: #14161c;
		box-shadow:
			0 0 0 1px rgba(255, 255, 255, 0.08),
			0 16px 40px rgba(0, 0, 0, 0.45);
		padding: 32px 28px;
		border-radius: 18px;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 20px;
	}
	.finish-screen h2 {
		color: #a3e635;
		margin: 0;
		font-size: 1.65rem;
	}
	.summary-grid {
		display: grid;
		grid-template-columns: repeat(4, minmax(100px, 1fr));
		gap: 12px;
		width: 100%;
	}
	.summary-card {
		background: #1b1e26;
		border: 1px solid rgba(255, 255, 255, 0.07);
		border-radius: 12px;
		padding: 14px 10px;
		display: flex;
		flex-direction: column;
		gap: 6px;
		font-variant-numeric: tabular-nums;
	}
	.summary-card.primary {
		border-color: rgba(163, 230, 53, 0.35);
		background: rgba(163, 230, 53, 0.08);
	}
	.summary-label {
		font-size: 0.8rem;
		color: #9ca3af;
	}
	.summary-value {
		font-size: 1.55rem;
		color: #f4f5f7;
	}
	.summary-card.primary .summary-value {
		color: #a3e635;
	}
	.char-breakdown {
		display: flex;
		align-items: center;
		gap: 10px;
		font-size: 0.92rem;
		color: #9ca3af;
		font-variant-numeric: tabular-nums;
	}
	.bd-correct {
		color: #a3e635;
	}
	.bd-error {
		color: #ff4d4f;
	}
	.glass-restart-btn {
		position: relative;
		min-height: 44px;
		padding: 10px 26px;
		border-radius: 12px;
		border: 0;
		background: rgba(163, 230, 53, 0.88);
		color: #091102;
		font-family: inherit;
		font-size: 0.98rem;
		font-weight: 700;
		cursor: pointer;
		-webkit-backdrop-filter: blur(20px) saturate(160%);
		backdrop-filter: blur(20px) saturate(160%);
		box-shadow:
			inset 0 1px 0 rgba(255, 255, 255, 0.55),
			0 8px 24px rgba(163, 230, 53, 0.28);
		transition:
			transform 120ms cubic-bezier(0.22, 1, 0.36, 1),
			background 150ms ease;
	}
	.glass-restart-btn:hover {
		background: rgba(190, 242, 100, 0.95);
	}
	.glass-restart-btn:active {
		transform: scale(0.96);
	}
	@media (max-width: 600px) {
		.summary-grid {
			grid-template-columns: repeat(2, 1fr);
		}
	}

	.restart-btn {
		padding: 12px 32px;
		background: #ffffff;
		color: #000000;
		border: none;
		border-radius: 6px;
		font-size: 1.1rem;
		font-weight: 500;
		cursor: pointer;
		font-family: inherit;
	}

	/* Map Viewport */
	.map-wrapper {
		background: #121212;
		border-radius: 12px;
		overflow: hidden;
		box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.08);
		width: 100%;
	}

	.map-status-bar {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 12px 16px;
		background: #181818;
		border-bottom: 1px solid rgba(255, 255, 255, 0.06);
		font-size: 0.85rem;
		color: #888;
	}
	.map-status-bar strong {
		color: #fff;
	}

	.metro-map {
		width: 100%;
		height: clamp(250px, 40vh, 350px);
		display: block;
		background: #101010;
	}

	.station-group {
		pointer-events: none;
	}

	.station-name {
		fill: #dddddd;
		font-size: 8px;
		font-weight: 600;
		text-anchor: start;
		dominant-baseline: middle;
		user-select: none;
		paint-order: stroke fill;
		stroke: #0f0f0f;
		stroke-width: 2.5px;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.station-name.passed-name {
		fill: #aaaaaa;
	}
	.station-name.active-name {
		fill: #ffffff;
		font-weight: 700;
		font-size: 9px;
	}

	@keyframes pulse {
		0% {
			r: 8;
			opacity: 1;
		}
		50% {
			r: 18;
			opacity: 0.2;
		}
		100% {
			r: 8;
			opacity: 1;
		}
	}
	.pulse-ring {
		animation: pulse 2s infinite;
	}
</style>
