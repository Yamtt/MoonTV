export const runtime = 'edge';
const script = "self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',(e)=>{e.waitUntil((async()=>{const keys=await caches.keys();await Promise.all(keys.map((k)=>caches.delete(k)));await self.registration.unregister();const clients=await self.clients.matchAll({type:'window'});clients.forEach((c)=>c.navigate(c.url));})());});";
export async function GET() {
  return new Response(script, { headers: { 'Content-Type': 'application/javascript', 'Cache-Control': 'no-store' } });
}
