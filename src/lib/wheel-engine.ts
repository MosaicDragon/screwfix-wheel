import { CUSTOM_ICON_PATHS } from './custom-icons';
import {
	getIcon,
	getTextColor,
	pickWeightedIndex,
	randomFloat,
	type WheelSegment,
} from './wheel-types';

export interface WheelCallbacks {
	onSpinStart?: () => void;
	onPegHit?: (speed: number) => void;
	onSpinComplete?: (segment: WheelSegment, index: number) => void;
}

const TAU = Math.PI * 2;
const TOP = -Math.PI / 2;

const modTau = (angle: number) => ((angle % TAU) + TAU) % TAU;

const wrapAngle = (delta: number) => {
	while (delta > Math.PI) delta -= TAU;
	while (delta < -Math.PI) delta += TAU;
	return delta;
};

function wrapLabel(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
	if (!text || ctx.measureText(text).width <= maxWidth) return [text];
	const words = text.split(/\s+/);
	if (words.length === 1) return [text];

	const lines: string[] = [];
	let line = words[0];
	for (let i = 1; i < words.length; i++) {
		const test = `${line} ${words[i]}`;
		if (ctx.measureText(test).width <= maxWidth) {
			line = test;
		} else {
			lines.push(line);
			line = words[i];
		}
	}
	lines.push(line);
	return lines.length <= 2 ? lines : [lines[0], lines.slice(1).join(' ')];
}

function drawWheel(
	ctx: CanvasRenderingContext2D,
	size: number,
	rotation: number,
	segments: WheelSegment[]
) {
	const cx = size / 2;
	const cy = size / 2;
	const outerR = size * 0.475;
	const bezel = Math.max(14, size * 0.042);
	const wheelR = outerR - bezel;
	const hubR = Math.max(26, wheelR * 0.19);
	const count = segments.length;
	const slice = TAU / count;

	ctx.clearRect(0, 0, size, size);

	// Crisp solid white outer rim so the wheel pops off the solid navy kiosk stage
	ctx.beginPath();
	ctx.arc(cx, cy, outerR, 0, TAU);
	ctx.fillStyle = '#FFFFFF';
	ctx.fill();

	// Flat solid segments with bold white dividers
	for (let i = 0; i < count; i++) {
		const seg = segments[i];
		const start = TOP + rotation + i * slice;
		const end = start + slice;
		const mid = start + slice / 2;

		ctx.beginPath();
		ctx.moveTo(cx, cy);
		ctx.arc(cx, cy, wheelR, start, end);
		ctx.closePath();
		ctx.fillStyle = seg.color || '#1D28FF';
		ctx.fill();

		ctx.strokeStyle = '#FFFFFF';
		ctx.lineWidth = Math.max(2.5, size * 0.0065);
		ctx.stroke();

		// Tangential upright icon + label in outer band (clear of center hub)
		const fg = getTextColor(seg);
		const iconR = wheelR * 0.76;
		const textR = wheelR * 0.49;
		const iconSize = Math.round(
			Math.max(22, Math.min(58, wheelR * (count <= 6 ? 0.21 : count <= 8 ? 0.175 : 0.145)))
		);
		const maxW = Math.max(40, 2 * textR * Math.sin(slice / 2) * 0.84);
		let fontSize = Math.round(
			Math.max(11, Math.min(24, wheelR * (count <= 6 ? 0.095 : count <= 8 ? 0.078 : 0.062)))
		);

		ctx.save();
		ctx.translate(cx, cy);
		ctx.rotate(mid + Math.PI / 2);
		ctx.fillStyle = fg;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';

		const iconName = getIcon(seg);
		const customPath = CUSTOM_ICON_PATHS[iconName];
		if (customPath) {
			const scale = iconSize / 24;
			ctx.save();
			ctx.translate(-iconSize / 2, -iconR - iconSize / 2);
			ctx.scale(scale, scale);
			ctx.fill(new Path2D(customPath), 'evenodd');
			ctx.restore();
		} else if (!document.fonts || document.fonts.check('600 24px "Material Symbols Sharp"')) {
			ctx.font = `600 ${iconSize}px "Material Symbols Sharp"`;
			ctx.fillText(iconName, 0, -iconR);
		}

		ctx.font = `800 ${fontSize}px "Barlow Condensed", sans-serif`;
		const lines = wrapLabel(ctx, (seg.label || '').toUpperCase().trim(), maxW);
		while (fontSize > 10 && lines.some((l) => ctx.measureText(l).width > maxW)) {
			fontSize -= 1;
			ctx.font = `800 ${fontSize}px "Barlow Condensed", sans-serif`;
		}

		const lineH = fontSize * 1.02;
		const topY = -textR - ((lines.length - 1) * lineH) / 2;
		lines.forEach((line, idx) => ctx.fillText(line, 0, topY + idx * lineH));
		ctx.restore();
	}

	// Solid navy perimeter pegs on the white outer rim
	const pegR = Math.max(3.5, bezel * 0.22);
	const pegOrbit = wheelR + bezel * 0.5;
	for (let i = 0; i < count; i++) {
		const a = TOP + rotation + i * slice;
		ctx.beginPath();
		ctx.arc(cx + Math.cos(a) * pegOrbit, cy + Math.sin(a) * pegOrbit, pegR, 0, TAU);
		ctx.fillStyle = i % 2 === 0 ? '#0B1F3F' : '#E31823';
		ctx.fill();
	}

	// Nested solid chamfered octagonal center hub (white -> navy -> electric blue)
	const drawOctagon = (r: number, chamfer: number, fill: string) => {
		const c = r - chamfer;
		ctx.beginPath();
		ctx.moveTo(cx - c, cy - r);
		ctx.lineTo(cx + c, cy - r);
		ctx.lineTo(cx + r, cy - c);
		ctx.lineTo(cx + r, cy + c);
		ctx.lineTo(cx + c, cy + r);
		ctx.lineTo(cx - c, cy + r);
		ctx.lineTo(cx - r, cy + c);
		ctx.lineTo(cx - r, cy - c);
		ctx.closePath();
		ctx.fillStyle = fill;
		ctx.fill();
	};

	drawOctagon(hubR, hubR * 0.34, '#FFFFFF');
	drawOctagon(hubR * 0.88, hubR * 0.3, '#0B1F3F');
	drawOctagon(hubR * 0.74, hubR * 0.25, '#1D28FF');

	ctx.fillStyle = '#FFFFFF';
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.font = `800 ${Math.max(12, Math.round(hubR * 0.42))}px "Barlow Condensed", sans-serif`;
	ctx.fillText('SPIN', cx, cy + 1);
}

export function createWheel(
	canvas: HTMLCanvasElement,
	segments: WheelSegment[],
	callbacks: WheelCallbacks = {}
) {
	const ctx = canvas.getContext('2d');
	if (!ctx) throw new Error('Could not get 2D context');

	const slice = TAU / Math.max(1, segments.length);
	let rotation = -slice / 2;
	let spinning = false;
	let cssSize = 400;
	let rafId: number | null = null;
	let lastSlot = Math.floor(-rotation / slice);

	const drag = {
		pointerId: null as number | null,
		startX: 0,
		startY: 0,
		startTime: 0,
		lastAngle: 0,
		distance: 0,
		movedAngle: 0,
		samples: [] as { angle: number; time: number }[],
	};

	const render = () => drawWheel(ctx, cssSize, rotation, segments);

	const updateSize = () => {
		const rect = canvas.getBoundingClientRect();
		const size = Math.max(220, Math.floor(Math.min(rect.width, rect.height)));
		if (!size) return;
		cssSize = size;
		const dpr = Math.min(window.devicePixelRatio || 1, 3);
		canvas.width = Math.round(size * dpr);
		canvas.height = Math.round(size * dpr);
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		render();
	};

	const checkPeg = (speed: number) => {
		const slot = Math.floor(-rotation / slice);
		if (slot !== lastSlot) {
			lastSlot = slot;
			callbacks.onPegHit?.(speed);
		}
	};

	const pointerAngle = (e: PointerEvent) => {
		const r = canvas.getBoundingClientRect();
		return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2));
	};

	function spin(direction: 1 | -1 = 1, impulse = 0.4): boolean {
		if (spinning || !segments.length) return false;
		spinning = true;
		callbacks.onSpinStart?.();

		const winnerIndex = pickWeightedIndex(segments);
		const jitter = (randomFloat() - 0.5) * 0.56 * slice;
		const targetMod = modTau(-(winnerIndex + 0.5) * slice + jitter);
		const currentMod = modTau(rotation);
		const turns = 5 + Math.floor(impulse * 3 + randomFloat() * 2);

		let delta = targetMod - currentMod;
		if (direction >= 0) {
			if (delta <= 0) delta += TAU;
			delta += turns * TAU;
		} else {
			if (delta >= 0) delta -= TAU;
			delta -= turns * TAU;
		}

		const startRot = rotation;
		const endRot = startRot + delta;
		const duration = 4700 + impulse * 750 + randomFloat() * 450;
		const startTime = performance.now();
		lastSlot = Math.floor(-rotation / slice);

		const step = (now: number) => {
			const t = Math.min(1, (now - startTime) / duration);
			const eased = 1 - Math.pow(1 - t, 5);
			rotation = startRot + delta * eased;
			checkPeg(Math.pow(1 - t, 4));
			render();

			if (t < 1) {
				rafId = requestAnimationFrame(step);
			} else {
				rotation = endRot;
				render();
				spinning = false;
				rafId = null;
				callbacks.onSpinComplete?.(segments[winnerIndex], winnerIndex);
			}
		};

		rafId = requestAnimationFrame(step);
		return true;
	}

	canvas.addEventListener('pointerdown', (e) => {
		if (spinning || drag.pointerId !== null) return;
		drag.pointerId = e.pointerId;
		canvas.setPointerCapture(e.pointerId);
		drag.startX = e.clientX;
		drag.startY = e.clientY;
		drag.startTime = performance.now();
		drag.distance = 0;
		drag.movedAngle = 0;
		drag.lastAngle = pointerAngle(e);
		drag.samples = [{ angle: drag.lastAngle, time: drag.startTime }];
	});

	canvas.addEventListener('pointermove', (e) => {
		if (spinning || drag.pointerId !== e.pointerId) return;
		const now = performance.now();
		drag.distance = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY);

		const angle = pointerAngle(e);
		const delta = wrapAngle(angle - drag.lastAngle);
		drag.lastAngle = angle;

		if (drag.distance > 8) {
			rotation += delta;
			drag.movedAngle += delta;
			checkPeg(0.45);
			render();
		}

		drag.samples.push({ angle, time: now });
		while (drag.samples.length > 2 && drag.samples[0].time < now - 110) {
			drag.samples.shift();
		}
	});

	const finishPointer = (e: PointerEvent, cancelled = false) => {
		if (drag.pointerId !== e.pointerId) return;
		try {
			canvas.releasePointerCapture(e.pointerId);
		} catch {}
		drag.pointerId = null;
		if (cancelled || spinning) return;

		const duration = performance.now() - drag.startTime;
		let velocity = 0;
		if (drag.samples.length >= 2) {
			const first = drag.samples[0];
			const last = drag.samples[drag.samples.length - 1];
			const dt = (last.time - first.time) / 1000;
			if (dt > 0.01) {
				let net = 0;
				for (let i = 1; i < drag.samples.length; i++) {
					net += wrapAngle(drag.samples[i].angle - drag.samples[i - 1].angle);
				}
				velocity = net / dt;
			}
		}

		if (drag.distance < 14 && duration < 450) {
			spin(1, 0.5);
			return;
		}

		if (Math.abs(velocity) > 1.4 || Math.abs(drag.movedAngle) > 0.25) {
			const dir: 1 | -1 = (Math.abs(velocity) > 0.4 ? velocity : drag.movedAngle) >= 0 ? 1 : -1;
			spin(dir, Math.min(1, Math.abs(velocity) / 14));
			return;
		}

		if (duration < 700 && drag.distance < 28) {
			spin(1, 0.3);
		}
	};

	canvas.addEventListener('pointerup', (e) => finishPointer(e, false));
	canvas.addEventListener('pointercancel', (e) => finishPointer(e, true));

	updateSize();
	const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateSize) : null;
	observer?.observe(canvas);
	window.addEventListener('resize', updateSize);
	document.fonts?.load('600 32px "Material Symbols Sharp"').then(render).catch(() => {});
	document.fonts?.ready.then(render);

	return {
		spin,
		destroy: () => {
			if (rafId !== null) cancelAnimationFrame(rafId);
			observer?.disconnect();
			window.removeEventListener('resize', updateSize);
		},
	};
}
