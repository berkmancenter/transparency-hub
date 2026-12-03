import { NextRequest, NextResponse } from 'next/server'

// Only the hub's own archive bucket may be proxied. Any public GCS bucket would
// otherwise be served from this origin, letting someone host a page there and
// have it render as the hub.
const ALLOWED_ORIGIN = 'https://storage.googleapis.com'
const ALLOWED_PATH_PREFIX = '/transparency_hub_documents/'

// Archived files never change once written, so the edge can keep them
const CACHE_CONTROL = 'public, max-age=86400, s-maxage=604800, immutable'

// Parse rather than string-match: fetch() normalizes "..", so a prefix check on
// the raw string could be escaped with ".../transparency_hub_documents/../other/"
function toAllowedUrl(raw: string | null): string | null {
  if (!raw) return null
  try {
    const url = new URL(raw)
    if (url.origin !== ALLOWED_ORIGIN || !url.pathname.startsWith(ALLOWED_PATH_PREFIX)) return null
    if (url.username || url.password) return null
    return url.href
  } catch {
    return null
  }
}

async function handleRequest(request: NextRequest, method: 'GET' | 'HEAD') {
  const rawUrl = request.nextUrl.searchParams.get('url')

  console.log(`[Proxy] ${method} request received for:`, rawUrl)

  const url = toAllowedUrl(rawUrl)
  if (!url) {
    console.error('[Proxy] Invalid URL:', rawUrl)
    return NextResponse.json({ error: 'Invalid URL' }, { status: 400 })
  }

  try {
    console.log('[Proxy] Fetching from GCS...', url)
    const response = await fetch(url, {
      method: method,
      headers: {
        'User-Agent': 'Mozilla/5.0',
      },
    })

    console.log('[Proxy] GCS response status:', response.status)

    if (!response.ok) {
      console.error('[Proxy] GCS fetch failed:', response.status, response.statusText)
      return NextResponse.json(
        { error: `Failed to fetch: ${response.statusText}` },
        { status: response.status }
      )
    }

    if (method === 'HEAD') {
      return new NextResponse(null, {
        status: 200,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Content-Type': response.headers.get('Content-Type') || 'application/octet-stream',
          'Content-Length': response.headers.get('Content-Length') || '0',
          'Cache-Control': CACHE_CONTROL,
          'X-Content-Type-Options': 'nosniff',
          'Content-Security-Policy': 'sandbox',
        },
      })
    }

    const data = await response.arrayBuffer()
    console.log('[Proxy] Successfully fetched, size:', data.byteLength)

    return new NextResponse(data, {
      status: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Content-Type': response.headers.get('Content-Type') || 'application/octet-stream',
        'Content-Length': data.byteLength.toString(),
        'Cache-Control': CACHE_CONTROL,
        // Archived files can be HTML; if one is opened directly, don't let it
        // run scripts on this origin
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': 'sandbox',
      },
    })
  } catch (error) {
    console.error('[Proxy] Error:', error)
    return NextResponse.json({ error: 'Fetch failed' }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  return handleRequest(request, 'GET')
}

export async function HEAD(request: NextRequest) {
  return handleRequest(request, 'HEAD')
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  })
}