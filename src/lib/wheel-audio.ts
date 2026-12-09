export function createWheelAudio(initialEnabled = true) {
	let enabled = initialEnabled;
	let ctx: AudioContext | null = null;

	function getCtx(): AudioContext | null {
		if (!enabled || typeof window === 'undefined') return null;
		if (!ctx) {
			const Ctor =
				window.AudioContext ||
				(window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
			if (!Ctor) return null;
			ctx = new Ctor();
		}
		if (ctx.state === 'suspended') ctx.resume().catch(() => {});
		return ctx;
	}

	function playTone(
		freq: number,
		startOffset: number,
		duration: number,
		volume: number,
		type: OscillatorType = 'sine',
		endFreq?: number
	) {
		const audio = getCtx();
		if (!audio) return;
		const start = audio.currentTime + startOffset;
		const osc = audio.createOscillator();
		const gain = audio.createGain();

		osc.type = type;
		osc.frequency.setValueAtTime(freq, start);
		if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, start + duration);

		gain.gain.setValueAtTime(0.001, start);
		gain.gain.linearRampToValueAtTime(volume, start + 0.012);
		gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

		osc.connect(gain);
		gain.connect(audio.destination);
		osc.start(start);
		osc.stop(start + duration + 0.02);
	}

	return {
		isEnabled: () => enabled,
		setEnabled: (next: boolean) => {
			enabled = next;
		},
		unlock: () => {
			getCtx();
		},
		playTick: (speed = 0.7) => {
			const s = Math.max(0.1, Math.min(1, speed));
			playTone(640 + s * 380, 0, 0.036, 0.08 + s * 0.08, 'triangle', 160);
		},
		playWin: () => {
			const notes = [523.25, 659.25, 783.99, 1046.5];
			notes.forEach((hz, i) => {
				const last = i === notes.length - 1;
				playTone(hz, i * 0.085, last ? 0.42 : 0.16, 0.15, last ? 'triangle' : 'sine');
			});
		},
		playMiss: () => {
			[392.0, 329.63, 261.63].forEach((hz, i) => {
				playTone(hz, i * 0.12, 0.2, 0.1, 'sine');
			});
		},
	};
}
