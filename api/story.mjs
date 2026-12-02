// 인스타 스토리 공유 아카이브: 폰에서 "스토리 공유"를 누른 카드(540×960 jpeg)를 버전별로 영구 보관
// 키: stories:<버전>  (web / exhibition / ddp …), 최신이 앞. 보관 기한 없음
import { ready, r, send, body, station } from './_db.mjs';
export const config = { api: { bodyParser: { sizeLimit: '1mb' } } };
export default async function handler(req, res) {
  if (!ready()) return send(res, 503, { error: 'storage_not_connected' });
  if (req.method === 'POST') {
    const b = await body(req); const image = b.image; const st = station(b.s);
    if (typeof image !== 'string' || !image.startsWith('data:image/jpeg') || image.length > 600_000) return send(res, 400, { error: 'bad_image' });
    const id = crypto.randomUUID().replace(/-/g, '').slice(0, 16);
    await r('LPUSH', 'stories:' + st, JSON.stringify({ id, no: +b.no || 0, i: +b.i || 0, how: String(b.how || '').slice(0, 12), image, at: Date.now() }));
    return send(res, 200, { ok: true, id });
  }
  // 보기: /api/story?key=…&s=web  (키는 Vercel 환경변수 STORIES_KEY)
  const key = process.env.STORIES_KEY;
  if (!key || req.query.key !== key) return send(res, 403, { error: 'forbidden' });
  const st = station(req.query.s); const from = Math.max(0, parseInt(req.query.from, 10) || 0);
  const list = await r('LRANGE', 'stories:' + st, from, from + 47);
  const total = await r('LLEN', 'stories:' + st);
  send(res, 200, { s: st, total, items: list.map(x => JSON.parse(x)) });
}
