export interface WheelSegment {
	label: string;
	icon: string;
	customIcon?: string;
	weight: number;
	color: string;
	textColor: 'auto' | '#FFFFFF' | '#0B1F3F';
	isWin: boolean;
	popupTitle: string;
	popupPrizeHeadline: string;
	popupMessage: string;
	popupButtonText: string;
}

export interface WheelPreset {
	slug: string;
	urlSlug: string;
	description: string;
	name: string;
	isDefault: boolean;
	headline: string;
	subheadline: string;
	buttonLabel: string;
	soundEnabledByDefault: boolean;
	showSoundToggle: boolean;
	autoResetSeconds: number;
	termsText: string;
	segments: WheelSegment[];
}

export interface WheelRuntimeConfig {
	headline: string;
	subheadline: string;
	buttonLabel: string;
	swipeHintText: string;
	termsText: string;
	soundEnabled: boolean;
	showSoundToggle: boolean;
	autoResetSeconds: number;
	segments: WheelSegment[];
}

export function clampSegments(segments: WheelSegment[]): WheelSegment[] {
	if (!segments.length) return [];
	const list = segments.slice(0, 12);
	while (list.length < 4) {
		list.push({ ...list[list.length % segments.length] });
	}
	return list;
}

export function getIcon(seg: WheelSegment): string {
	return seg.customIcon?.trim() || seg.icon || 'redeem';
}

export function getTextColor(seg: WheelSegment): string {
	if (seg.textColor !== 'auto') return seg.textColor;
	const hex = (seg.color || '#1D28FF').replace('#', '');
	if (hex.length !== 6) return '#FFFFFF';
	const r = parseInt(hex.slice(0, 2), 16);
	const g = parseInt(hex.slice(2, 4), 16);
	const b = parseInt(hex.slice(4, 6), 16);
	return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62 ? '#0B1F3F' : '#FFFFFF';
}

export function randomFloat(): number {
	if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
		const buf = new Uint32Array(1);
		crypto.getRandomValues(buf);
		return buf[0] / 0x100000000;
	}
	return Math.random();
}

export function pickWeightedIndex(segments: WheelSegment[]): number {
	const weights = segments.map((s) => (s.weight > 0 ? s.weight : 0));
	const total = weights.reduce((sum, w) => sum + w, 0);
	if (total <= 0) return Math.floor(randomFloat() * segments.length);

	let roll = randomFloat() * total;
	for (let i = 0; i < weights.length; i++) {
		roll -= weights[i];
		if (roll < 0) return i;
	}
	return weights.length - 1;
}
