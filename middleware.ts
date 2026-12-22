/**
 * Vercel Edge Routing Middleware
 *
 * Runs before static filesystem serving so stealth casting domains
 * (e.g. dirtylottery.com) and /casting|/casting-2|/casting-alt|/lottery paths receive dist/casting.html
 * with the neutral "LUXURY BRAND CASTING CALL" <title> and OG meta tags
 * for link previews (iMessage, Instagram DMs, WhatsApp, etc.).
 */
export const config = {
  matcher: ["/((?!api/|assets/|.*\\..*).*)"],
};

function isCastingOnlyHost(hostname: string): boolean {
  const host = hostname.toLowerCase().split(":")[0];
  if (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host.includes("dirtyorganics") ||
    host.includes("dirty-organics")
  ) {
    return false;
  }
  return true;
}

export default function middleware(request: Request): Response {
  const url = new URL(request.url);
  const hostHeader =
    request.headers.get("x-forwarded-host") ||
    request.headers.get("host") ||
    url.hostname;

  const isCastingPath =
    url.pathname === "/casting" ||
    url.pathname === "/casting-2" ||
    url.pathname === "/casting-2/" ||
    url.pathname === "/casting-alt" ||
    url.pathname === "/casting-alt/" ||
    url.pathname === "/lottery" ||
    url.pathname.startsWith("/casting/") ||
    url.pathname.startsWith("/lottery/");

  if (isCastingOnlyHost(hostHeader) || isCastingPath) {
    const rewriteUrl = new URL("/casting.html", url.origin);
    return new Response(null, {
      headers: {
        "x-middleware-rewrite": rewriteUrl.toString(),
      },
    });
  }

  return new Response(null, {
    headers: {
      "x-middleware-next": "1",
    },
  });
}
