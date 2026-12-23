export function hasSameOrigin(request: Request) {
  const url = new URL(request.url);
  const host = request.headers.get("host") ?? url.host;
  const authority = host.toLowerCase().replace(url.protocol === "https:" ? /:443$/ : /:80$/, "");
  return request.headers.get("origin") === `${url.protocol}//${authority}`;
}
