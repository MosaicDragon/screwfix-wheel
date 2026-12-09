import type { APIRoute } from 'astro';

export const prerender = false;

export const GET: APIRoute = async ({ request, locals }) => {
	const runtimeEnv = (locals as { runtime?: { env?: Record<string, string | undefined> } })?.runtime?.env;
	const clientId =
		runtimeEnv?.GITHUB_CLIENT_ID ||
		import.meta.env.GITHUB_CLIENT_ID ||
		process.env.GITHUB_CLIENT_ID;

	if (!clientId) {
		return new Response(
			'Missing GITHUB_CLIENT_ID environment variable. Add it in your Cloudflare Worker Settings -> Variables and Secrets (or .dev.vars locally).',
			{ status: 500, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
		);
	}

	const url = new URL(request.url);
	const state = crypto.randomUUID();

	const githubAuthUrl = new URL('https://github.com/login/oauth/authorize');
	githubAuthUrl.searchParams.set('client_id', clientId);
	githubAuthUrl.searchParams.set('redirect_uri', `${url.origin}/oauth/callback`);
	githubAuthUrl.searchParams.set('scope', 'repo,user');
	githubAuthUrl.searchParams.set('state', state);

	const cookieFlags = [
		`decap_oauth_state=${state}`,
		'Path=/oauth',
		'HttpOnly',
		'SameSite=Lax',
		'Max-Age=600',
		...(url.protocol === 'https:' ? ['Secure'] : []),
	].join('; ');

	return new Response(null, {
		status: 302,
		headers: {
			Location: githubAuthUrl.toString(),
			'Set-Cookie': cookieFlags,
			'Cache-Control': 'no-store',
			'X-Robots-Tag': 'noindex, nofollow',
		},
	});
};
