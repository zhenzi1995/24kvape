import { NextResponse } from 'next/server';

/** 开发态 / Node 部署：与 nginx `location = /_geo` 同形。静态站由 nginx 接管。 */
export function GET(request: Request) {
  const country =
    request.headers.get('cf-ipcountry') ||
    request.headers.get('x-vercel-ip-country') ||
    '';
  return NextResponse.json(
    { detected: /^[A-Za-z]{2}$/.test(country) ? country.toUpperCase() : '' },
    {
      headers: {
        'Cache-Control': 'private, no-store',
      },
    },
  );
}
