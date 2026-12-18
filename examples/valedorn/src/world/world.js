import {memorial} from './dial.js'
import {watchfires} from './watchfires.js'
import {mountainPath} from './pass.js'
import {whitewatch} from './whitewatch.js'
import {skyBridge} from './skybridge.js'
import {growRedwort} from './redwort.js'
import {cinderfield} from './cinderfield.js'
import {tavern} from './tavern.js'
import {quays} from './quays.js'
import {antiquities} from './antiquities.js'
import {farms} from './farms.js'
import {roadside} from './roadside.js'
import {makeProps} from './furnishings.js'
import {priory,campsites} from './priory.js'
import {market,trades} from './market.js'
import {citadel} from './citadel.js'
import {greatHall} from './greatHall.js'
import {ascent} from './ascent.js'
import {makeHomes,lowerCity} from './houses.js'
import {plantWorld} from './nature.js'
import {World} from './space.js'
import {buildWalls,bridges} from './masonry.js'

export function makeWorld(stage,land,library){
  land.create(stage)
  const world=new World(stage,land)
  const walls=buildWalls(world)
  bridges(world)
  citadel(world,walls)
  const home=makeHomes(world)
  lowerCity(world,home)
  makeProps(world)
  ascent(world)
  greatHall(world,library)
  tavern(world)
  market(world)
  priory(world)
  campsites(world)
  roadside(world)
  trades(world)
  farms(world,home)
  antiquities(world)
  quays(world)
  skyBridge(world)
  whitewatch(world)
  watchfires(world)
  plantWorld(world)
  mountainPath(world)
  memorial(world)
  cinderfield(world)
  growRedwort(world)
  land.occlude(world.collision)
  return world
}
