// Regenerate with node tools/globe-land.mjs artifacts/ne_110m_land.geojson
// Public domain polygons from Natural Earth:
// https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_land.geojson
import {readFile, writeFile} from 'node:fs/promises'

const {features} = JSON.parse(await readFile(process.argv[2], 'utf8'))
const rings = features.flatMap(f => f.geometry.type === 'Polygon'
  ? f.geometry.coordinates : f.geometry.coordinates.flat())

// Store just the coastline crossings of each parallel. Consecutive pairs
// bound land, so the animation needs no polygon parsing or online tiles.
const rows = []
for (let latitude = -89; latitude < 90; latitude += 1.25) {
  const crossings = []
  for (const ring of rings) {
    for (let i=1; i<ring.length; i++) {
      const [x,y] = ring[i-1], [u,v] = ring[i]
      if ((y>latitude) === (v>latitude)) continue
      crossings.push(Math.round((x + (u-x)*(latitude-y)/(v-y))*10)/10)
    }
  }
  if (crossings.length % 2) throw Error('Unpaired crossing at '+latitude)
  if (crossings.length) rows.push([latitude, ...crossings.sort((a,b)=>a-b)])
}
await writeFile('globe-land.json', JSON.stringify(rows)+'\n')
