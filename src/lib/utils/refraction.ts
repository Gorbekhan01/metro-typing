/* ============================================================================
   Liquid Glass refraction (lensing) for Svelte / the web
   Adapted from Apple Liquid Glass refraction.js into strict TypeScript.
   ========================================================================== */

const SVG_NS = 'http://www.w3.org/2000/svg';

interface MirrorState {
	box: HTMLDivElement;
	bend: HTMLDivElement;
	copy: HTMLElement;
	tint: HTMLDivElement;
	src: Element;
	x: number;
	y: number;
	w: number;
	h: number;
}

interface ElementState {
	key: string;
	id: string;
	mode: 'backdrop' | 'mirror';
	mirror?: MirrorState;
}

interface NavigatorUAData {
	brands?: Array<{ brand: string; version: string }>;
}

let count = 0;
let defs: SVGDefsElement | null = null;
const observed = new WeakMap<HTMLElement, ElementState>();
const mirrors = new Set<HTMLElement>();
let syncing = false;
let ro: ResizeObserver | null = null;

function isChromium(): boolean {
	if (typeof navigator === 'undefined') return false;
	const nav = navigator as Navigator & { userAgentData?: NavigatorUAData };
	const brands = nav.userAgentData?.brands;
	if (brands && brands.some((b) => /Chromium|Google Chrome|Microsoft Edge/.test(b.brand))) {
		return true;
	}
	const ua = navigator.userAgent;
	return /Chrome\/\d+/.test(ua) && !/Firefox|FxiOS|EdgiOS|CriOS/.test(ua);
}

function reducedTransparency(): boolean {
	if (typeof window === 'undefined') return true;
	return (
		window.matchMedia('(prefers-reduced-transparency: reduce)').matches ||
		document.documentElement.hasAttribute('data-rt')
	);
}

function supported(): boolean {
	if (typeof window === 'undefined') return false;
	if (!isChromium()) return false;
	if (!window.CSS || !CSS.supports('backdrop-filter', 'url(#a)')) return false;
	return !reducedTransparency();
}

function sourceOf(el: HTMLElement): Element | null {
	const sel = el.getAttribute('data-refract-source');
	if (!sel) return null;
	try {
		return document.querySelector(sel);
	} catch {
		return null;
	}
}

function ensureDefs(): SVGDefsElement {
	if (defs && document.body.contains(defs)) return defs;
	const svg = document.createElementNS(SVG_NS, 'svg');
	svg.setAttribute('aria-hidden', 'true');
	svg.setAttribute('width', '0');
	svg.setAttribute('height', '0');
	svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
	defs = document.createElementNS(SVG_NS, 'defs');
	svg.appendChild(defs);
	document.body.appendChild(svg);
	return defs;
}

function roundedRectField(
	x: number,
	y: number,
	hw: number,
	hh: number,
	r: number
): { d: number; nx: number; ny: number } {
	const ax = Math.abs(x);
	const ay = Math.abs(y);
	const qx = ax - (hw - r);
	const qy = ay - (hh - r);
	const sx = x < 0 ? -1 : 1;
	const sy = y < 0 ? -1 : 1;

	if (qx > 0 && qy > 0) {
		const len = Math.sqrt(qx * qx + qy * qy) || 1;
		return { d: len - r, nx: (qx / len) * sx, ny: (qy / len) * sy };
	}
	if (qx > qy) {
		return { d: qx - r, nx: sx, ny: 0 };
	}
	return { d: qy - r, nx: 0, ny: sy };
}

function buildMap(w: number, h: number, radius: number, bezel: number, magnify: number): string {
	const canvas = document.createElement('canvas');
	canvas.width = w;
	canvas.height = h;
	const ctx = canvas.getContext('2d');
	if (!ctx) return '';

	const img = ctx.createImageData(w, h);
	const data = img.data;
	const hw = w / 2;
	const hh = h / 2;
	const maxMag = Math.max(1e-6, magnify);

	for (let py = 0; py < h; py++) {
		for (let px = 0; px < w; px++) {
			const x = px + 0.5 - hw;
			const y = py + 0.5 - hh;
			const f = roundedRectField(x, y, hw, hh, radius);
			const inside = -f.d;
			let vx = 0;
			let vy = 0;

			if (inside < bezel && inside > -1) {
				const t = 1 - Math.max(0, inside) / bezel;
				let m = t * t * (3 - 2 * t);
				m = Math.pow(m, 1.6);
				vx = -f.nx * m;
				vy = -f.ny * m;
			}
			if (magnify > 0) {
				vx -= ((x / hw) * magnify) / maxMag * 0.25;
				vy -= ((y / hh) * magnify) / maxMag * 0.25;
			}

			const i = (py * w + px) * 4;
			data[i] = Math.round(128 + Math.max(-1, Math.min(1, vx)) * 127);
			data[i + 1] = Math.round(128 + Math.max(-1, Math.min(1, vy)) * 127);
			data[i + 2] = 128;
			data[i + 3] = 255;
		}
	}

	ctx.putImageData(img, 0, 0);
	return canvas.toDataURL('image/png');
}

function readNumber(el: HTMLElement, name: string, fallback: number): number {
	const raw = el.getAttribute(name);
	if (!raw) return fallback;
	const v = parseFloat(raw);
	return Number.isFinite(v) ? v : fallback;
}

function syncMirror(el: HTMLElement, m: MirrorState): void {
	const a = el.getBoundingClientRect();
	const b = m.src.getBoundingClientRect();
	const x = b.left - a.left - el.clientLeft;
	const y = b.top - a.top - el.clientTop;

	if (x !== m.x || y !== m.y) {
		m.copy.style.transform = `translate(${x}px, ${y}px)`;
		m.x = x;
		m.y = y;
	}
	if (b.width !== m.w || b.height !== m.h) {
		m.copy.style.left = '0';
		m.copy.style.top = '0';
		m.copy.style.width = `${b.width}px`;
		m.copy.style.height = `${b.height}px`;
		m.w = b.width;
		m.h = b.height;
	}
}

function startSync(): void {
	if (syncing) return;
	syncing = true;
	const frame = () => {
		if (mirrors.size === 0) {
			syncing = false;
			return;
		}
		mirrors.forEach((el) => {
			const st = observed.get(el);
			if (st?.mirror) syncMirror(el, st.mirror);
		});
		requestAnimationFrame(frame);
	};
	requestAnimationFrame(frame);
}

function buildMirror(el: HTMLElement, src: Element): MirrorState {
	const box = document.createElement('div');
	box.className = 'lg-refract-mirror';
	box.setAttribute('aria-hidden', 'true');

	const bend = document.createElement('div');
	bend.className = 'lg-refract-bend';
	box.appendChild(bend);

	const copy = src.cloneNode(true) as HTMLElement;
	copy.removeAttribute('id');
	copy.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
	copy.querySelectorAll('[data-refract]').forEach((n) => n.remove());
	copy.querySelectorAll('a, button, input, select, textarea, [tabindex]').forEach((n) => {
		n.setAttribute('tabindex', '-1');
	});
	copy.setAttribute('inert', '');

	const cs = getComputedStyle(src);
	copy.style.position = 'absolute';
	copy.style.margin = '0';
	copy.style.boxSizing = 'border-box';
	copy.style.color = cs.color;
	copy.style.font = cs.font;
	bend.appendChild(copy);

	const tint = document.createElement('div');
	tint.className = 'lg-refract-tint';
	tint.setAttribute('aria-hidden', 'true');

	el.insertBefore(tint, el.firstChild);
	el.insertBefore(box, el.firstChild);

	el.style.setProperty('background-color', 'transparent');
	el.style.setProperty('background-image', 'none');
	el.style.setProperty('backdrop-filter', 'none');
	el.style.setProperty('-webkit-backdrop-filter', 'none');

	const m: MirrorState = { box, bend, copy, tint, src, x: NaN, y: NaN, w: NaN, h: NaN };
	syncMirror(el, m);
	return m;
}

export function removeRefraction(el: HTMLElement): void {
	const state = observed.get(el);
	if (!state) return;

	const f = document.getElementById(state.id);
	if (f) f.remove();

	if (state.mirror) {
		state.mirror.box.remove();
		state.mirror.tint.remove();
		el.style.removeProperty('background-color');
		el.style.removeProperty('background-image');
		mirrors.delete(el);
	}

	el.style.removeProperty('backdrop-filter');
	el.style.removeProperty('-webkit-backdrop-filter');
	el.classList.remove('is-refracting');
	observed.delete(el);
}

function applyRefraction(el: HTMLElement, mode: 'backdrop' | 'mirror'): void {
	const rect = el.getBoundingClientRect();
	const w = Math.round(rect.width);
	const h = Math.round(rect.height);
	if (w < 8 || h < 8) return;

	const cs = getComputedStyle(el);
	let radius = parseFloat(cs.borderTopLeftRadius) || 0;
	radius = Math.min(radius, w / 2, h / 2);

	const strength = Math.max(0, Math.min(2, readNumber(el, 'data-refract', 1) || 1));
	let bezel = readNumber(
		el,
		'data-refract-bezel',
		Math.max(8, Math.min(20, radius * 0.5 || 12))
	);
	bezel = Math.min(bezel, Math.min(w, h) * 0.32);

	const isClear = el.classList.contains('glass-clear');
	const blur = readNumber(el, 'data-refract-blur', isClear ? 0.5 : 10);
	const dispersion = Math.max(0, Math.min(0.2, readNumber(el, 'data-refract-dispersion', 0.04)));
	const magnify = readNumber(el, 'data-refract-magnify', 0);
	const scale = Math.round(bezel * 1.2 * strength);

	const key = [mode, w, h, radius, bezel, scale, blur, magnify, dispersion].join('|');
	let state = observed.get(el) ?? null;
	if (state && state.key === key) return;
	if (state && state.mode !== mode) {
		removeRefraction(el);
		state = null;
	}

	const id = state ? state.id : `lg-refract-${++count}`;
	const old = document.getElementById(id);
	if (old) old.remove();

	const filter = document.createElementNS(SVG_NS, 'filter');
	filter.setAttribute('id', id);
	filter.setAttribute('x', '0');
	filter.setAttribute('y', '0');
	filter.setAttribute('width', String(w));
	filter.setAttribute('height', String(h));
	filter.setAttribute('filterUnits', 'userSpaceOnUse');
	filter.setAttribute('color-interpolation-filters', 'sRGB');

	const addNode = (tag: string, attrs: Record<string, string | number>) => {
		const n = document.createElementNS(SVG_NS, tag);
		for (const [k, v] of Object.entries(attrs)) {
			n.setAttribute(k, String(v));
		}
		filter.appendChild(n);
		return n;
	};

	addNode('feImage', {
		href: buildMap(w, h, radius, bezel, magnify),
		x: 0,
		y: 0,
		width: w,
		height: h,
		preserveAspectRatio: 'none',
		result: 'raw'
	});

	addNode('feGaussianBlur', {
		in: 'raw',
		stdDeviation: Math.max(1.5, bezel * 0.25).toFixed(1),
		result: 'map'
	});

	if (dispersion > 0) {
		const channels = [
			{ c: 'r', s: scale, m: '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0' },
			{ c: 'g', s: scale * (1 - dispersion), m: '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0' },
			{
				c: 'b',
				s: scale * (1 - 2 * dispersion),
				m: '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0'
			}
		];
		for (const ch of channels) {
			addNode('feDisplacementMap', {
				in: 'SourceGraphic',
				in2: 'map',
				scale: ch.s.toFixed(2),
				xChannelSelector: 'R',
				yChannelSelector: 'G',
				result: `d${ch.c}`
			});
			addNode('feColorMatrix', {
				in: `d${ch.c}`,
				type: 'matrix',
				values: ch.m,
				result: ch.c
			});
		}
		addNode('feComposite', {
			in: 'r',
			in2: 'g',
			operator: 'arithmetic',
			k1: 0,
			k2: 1,
			k3: 1,
			k4: 0,
			result: 'rg'
		});
		addNode('feComposite', {
			in: 'rg',
			in2: 'b',
			operator: 'arithmetic',
			k1: 0,
			k2: 1,
			k3: 1,
			k4: 0
		});
	} else {
		addNode('feDisplacementMap', {
			in: 'SourceGraphic',
			in2: 'map',
			scale,
			xChannelSelector: 'R',
			yChannelSelector: 'G'
		});
	}

	ensureDefs().appendChild(filter);

	const value = `url(#${id}) blur(${blur}px) saturate(170%)`;
	const next: ElementState = { key, id, mode };

	if (mode === 'backdrop') {
		el.style.setProperty('backdrop-filter', value);
		el.style.setProperty('-webkit-backdrop-filter', value);
	} else {
		const src = sourceOf(el);
		if (!src) return;
		next.mirror = state?.mirror ? state.mirror : buildMirror(el, src);
		next.mirror.bend.style.filter = value;
	}

	el.classList.add('is-refracting');
	observed.set(el, next);
	if (mode === 'mirror') {
		mirrors.add(el);
		startSync();
	}
}

function modeFor(el: HTMLElement): 'backdrop' | 'mirror' | null {
	if (reducedTransparency()) return null;
	if (supported()) return 'backdrop';
	if (sourceOf(el)) return 'mirror';
	return null;
}

function ensureObserver(): ResizeObserver | null {
	if (ro || typeof ResizeObserver !== 'function') return ro;
	ro = new ResizeObserver((entries) => {
		for (const entry of entries) {
			const target = entry.target;
			if (target instanceof HTMLElement) {
				const m = modeFor(target);
				if (m) applyRefraction(target, m);
			}
		}
	});
	return ro;
}

export function refreshRefraction(): void {
	if (typeof document === 'undefined') return;
	const els = document.querySelectorAll<HTMLElement>('[data-refract]');
	let any = false;
	const observer = ensureObserver();

	els.forEach((el) => {
		const mode = modeFor(el);
		if (mode) {
			applyRefraction(el, mode);
			any = true;
			observer?.observe(el);
		} else {
			removeRefraction(el);
			observer?.unobserve(el);
		}
	});

	document.documentElement.classList.toggle('refraction-on', any);
}

/**
 * Svelte action to attach Apple Liquid Glass SVG refraction to an element.
 */
export function refract(node: HTMLElement) {
	if (typeof window === 'undefined') return {};

	const run = () => {
		const mode = modeFor(node);
		if (mode) {
			applyRefraction(node, mode);
			ensureObserver()?.observe(node);
		} else {
			removeRefraction(node);
		}
	};

	run();

	const mq = window.matchMedia('(prefers-reduced-transparency: reduce)');
	const onChange = () => run();
	mq.addEventListener?.('change', onChange);

	return {
		update() {
			run();
		},
		destroy() {
			mq.removeEventListener?.('change', onChange);
			ro?.unobserve(node);
			removeRefraction(node);
		}
	};
}
