const COLORS = ['#1D28FF', '#E31823', '#FFFFFF', '#F5B800', '#0B1F3F'];

export function launchBrandConfetti(canvas: HTMLCanvasElement) {
	const ctx = canvas.getContext('2d');
	if (!ctx) return;

	const dpr = Math.min(window.devicePixelRatio || 1, 2);
	const w = window.innerWidth;
	const h = window.innerHeight;
	canvas.width = Math.round(w * dpr);
	canvas.height = Math.round(h * dpr);
	ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

	const pieces = Array.from({ length: 110 }, (_, i) => {
		const angle = Math.random() * Math.PI * 2;
		const speed = 5 + Math.random() * 14;
		return {
			x: w / 2 + (Math.random() - 0.5) * 60,
			y: h * 0.44 + (Math.random() - 0.5) * 40,
			vx: Math.cos(angle) * speed,
			vy: Math.sin(angle) * speed - 6,
			w: 8 + Math.random() * 8,
			h: 5 + Math.random() * 5,
			color: COLORS[i % COLORS.length],
			rot: Math.random() * Math.PI * 2,
			vRot: (Math.random() - 0.5) * 0.28,
			alpha: 1,
		};
	});

	const start = performance.now();
	const tick = (now: number) => {
		const elapsed = now - start;
		ctx.clearRect(0, 0, w, h);

		let active = false;
		for (const p of pieces) {
			p.vy += 0.34;
			p.vx *= 0.985;
			p.x += p.vx;
			p.y += p.vy;
			p.rot += p.vRot;
			if (elapsed > 1700) p.alpha = Math.max(0, 1 - (elapsed - 1700) / 1100);
			if (p.alpha <= 0.02 || p.y >= h + 40) continue;

			active = true;
			ctx.save();
			ctx.globalAlpha = p.alpha;
			ctx.translate(p.x, p.y);
			ctx.rotate(p.rot);
			ctx.fillStyle = p.color;
			ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
			ctx.restore();
		}

		if (active && elapsed < 2800) requestAnimationFrame(tick);
		else ctx.clearRect(0, 0, w, h);
	};

	requestAnimationFrame(tick);
}
