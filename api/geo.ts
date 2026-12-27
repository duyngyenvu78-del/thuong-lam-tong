// Vercel Serverless Function: GET /api/geo
export function GET(request: Request): Response {
  const country = request.headers.get('x-vercel-ip-country')
  return Response.json({ country }, { headers: { 'Cache-Control': 'private, max-age=3600' } })
}
