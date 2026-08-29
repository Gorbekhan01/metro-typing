<script>

  import { metroLines, getInterchangeLines } from '$lib/metroLib';
  import { fade } from 'svelte/transition';
  import { tick } from 'svelte';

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
  let totalCharsTyped = $state(0);
  let correctCharsTyped = $state(0);
  let elapsedTime = $state(0);
  /** @type {any} */
  let timerInterval = $state(null);

  /** @type {HTMLInputElement | null} */
  let typingInputRef = $state(null);

  let targetStation = $derived(currentLine.stations[currentIndex]);
  
  // Calculate progress percent based on direction
  let progressPercent = $derived(
    direction === 1 
      ? (currentIndex / (currentLine.stations.length - 1)) * 100 
      : ((currentLine.stations.length - 1 - currentIndex) / (currentLine.stations.length - 1)) * 100
  );

  let wpm = $derived(elapsedTime > 0 ? Math.round((correctCharsTyped / 5) / (elapsedTime / 60)) : 0);
  let accuracy = $derived(totalCharsTyped > 0 ? Math.round((correctCharsTyped / totalCharsTyped) * 100) : 100);

  let isError = $derived(typedText.length > 0 && !targetStation.name.startsWith(typedText));

  let viewBoxX = $derived(targetStation ? targetStation.x - 60 : 0);
  let viewBoxY = $derived(targetStation ? targetStation.y - 60 : 0);

  let selectedStartLine = $derived(metroLines[selectedStartLineIndex]);
  let selectedStartStation = $derived(selectedStartLine.stations[selectedStartStationIndex] || selectedStartLine.stations[0]);

  function startJourney() {
    currentLineIndex = selectedStartLineIndex;
    currentIndex = selectedStartStationIndex;
    direction = 1;
    typedText = '';
    gameFinished = false;
    isPaused = false;
    showStartModal = false;
    showLineEndModal = false;
    startTime = Date.now();
    totalCharsTyped = 0;
    correctCharsTyped = 0;
    elapsedTime = 0;
    
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(() => {
      if (startTime && !gameFinished && !showCollisionModal && !showLineEndModal && !isPaused) {
        elapsedTime = Math.floor((Date.now() - startTime) / 1000);
      }
    }, 1000);

    tick().then(() => typingInputRef?.focus());
  }

  function togglePause() {
    isPaused = !isPaused;
  }

  /** @param {any} e */
  function handleInput(e) {
    if (gameFinished || showCollisionModal || showLineEndModal || isPaused) return;
    const val = e.target.value;
    totalCharsTyped++;
    
    if (targetStation.name.startsWith(val)) {
      correctCharsTyped++;
    }

    typedText = val;

    if (val.trim() === targetStation.name) {
      const interchanges = getInterchangeLines(targetStation.name, currentLine.id);
      
      if (interchanges.length > 0) {
        pendingStationName = targetStation.name;
        // Only other connecting lines (excluding current line)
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
      // Reached the end of the line! Prompt user to end course or go backwards
      showLineEndModal = true;
      typedText = '';
    }
  }

  /** @param {any} line */
  async function selectInterchangeLine(line) {
    const targetLineIdx = metroLines.findIndex(l => l.id === line.id);
    if (targetLineIdx !== -1) {
      currentLineIndex = targetLineIdx;
      const stationsList = metroLines[targetLineIdx].stations;
      const stationIdx = stationsList.findIndex(s => s.name.trim() === pendingStationName.trim());
      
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
    await tick();
    typingInputRef?.focus();
  }

  async function continueSameLine() {
    showCollisionModal = false;
    advanceStation();
    await tick();
    typingInputRef?.focus();
  }

  async function reverseDirectionAndContinue() {
    showLineEndModal = false;
    direction = direction * -1; // Reverse path direction
    advanceStation();
    await tick();
    typingInputRef?.focus();
  }

  function finishCourse() {
    showLineEndModal = false;
    gameFinished = true;
    if (timerInterval) clearInterval(timerInterval);
  }

  function resetGame() {
    if (timerInterval) clearInterval(timerInterval);
    showStartModal = true;
    showLineEndModal = false;
    gameFinished = false;
    typedText = '';
    isPaused = false;
  }
</script>

<div class="game-container">
  <!-- Compact Header -->
  <header class="compact-header">
    <div class="header-title">
      <h1>🚇 مترو تایپینگ</h1>
      <span class="line-badge" style="background: {currentLine.color}">
      {currentLine.name}
        <!-- {currentLine.name} {direction === -1 ? '(مسیر برگشت ◀)' : ''} -->
      </span>
    </div>

    <div class="stats-bar">
      <div class="stat-box">سرعت: <strong>{wpm} WPM</strong></div>
      <div class="stat-box">دقت: <strong>{accuracy}%</strong></div>
      <div class="stat-box">زمان: <strong>{elapsedTime} ثانیه</strong></div>
      {#if !showStartModal && !gameFinished}
        <button class="pause-btn" onclick={togglePause}>
          {isPaused ? '▶️ ادامه' : '⏸️ توقف'}
        </button>
      {/if}
      <button class="select-start-btn" onclick={() => showStartModal = true}>تغییر مبدأ 📍</button>
      <a href="https://github.com/Gorbekhan01" target="_blank" rel="noopener noreferrer" class="github-btn" aria-label="GitHub Profile">
        <svg height="24" width="24" viewBox="0 0 16 16" version="1.1" aria-hidden="true" fill="currentColor">
          <path d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z"></path>
        </svg>
        <!-- <span>GitHub</span> -->
      </a>
    </div>
  </header>

  <!-- Start Station Modal -->
  {#if showStartModal}
    <div class="modal-overlay" transition:fade>
      <div class="modal-content">
        <h2>انتخاب ایستگاه شروع مسیر</h2>
        <p>لطفاً خط و ایستگاه آغازین خود را انتخاب کنید:</p>
        
        <div class="modal-form-group">
          <label for="line-dropdown-trigger">انتخاب خط مترو:</label>
          <div class="custom-dropdown">
            <button 
              id="line-dropdown-trigger"
              type="button" 
              class="dropdown-trigger" 
              onclick={() => { isLineDropdownOpen = !isLineDropdownOpen; isStationDropdownOpen = false; }}
            >
              <span class="trigger-text">
                <span class="color-indicator" style="background: {selectedStartLine.color}"></span>
                {selectedStartLine.name}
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
                    onclick={() => { selectedStartLineIndex = i; selectedStartStationIndex = 0; isLineDropdownOpen = false; }}
                  >
                    <span class="color-indicator" style="background: {line.color}"></span>
                    {line.name}
                  </button>
                {/each}
              </div>
            {/if}
          </div>
        </div>

        <div class="modal-form-group">
          <label for="station-dropdown-trigger">انتخاب ایستگاه مبدأ:</label>
          <div class="custom-dropdown">
            <button 
              id="station-dropdown-trigger"
              type="button" 
              class="dropdown-trigger" 
              onclick={() => { isStationDropdownOpen = !isStationDropdownOpen; isLineDropdownOpen = false; }}
            >
              <span class="trigger-text">{selectedStartStation.name}</span>
              <span class="chevron">▼</span>
            </button>

            {#if isStationDropdownOpen}
              <div class="dropdown-menu scrollable" transition:fade={{ duration: 150 }}>
                {#each selectedStartLine.stations as station, i (i)}
                  <button 
                    type="button" 
                    class="dropdown-item"
                    class:selected={i === selectedStartStationIndex}
                    onclick={() => { selectedStartStationIndex = i; isStationDropdownOpen = false; }}
                  >
                    {station.name}
                  </button>
                {/each}
              </div>
            {/if}
          </div>
        </div>

        <button class="modal-start-btn" onclick={startJourney}>شروع 🚀</button>
      </div>
    </div>
  {/if}

  <!-- Line Collision / Interchange Modal (Excluding current line as requested) -->
  {#if showCollisionModal}
    <div class="modal-overlay" transition:fade>
      <div class="modal-content collision-modal">
        <h2>🔀 تقاطع خطوط مترو</h2>
        <p>شما به ایستگاه تقاطعی <strong>{pendingStationName}</strong> رسیدید!</p>
        <p class="collision-desc">مایلید مسیر را با کدام خط دیگر ادامه دهید؟</p>
        
        <div class="collision-options">
          {#each interchangeOptions as optLine (optLine.id)}
            <button 
              class="collision-line-btn" 
              style="border-color: {optLine.color}; color: #fff;"
              onclick={() => selectInterchangeLine(optLine)}
            >
              ادامه با {optLine.name}
            </button>
          {/each}
        </div>
        
        <button class="continue-same-btn" onclick={continueSameLine}>ادامه همین مسیر ➔</button>
      </div>
    </div>
  {/if}

  <!-- Line End / Course End Modal -->
  {#if showLineEndModal}
    <div class="modal-overlay" transition:fade>
      <div class="modal-content">
        <h2>🏁 پایان خط</h2>
        <p>شما به انتهای این خط مترو رسیدید. مایلید دوره را به پایان برسانید یا مسیر را به صورت معکوس (برگشت) ادامه دهید؟</p>
        
        <div class="collision-options">
          <button class="collision-line-btn" style="border-color: #0072F5; color: #fff;" onclick={reverseDirectionAndContinue}>
            ادامه مسیر به صورت معکوس ◀
          </button>
        </div>

        <button class="continue-same-btn" onclick={finishCourse}>پایان</button>
      </div>
    </div>
  {/if}

  <!-- Pause Overlay -->
  {#if isPaused}
    <div class="modal-overlay" transition:fade>
      <div class="modal-content pause-modal">
        <h2>⏸️ حرکت متوقف شده است</h2>
        <p>برای ادامه تایپ روی دکمه زیر کلیک کنید.</p>
        <button class="modal-start-btn" onclick={togglePause}>ادامه ▶️</button>
      </div>
    </div>
  {/if}

  <div class="main-workspace">
    <!-- Typing Section -->
    <div class="typing-section">
      {#if !gameFinished && !showStartModal}
        <div class="ghost-prompt-box">
          <div class="ghost-label">نام ایستگاه بعدی (با کمترین شفافیت):</div>
          <div class="ghost-text-wrapper">
            <div class="ghost-text">{targetStation.name}</div>
            <input 
              bind:this={typingInputRef}
              type="text" 
              value={typedText} 
              oninput={handleInput}
              placeholder="" 
              class="typing-input-overlay"
              class:error-input={isError}
              autocomplete="off"
              autofocus
            />
          </div>
        </div>
      {:else if gameFinished}
        <div class="finish-screen" transition:fade>
          <h2>🎉 تبریک! مسیر کامل شد</h2>
          <p>سرعت: <strong>{wpm} WPM</strong> | دقت: <strong>{accuracy}%</strong> | زمان: <strong>{elapsedTime}ث</strong></p>
          <button onclick={resetGame} class="restart-btn">شروع مجدد 🔄</button>
        </div>
      {/if}
    </div>

    <!-- 2X Zoomed Map Viewport -->
    <div class="map-wrapper">
      <div class="map-status-bar">
        <span>📍 ایستگاه فعلی: <strong>{targetStation.name}</strong></span>
        <span>پیشرفت: {Math.round(progressPercent)}%</span>
      </div>

      <svg viewBox="{viewBoxX} {viewBoxY} 120 120" class="metro-map">
        {#each metroLines as line (line.id)}
          <polyline 
            points={line.stations.map(s => `${s.x},${s.y}`).join(' ')} 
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
                fill={i === currentIndex ? '#ffffff' : (i < currentIndex ? currentLine.color : '#666666')}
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
                {station.name}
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
    direction: rtl;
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

  .header-title {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  h1 {
    font-size: 1.4rem;
    font-weight: 600;
    margin: 0;
    color: #ffffff;
    letter-spacing: -0.5px;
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

  .pause-btn, .select-start-btn, .github-btn {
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
  .pause-btn:hover, .select-start-btn:hover, .github-btn:hover {
    background: #333333;
    color: #ffffff;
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
    box-shadow: 0 0 0 1px #0072F5;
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
    box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.15), 0 10px 25px rgba(0,0,0,0.7);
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
    transition: background 0.15s, color 0.15s;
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

  @media(max-width: 900px) {
    .main-workspace {
      grid-template-columns: 1fr;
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
    box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.12), 0 24px 32px -8px rgba(0, 0, 0, 0.6);
    padding: 32px;
    border-radius: 12px;
    width: 440px;
    max-width: 90%;
    text-align: center;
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

  .modal-start-btn, .continue-same-btn {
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
  .modal-start-btn:hover, .continue-same-btn:hover {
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
    padding: 35px 20px;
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
    font-size: 3rem;
    font-weight: 600;
    color: #ffffff;
    opacity: 0.25;
    letter-spacing: normal;
    display: block;
    user-select: none;
    text-align: center;
  }

  .typing-input-overlay {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: transparent;
    border: none;
    font-size: 3rem;
    font-weight: 600;
    font-family: inherit;
    text-align: center;
    color: #ffffff;
    outline: none;
    letter-spacing: normal;
  }

  .typing-input-overlay.error-input {
    color: #E5484D !important;
  }

  .finish-screen {
    text-align: center;
    background: #181818;
    box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.08);
    padding: 40px;
    border-radius: 12px;
  }
  .finish-screen h2 { color: #398E4A; margin-bottom: 12px; font-size: 1.8rem; }
  .finish-screen p { color: #888888; margin-bottom: 24px; font-size: 1.1rem; }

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
  .map-status-bar strong { color: #fff; }

  .metro-map {
    width: 100%;
    height: 350px;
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
  .station-name.passed-name { fill: #aaaaaa; }
  .station-name.active-name { fill: #ffffff; font-weight: 700; font-size: 9px; }

  @keyframes pulse {
    0% { r: 8; opacity: 1; }
    50% { r: 18; opacity: 0.2; }
    100% { r: 8; opacity: 1; }
  }
  .pulse-ring {
    animation: pulse 2s infinite;
  }
</style>
