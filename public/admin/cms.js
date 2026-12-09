(function () {
	var CMS_REPO = 'MosaicDragon/screwfix-wheel';
	var host = (window.location && window.location.hostname ? window.location.hostname : '').toLowerCase();
	var isLocal = host === 'localhost' || host === '127.0.0.1';

	function detectBranch() {
		if (isLocal) return 'main';
		var match = host.match(/^([a-z0-9-]+)-screwfix-wheel\.[a-z0-9-]+\.workers\.dev$/);
		return match && match[1] ? match[1] : 'main';
	}

	var CMS_BRANCH = detectBranch();

	function injectBranchBanner() {
		if (document.getElementById('cms-branch-banner')) return;
		var style = document.createElement('style');
		style.textContent =
			'#cms-branch-banner {' +
			'  position: fixed; bottom: 12px; right: 14px; z-index: 99999;' +
			'  background: #0B1F3F; color: #FFFFFF;' +
			'  padding: 5px 12px; font-family: system-ui, -apple-system, sans-serif;' +
			'  font-size: 12px; font-weight: 600; display: flex; align-items: center;' +
			'  gap: 8px; pointer-events: none;' +
			'  clip-path: polygon(8px 0, calc(100% - 8px) 0, 100% 8px, 100% calc(100% - 8px), calc(100% - 8px) 100%, 8px 100%, 0 calc(100% - 8px), 0 8px);' +
			'}' +
			'#cms-branch-banner .branch-pill {' +
			'  background: #E31823; color: #FFFFFF; padding: 2px 7px;' +
			'  font-family: monospace; font-weight: 700;' +
			'}';
		document.head.appendChild(style);

		var banner = document.createElement('div');
		banner.id = 'cms-branch-banner';

		var label = document.createElement('span');
		label.textContent = 'Branch:';
		var pill = document.createElement('span');
		pill.className = 'branch-pill';
		pill.textContent = CMS_BRANCH;
		var repo = document.createElement('span');
		repo.style.opacity = '0.75';
		repo.textContent = CMS_REPO;

		banner.appendChild(label);
		banner.appendChild(pill);
		banner.appendChild(repo);
		document.body.appendChild(banner);
	}

	function resolveTextColor(color, textColor) {
		if (textColor && textColor !== 'auto') return textColor;
		var hex = (color || '#1D28FF').replace('#', '');
		if (hex.length !== 6) return '#FFFFFF';
		var r = parseInt(hex.slice(0, 2), 16);
		var g = parseInt(hex.slice(2, 4), 16);
		var b = parseInt(hex.slice(4, 6), 16);
		return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62 ? '#0B1F3F' : '#FFFFFF';
	}

	function polar(cx, cy, r, angle) {
		return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
	}

	function bootCMS() {
		injectBranchBanner();

		window.CMS.init({
			config: {
				local_backend: isLocal,
				backend: {
					name: 'github',
					repo: CMS_REPO,
					branch: CMS_BRANCH,
					base_url: window.location.origin,
					auth_endpoint: 'oauth',
				},
			},
		});

		window.CMS.registerPreviewStyle('/admin/preview.css');

		var h = window.h;
		var createClass = window.createClass;
		if (!h || !createClass) return;

		var PresetPreview = createClass({
			render: function () {
				var entry = this.props.entry;
				var slug = entry.getIn(['data', 'urlSlug']) || entry.get('slug') || 'default';
				var isDefault = Boolean(entry.getIn(['data', 'isDefault']));
				var name = entry.getIn(['data', 'name']) || 'Untitled Wheel';
				var headline = entry.getIn(['data', 'headline']) || 'SPIN TO WIN!';
				var subheadline = entry.getIn(['data', 'subheadline']) || '';
				var buttonLabel = entry.getIn(['data', 'buttonLabel']) || 'SPIN THE WHEEL';
				var autoResetSeconds = entry.getIn(['data', 'autoResetSeconds']) || 0;
				var soundEnabled = entry.getIn(['data', 'soundEnabledByDefault']);
				var segmentsRaw = entry.getIn(['data', 'segments']);
				var segments = segmentsRaw && segmentsRaw.toJS ? segmentsRaw.toJS() : [];

				var count = segments.length;
				var totalWeight = segments.reduce(function (sum, seg) {
					var w = Number(seg && seg.weight);
					return sum + (Number.isFinite(w) && w > 0 ? w : 0);
				}, 0);

				var cx = 170;
				var cy = 170;
				var radius = 152;
				var sliceAngle = count > 0 ? (Math.PI * 2) / count : Math.PI * 2;
				var firstWin = segments.find(function (s) { return s && s.isWin !== false; }) || segments[0];

				var tabletUrl = window.location.origin + '/' + encodeURIComponent(slug) + (isDefault ? ' (also served at /)' : '');

				return h(
					'div',
					{ className: 'cms-preview-wrap' },
					h(
						'div',
						{ className: 'cms-header-banner' },
						h('h1', { className: 'cms-title' }, headline),
						subheadline ? h('p', { className: 'cms-sub' }, subheadline) : null,
						h(
							'div',
							{ className: 'cms-meta-row' },
							h('span', { className: 'cms-pill' }, 'Preset: ' + name),
							h('span', { className: 'cms-pill' }, count + ' Segments (Equal Size)'),
							h('span', { className: 'cms-pill' }, 'Button: ' + buttonLabel),
							h('span', { className: 'cms-pill' }, soundEnabled === false ? 'Sound: Off' : 'Sound: On'),
							autoResetSeconds > 0
								? h('span', { className: 'cms-pill' }, 'Auto-reset: ' + autoResetSeconds + 's')
								: null
						),
						h('div', { className: 'cms-url-hint' }, 'Tablet URL: ' + tabletUrl)
					),
					count < 4 || count > 12
						? h('div', { className: 'cms-warning' }, 'Wheel must have between 4 and 12 segments (currently ' + count + ').')
						: null,
					h(
						'div',
						{ className: 'cms-card' },
						h(
							'div',
							{ className: 'cms-wheel-stage' },
							count > 0
								? h(
										'svg',
										{ width: 340, height: 340, viewBox: '0 0 340 340' },
										h('circle', { cx: cx, cy: cy, r: radius + 10, fill: '#0B1F3F' }),
										segments.map(function (seg, idx) {
											var start = -Math.PI / 2 + idx * sliceAngle;
											var end = start + sliceAngle;
											var mid = start + sliceAngle / 2;
											var p1 = polar(cx, cy, radius, start);
											var p2 = polar(cx, cy, radius, end);
											var largeArc = sliceAngle > Math.PI ? 1 : 0;
											var d = ['M', cx, cy, 'L', p1.x, p1.y, 'A', radius, radius, 0, largeArc, 1, p2.x, p2.y, 'Z'].join(' ');
											var fill = (seg && seg.color) || '#1D28FF';
											var fg = resolveTextColor(fill, seg && seg.textColor);
											var iconPos = polar(cx, cy, radius * 0.72, mid);
											var labelPos = polar(cx, cy, radius * 0.45, mid);
											var iconName = (seg && seg.customIcon && seg.customIcon.trim()) || (seg && seg.icon) || 'redeem';
											var deg = (mid * 180) / Math.PI;

											return h(
												'g',
												{ key: idx },
												h('path', { d: d, fill: fill, stroke: '#FFFFFF', strokeWidth: 2.5 }),
												h('text', {
													x: iconPos.x,
													y: iconPos.y,
													fill: fg,
													textAnchor: 'middle',
													dominantBaseline: 'central',
													style: { fontFamily: 'Material Symbols Sharp', fontSize: count > 8 ? '18px' : '22px' },
												}, iconName),
												h('text', {
													x: labelPos.x,
													y: labelPos.y,
													fill: fg,
													textAnchor: 'middle',
													dominantBaseline: 'central',
													transform: 'rotate(' + deg + ' ' + labelPos.x + ' ' + labelPos.y + ')',
													style: { fontFamily: 'Barlow Condensed, sans-serif', fontWeight: 800, fontSize: count > 9 ? '10px' : '12px' },
												}, String((seg && seg.label) || '').slice(0, 15))
											);
										}),
										h('circle', { cx: cx, cy: cy, r: 22, fill: '#0B1F3F', stroke: '#FFFFFF', strokeWidth: 3 }),
										h('polygon', { points: cx + ',22 ' + (cx - 10) + ',4 ' + (cx + 10) + ',4', fill: '#E31823', stroke: '#FFFFFF', strokeWidth: 2 })
								  )
								: null
						)
					),
					h(
						'div',
						{ className: 'cms-card' },
						h('h3', { style: { margin: '0 0 12px', fontFamily: 'Barlow Condensed, sans-serif', fontSize: '22px', textTransform: 'uppercase' } }, 'Landing Probability Breakdown'),
						h(
							'table',
							{ className: 'cms-prob-table' },
							h('thead', null, h('tr', null, h('th', null, '#'), h('th', null, 'Reward'), h('th', null, 'Icon'), h('th', null, 'Weight'), h('th', null, 'Chance'), h('th', null, 'Type'))),
							h(
								'tbody',
								null,
								segments.map(function (seg, idx) {
									var w = Number(seg && seg.weight);
									var validW = Number.isFinite(w) && w > 0 ? w : 0;
									var pct = totalWeight > 0 ? ((validW / totalWeight) * 100).toFixed(1) : '0.0';
									var iconName = (seg && seg.customIcon && seg.customIcon.trim()) || (seg && seg.icon) || 'redeem';
									return h(
										'tr',
										{ key: idx },
										h('td', null, String(idx + 1)),
										h('td', null, h('span', { className: 'cms-swatch', style: { backgroundColor: (seg && seg.color) || '#1D28FF' } }), h('strong', null, (seg && seg.label) || '')),
										h('td', null, h('span', { className: 'cms-icon' }, iconName)),
										h('td', null, String(validW)),
										h('td', null, h('strong', null, pct + '%')),
										h('td', null, seg && seg.isWin === false ? 'Miss / Try Again' : 'Win')
									);
								})
							)
						)
					),
					firstWin
						? h(
								'div',
								{ className: 'cms-card' },
								h('h3', { style: { margin: '0 0 12px', fontFamily: 'Barlow Condensed, sans-serif', fontSize: '22px', textTransform: 'uppercase' } }, 'Sample Win Popup Preview'),
								h(
									'div',
									{ className: 'cms-popup-preview' },
									h('div', { className: 'cms-popup-top' }, firstWin.popupTitle || 'CONGRATULATIONS!'),
									h(
										'div',
										{ className: 'cms-popup-body' },
										h('div', { style: { fontSize: '20px', fontWeight: 700, marginBottom: '6px' } }, firstWin.popupPrizeHeadline || firstWin.label),
										h('div', { style: { fontSize: '14px', color: '#334155' } }, firstWin.popupMessage || '')
									)
								)
						  )
						: null
				);
			},
		});

		window.CMS.registerPreviewTemplate('presets', PresetPreview);
	}

	if (window.CMS) {
		bootCMS();
	} else {
		window.addEventListener('DOMContentLoaded', bootCMS);
	}
})();
