import http from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.png':'image/png','.json':'application/json','.webmanifest':'application/manifest+json','.ttf':'font/ttf','.wav':'audio/wav'}
const port=Number(process.env.PORT||4280)
types['.mp3']='audio/mpeg'
http.createServer(async(req,res)=>{
  try{
    let file=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html'
    if(!/^(sounds\/)?[a-z0-9_-]+\.[a-z0-9]+$/i.test(file)||!Object.hasOwn(types,extname(file)))throw Error()
    const bytes=await readFile(new URL('../dist/'+file,import.meta.url))
    res.writeHead(200,{'Content-Type':types[extname(file)],'Cache-Control':'no-cache'})
    res.end(bytes)
  } catch {res.writeHead(404).end()}
}).listen(port,'127.0.0.1',()=>console.log('TimerPlus  http://127.0.0.1:'+port))
