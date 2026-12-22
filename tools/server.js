import { serveBuild } from './static-server.js'

const { url } = await serveBuild(Number(process.env.PORT || 4280))
console.log('TimerPlus  ' + url)
