export class EcosyResponse {
  static json(body: any, init?: ResponseInit) {
    return new Response(JSON.stringify(body), {
      status: 200,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      ...init,
    });
  }

  static html(body: string, init?: ResponseInit) {
    return new Response(body, {
      status: 200,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
      ...init,
    });
  }

  static text(body: string, init?: ResponseInit) {
    return new Response(body, {
      status: 200,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      ...init,
    });
  }

  static redirect(url: string, status = 302) {
    return new Response(null, {
      status,
      headers: {
        Location: url,
      },
    });
  }
}
