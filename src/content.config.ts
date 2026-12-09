import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const segmentSchema = z.object({
	label: z.string().min(1),
	icon: z.string().min(1).default('redeem'),
	customIcon: z.string().optional().default(''),
	weight: z.number().min(0).default(10),
	color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default('#1D28FF'),
	textColor: z.enum(['auto', '#FFFFFF', '#0B1F3F']).default('auto'),
	isWin: z.boolean().default(true),
	popupTitle: z.string().default('CONGRATULATIONS!'),
	popupPrizeHeadline: z.string().min(1),
	popupMessage: z.string().min(1),
	popupButtonText: z.string().default('DONE'),
});

const presets = defineCollection({
	loader: glob({ pattern: '**/*.json', base: './src/content/presets' }),
	schema: z.object({
		name: z.string().min(1),
		urlSlug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).optional().default(''),
		description: z.string().optional().default('Placeholder'),
		isDefault: z.boolean().default(false),
		headline: z.string().default('SPIN TO WIN!'),
		subheadline: z.string().optional().default(''),
		buttonLabel: z.string().default('SPIN THE WHEEL'),
		soundEnabledByDefault: z.boolean().default(true),
		showSoundToggle: z.boolean().default(true),
		autoResetSeconds: z.number().int().min(0).max(120).default(0),
		termsText: z.string().optional().default(''),
		segments: z.array(segmentSchema).min(4).max(12),
	}),
});

const settings = defineCollection({
	loader: glob({ pattern: '**/*.json', base: './src/content/settings' }),
	schema: z.object({
		siteTitle: z.string().default('Screwfix Spin to Win'),
		swipeHintText: z.string().default('Tap the wheel, swipe to spin, or press the button'),
		defaultTermsText: z.string().optional().default('One spin per customer. In-store promotion only. T&Cs apply.'),
	}),
});

export const collections = { presets, settings };
