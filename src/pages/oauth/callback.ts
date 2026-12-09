import type { APIRoute } from 'astro';

export const prerender = false;

function getCookie(cookieHeader: string | null, name: string): string | null {
	if (!cookieHeader) return null;
	const match = cookieHeader
		.split(';')
		.map((c) => c.trim())
		.find((c) => c.startsWith(`${name}=`));
	if (!match) return null;
	try {
		return decodeURIComponent(match.slice(name.length + 1));
	} catch {
		return null;
	}
}

const safeScriptJson = (data: unknown) =>
	JSON.stringify(data).replace(/</g, '\\u003c').replace(/>/g, '\\u003e');

export const GET: APIRoute = async ({ request, locals }) => {
	const runtimeEnv = (locals as { runtime?: { env?: Record<string, string | undefined> } })?.runtime?.env;
	const clientId =
		runtimeEnv?.GITHUB_CLIENT_ID ||
		import.meta.env.GITHUB_CLIENT_ID ||
		process.env.GITHUB_CLIENT_ID;
	const clientSecret =
		runtimeEnv?.GITHUB_CLIENT_SECRET ||
		import.meta.env.GITHUB_CLIENT_SECRET ||
		process.env.GITHUB_CLIENT_SECRET;

	if (!clientId || !clientSecret) {
		return new Response(
			'Missing GITHUB_CLIENT_ID or GITHUB_CLIENT_SECRET environment variable in Cloudflare Worker settings.',
			{ status: 500, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
		);
	}

	const url = new URL(request.url);
	const code = url.searchParams.get('code');
	const state = url.searchParams.get('state');
	const savedState = getCookie(request.headers.get('cookie'), 'decap_oauth_state');

	if (!code) {
		return new Response('Missing OAuth code parameter from GitHub.', {
			status: 400,
			headers: { 'Content-Type': 'text/plain; charset=utf-8' },
		});
	}

	if (!state || !savedState || state !== savedState) {
		return new Response('Invalid or expired OAuth state parameter. Please try logging in again.', {
			status: 403,
			headers: { 'Content-Type': 'text/plain; charset=utf-8' },
		});
	}

	let tokenData: { access_token?: string } = {};
	try {
		const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
			method: 'POST',
			headers: {
				Accept: 'application/json',
				'Content-Type': 'application/json',
				'User-Agent': 'screwfix-wheel-decap-oauth',
			},
			body: JSON.stringify({
				client_id: clientId,
				client_secret: clientSecret,
				code,
			}),
		});
		if (!tokenResponse.ok) {
			return new Response('GitHub OAuth token exchange failed.', {
				status: 502,
				headers: { 'Content-Type': 'text/plain; charset=utf-8' },
			});
		}
		tokenData = (await tokenResponse.json()) as { access_token?: string };
	} catch {
		return new Response('GitHub OAuth request failed.', {
			status: 502,
			headers: { 'Content-Type': 'text/plain; charset=utf-8' },
		});
	}

	if (!tokenData.access_token) {
		return new Response('Failed to obtain GitHub access token.', {
			status: 400,
			headers: { 'Content-Type': 'text/plain; charset=utf-8' },
		});
	}

	const payload = JSON.stringify({
		token: tokenData.access_token,
		provider: 'github',
	});
	const expectedOrigin = url.origin;

	const html = `<!doctype html>
<html lang="en">
<head>
	<meta charset="utf-8" />
	<title>Authorizing Decap CMS...</title>
</head>
<body>
	<p>Completing authentication with GitHub...</p>
	<script>
		(function() {
			if (!window.opener) return;
			var expectedOrigin = ${safeScriptJson(expectedOrigin)};
			function receiveMessage(e) {
				if (e.origin !== expectedOrigin) return;
				window.opener.postMessage(
					'authorization:github:success:' + ${safeScriptJson(payload)},
					expectedOrigin
				);
				window.removeEventListener('message', receiveMessage, false);
			}
			window.addEventListener('message', receiveMessage, false);
			window.opener.postMessage('authorizing:github', expectedOrigin);
		})();
	</script>
</body>
</html>`;

	const clearCookie = [
		'decap_oauth_state=',
		'Path=/oauth',
		'HttpOnly',
		'SameSite=Lax',
		'Max-Age=0',
		...(url.protocol === 'https:' ? ['Secure'] : []),
	].join('; ');

	return new Response(html, {
		status: 200,
		headers: {
			'Content-Type': 'text/html; charset=utf-8',
			'Set-Cookie': clearCookie,
			'Cache-Control': 'no-store',
			'X-Robots-Tag': 'noindex, nofollow',
		},
	});
};
