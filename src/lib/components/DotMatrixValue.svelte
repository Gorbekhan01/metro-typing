<script lang="ts">
	interface Props {
		value: string | number;
		color?: string;
		dimColor?: string;
		dotRadius?: number;
		cellSize?: number;
		charGap?: number;
	}

	let {
		value,
		color = '#18181B',
		dimColor = 'rgba(24, 24, 27, 0.08)',
		dotRadius = 1.15,
		cellSize = 3.2,
		charGap = 3.5
	}: Props = $props();

	const GLYPHS: Record<string, readonly number[]> = {
		'0': [
			0b01110,
			0b10001,
			0b10011,
			0b10101,
			0b11001,
			0b10001,
			0b01110
		],
		'1': [
			0b00100,
			0b01100,
			0b00100,
			0b00100,
			0b00100,
			0b00100,
			0b01110
		],
		'2': [
			0b01110,
			0b10001,
			0b00001,
			0b00110,
			0b01000,
			0b10000,
			0b11111
		],
		'3': [
			0b01110,
			0b10001,
			0b00001,
			0b00110,
			0b00001,
			0b10001,
			0b01110
		],
		'4': [
			0b00010,
			0b00110,
			0b01010,
			0b10010,
			0b11111,
			0b00010,
			0b00010
		],
		'5': [
			0b11111,
			0b10000,
			0b11110,
			0b00001,
			0b00001,
			0b10001,
			0b01110
		],
		'6': [
			0b00110,
			0b01000,
			0b10000,
			0b11110,
			0b10001,
			0b10001,
			0b01110
		],
		'7': [
			0b11111,
			0b00001,
			0b00010,
			0b00100,
			0b01000,
			0b01000,
			0b01000
		],
		'8': [
			0b01110,
			0b10001,
			0b10001,
			0b01110,
			0b10001,
			0b10001,
			0b01110
		],
		'9': [
			0b01110,
			0b10001,
			0b10001,
			0b01111,
			0b00001,
			0b00010,
			0b01100
		],
		'.': [
			0b00000,
			0b00000,
			0b00000,
			0b00000,
			0b00000,
			0b01100,
			0b01100
		],
		'%': [
			0b11001,
			0b11010,
			0b00010,
			0b00100,
			0b01000,
			0b01011,
			0b10011
		],
		'/': [
			0b00001,
			0b00010,
			0b00010,
			0b00100,
			0b01000,
			0b01000,
			0b10000
		],
		':': [
			0b00000,
			0b01100,
			0b01100,
			0b00000,
			0b01100,
			0b01100,
			0b00000
		]
	};

	let text = $derived(String(value));
	let chars = $derived(text.split(''));
	let charWidth = $derived(5 * cellSize);
	let totalWidth = $derived(
		chars.length > 0 ? chars.length * charWidth + (chars.length - 1) * charGap : charWidth
	);
	let totalHeight = $derived(7 * cellSize);
</script>

<svg
	class="dot-matrix-svg"
	width={totalWidth}
	height={totalHeight}
	viewBox="0 0 {totalWidth} {totalHeight}"
	role="img"
	aria-label={text}
>
	{#each chars as ch, cIdx (cIdx)}
		{@const bitmap = GLYPHS[ch] ?? GLYPHS['0']}
		{@const offsetX = cIdx * (charWidth + charGap)}
		{#each bitmap as rowBits, row (row)}
			{#each [0, 1, 2, 3, 4] as col (col)}
				{@const lit = (rowBits >> (4 - col)) & 1}
				<circle
					cx={offsetX + col * cellSize + cellSize / 2}
					cy={row * cellSize + cellSize / 2}
					r={dotRadius}
					fill={lit ? color : dimColor}
				/>
			{/each}
		{/each}
	{/each}
</svg>

<style>
	.dot-matrix-svg {
		display: inline-block;
		vertical-align: middle;
		flex: none;
		overflow: visible;
	}
</style>
