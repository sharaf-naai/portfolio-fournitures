import sharp from 'sharp'
import {pieces,rooms} from './catalog.js'
const shots = [
  ...pieces.map(p=>['products/'+p.id,1200,600]),
  ...rooms.map(r=>['rooms/'+r.toLowerCase(),1200,560]),
  ['orme-detail',2000,1100],['hero-wide',2400,1100],['hero-tall',1200,540]
]
for(const [path,width,small] of shots) {
  const source = sharp('originals/'+path.split('/').pop()+'.png')
  for(const size of [width,small]) {
    await source.clone().resize({width:size,withoutEnlargement:true}).webp({quality:88})
      .toFile('public/images/'+path+(size===width?'':'-sm')+'.webp')
  }
}
