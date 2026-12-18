import { BufferGeometry, InterleavedBuffer, InterleavedBufferAttribute, BufferAttribute, Sphere, Box3, Matrix4, Frustum, WebGPUCoordinateSystem } from 'three'
import {OcclusionGrid} from './occlusion.js'
import { V, color3, sat } from '../math.js'

// The same 32-byte vertex layout is emitted by the Blender exporter.
export const M = Object.freeze({
  stone:0, setts:1, planks:2, plaster:3, tile:4, rock:5, soil:6, grass:7, bark:8,
  iron:9, leather:10, linen:11, mail:12, lime:13, timber:14, wave:15,
  flat:16, cut:17, gilt:18, glass:19, window:20, fire:21, vale:22, peaks:23, water:24,
  skin:25, horn:26, hair:27, dark:28, enamel:29, steel:30, pearl:31,
  pine:32, oak:33, sprig:34, fern:35, flowers:36, ivy:37, firFar:38, oakFar:39,
  herb:40, sheaf:41, reed:42, litter:43, crest:44, flag:45, mosaic:46, trellis:47,
  sail:48, trim:49, mane:50, fur:51, sign:52, rug:53, bird:54, scroll:55,
  // 56–59 are reserved for skin. The remaining foliage layers are paired.
  spruce:60, beech:61, firSlender:62, firBroad:63, beechFar:64, aspenFar:65, maple:66, straight:67, wisps:68, curls:69, sprout:70, needles:71, fallen:72, hedera:97,
  blade:112, wool:113, limestone:114, cornea:115, lips:116, tress:117, coat:118, casement:119,
  scales:120, membrane:121, embers:122, keratin:123, drakeIris:124, oathkeeper:125, root:126, fungus:127, windfall:128, sage:129, rose:130,
  blaze:131, equineIris:132, bridle:133, maneLock:134, forelock:135, flyaway:136, bay:137,
  canvas:138, valance:139, tassel:140, sigil:141, sigil2:142, sigil3:143,
  orchard:144, rye:145, slip:146, trout:147, rind:148, vial:149, wax:150, veal:151, mantle:152, billet:153,
  fair:154, stubble:155, weathered:156, scar:157, lancet:158, sunburst:159, ivory:160, marble:161, runner:162, arras:163, brocade:164, damask:165, royal:166, chased:167, cistern:168, rime:169, raven:170, frostGlass:171, coals:172, dial:173, ice:174, frost:175, glaze:176, sapphire:177, rune:178, shard:179, ashlar:180, regentSkin:182
})
export function geometry(packed, indices, name='') {
  const geo = new BufferGeometry()
  geo.name = name
  const view = new InterleavedBuffer(new Float32Array(packed),8)
  geo.setAttribute('position',new InterleavedBufferAttribute(view,3,0))
  geo.setAttribute('uv',new InterleavedBufferAttribute(view,2,4))
  geo.setIndex(new BufferAttribute(indices,1))
  geo.computeBoundingSphere()
  geo.computeBoundingBox()
  return geo
}

export class MeshData {
  constructor(name,capacity=256) {
    this.name=name
    this.i=[]
    this.count=0
    this.resize(capacity)
  }
  resize(n) {
    const source = this.u
    this.buf=new ArrayBuffer(n*32)
    this.u=new Uint8Array(this.buf)
    this.f=new Float32Array(this.buf)
    if(source)this.u.set(source)
  }
  v(p,n,uv,mat,color=0xffffff,ao=1,wind=0,j=0,j2=0,blend=0) {
    const k=this.count++
    if(k*32>=this.buf.byteLength)this.resize(k*2)
    const {u,f}=this, a=k*8, b=k*32
    f[a]=p[0]; f[a+1]=p[1]; f[a+2]=p[2]
    u[b+12]=Math.round(n[0]*127);u[b+13]=Math.round(n[1]*127);u[b+14]=Math.round(n[2]*127);u[b+15]=Math.round(wind*127)
    f[a+4]=uv[0]; f[a+5]=uv[1]
    if(Array.isArray(color)) {
      u[b+24]=Math.round(sat(color[0])*255);u[b+25]=Math.round(sat(color[1])*255);u[b+26]=Math.round(sat(color[2])*255)
    } else { u[b+24]=color>>16;u[b+25]=color>>8;u[b+26]=color }
    u[b+27]=Math.round(sat(ao)*255)
    u[b+28]=mat; u[b+29]=j; u[b+30]=j2; u[b+31]=Math.round(blend*255)
    return k
  }
  tri(a,b,c){this.i.push(a,b,c)}
  quad(a,b,c,d){this.i.push(a,b,c,a,c,d)}
  build(){
    const indices=this.count<65536?new Uint16Array(this.i):new Uint32Array(this.i)
    return geometry(this.buf.slice(0,this.count*32),indices,this.name)
  }
}

const identity=new Matrix4(), frustum=new Frustum()
const rgb = [1,1,1]
export function putMatrix(array,o,world,col=rgb,skin=0) {
  array.set(world.elements,o)
  array[o+3]=col[0];array[o+7]=col[1];array[o+11]=col[2];array[o+15]=skin
}
// Instanced geometry has up to three levels of detail. Each pass uses
// a single contiguous range of instance transforms per level.
export class Stage {
  constructor(){
    this.batches=[]
    this.occlusion=new OcclusionGrid()
    this.shadowDetail=true
    this.named=new Map()
    this.bones=new Float32Array(16*8192)
    this.joints=1
    this.lights=[]
    this.skins=[]
    this.middleItems=[]
    this.middleFade=[]
    this.camera=V(0,0,0)
    this.quality=1
  }
  batch(geo,opts={}){
    if(this.named.has(geo))return this.named.get(geo)
    const batch={
      geo, items:[], far:opts.far||null, near:opts.near??0, range:opts.range??1200, lod:opts.lod??80, shadow:opts.shadow??2,
      cut:opts.cut||false, cull:opts.cull||'none', dynamic:opts.dynamic||false, terrain:opts.terrain||false,
      ...opts
    }
    this.named.set(geo,batch);this.batches.push(batch)
    return batch
  }
  place(geo,world=identity,color=0xffffff,opts={}) {
    const b=this.batch(geo,opts)
    const item={
      world, color:color3(color), skin:0, visible:true, sphere:geo.boundingSphere.clone().applyMatrix4(world),
      batch:b
    }
    b.items.push(item)
    return item
  }
  rig(n,item){
    if(item)this.skins.push(item)
    const start=this.joints
    this.joints+=n
    if(this.joints*16>this.bones.length)throw new Error('Joint buffer exhausted')
    return start
  }
  light(x,y,z,color,power,range,flame=true) {
    const l={position:V(x,y,z),color:color3(color),power,range,flame}
    this.lights.push(l);return l
  }
  collect(matrix,shadow,packed,start,draw) {
    frustum.setFromProjectionMatrix(matrix,WebGPUCoordinateSystem,shadow<0)
    const reflected=shadow<=-2,street=shadow===-3,probe=shadow===-4
    const cam=this.camera
    const cover=this.occlusion
    const test=shadow<0&&cover.prepare(matrix,frustum,cam,
      street?(this.reflectHeight??7)+.27:reflected?.267:-Infinity)
    let offset=start
    for(const b of this.batches) {
      if(shadow>b.shadow || (b.tree&&b.near&&shadow>=0&&shadow<2) || !b.items.length)continue
      if(street&&(b.terrain||b.near>80||b.range<15))continue
      if(probe&&(b.near>105||b.range<14||b.geo.name==='Knight'))continue
      // A portrait's catchlights and eyelashes do not resolve on the
      // shadow atlas. Keep the same skeleton and a coarser casting surface.
      const proxy=this.shadowDetail&&shadow>=0
      const bias=proxy?(shadow===0?.674:.528):1
      const lod=b.lod*this.quality*(probe?.199:street?.319:reflected?.537:bias)
      const range=b.range*(b.range>450?1:this.quality)
      const far=b.far, near=shadow===2&&b.tree?79:b.near*this.quality
      const end=offset+b.items.length
      let lower=end,middleCount=0
      const nearDetail=b.middle?(b.close??8)*this.quality*(shadow===-1?1:shadow===0?proxy&&b.people?.246:.537:0):0
      for(const it of b.items) {
        const s=it.sphere
        if(!it.visible||shadow===-1&&it.fade>=.987||reflected&&s.center.y+s.radius<0||!frustum.intersectsSphere(s))continue
        let d=s.center.distanceToSquared(cam)
        if(reflected&&d>196&&b.range<42)continue
        if(probe&&(d>(101+s.radius)**2||it.skin&&d<.25))continue
        if(street&&(s.center.y+s.radius<=7.001||d>(78+s.radius)**2))continue
        let fade=it.fade||0
        if(b.tree&&d<340*340){
          // Share a pivot between levels so neither drops out on the boundary.
          const m=it.world.elements
          d=(m[12]-cam.x)**2+(m[13]+m[5]*5.9-cam.y)**2+(m[14]-cam.z)**2
          if(d>range*range||d<near*near)continue
          if(shadow===-1){
            if(near&&d<(near+10*this.quality)**2)fade=1-(Math.sqrt(d)-near)/this.quality*.1
            if(!near&&d>(range-10*this.quality)**2)fade=1-(range-Math.sqrt(d))/this.quality*.1
          }
        }else if(d>(range+s.radius)*(range+s.radius) || d<near*near)continue
        if(test&&cover.hidden(s,it.skin?.872:b.tree?1.6:b.cut?.97:.216))continue
        const simple=far&&(d>lod*lod || (shadow>0&&d>lod*lod*.45))
        if((b.tree||b.people&&fade===0)&&b.middle&&shadow===-1){
          // Complementary temporal masks let two silhouettes share pixels
          // for a few metres, even when riding through dense woodland.
          const distance=Math.sqrt(d)
          const nearGap=(b.people?.79:2.84)*this.quality,farGap=(b.people?2.29:4.55)*this.quality
          const startClose=sat(.5+(distance-nearDetail)/nearGap*.5)
          const startFar=sat(.5+(distance-lod)/farGap*.5)
          if(startClose>0&&startFar<1){
            this.middleItems[middleCount]=it
            // Keep the integer part as the skeleton address. A negative
            // fade on a skinned mesh wraps into the top half of the fraction.
            const amount=.498*(1-startClose+startFar)
            this.middleFade[middleCount++]=b.people?(amount<.0005?0:1-amount):-amount
          }
          if(startClose<1)putMatrix(packed,(offset++)*16,it.world,it.color,it.skin+.498*startClose)
          else if(startFar>0)putMatrix(packed,(--lower)*16,it.world,it.color,it.skin+.498*Math.max(fade,1-startFar))
          continue
        }
        if(!simple&&b.middle&&d>nearDetail*nearDetail){
          this.middleItems[middleCount]=it
          this.middleFade[middleCount++]=shadow===-1&&fade>0 ? .498*Math.min(fade,1):0
          continue
        }
        putMatrix(packed,(simple?--lower:offset++)*16,it.world,it.color,it.skin+(shadow===-1&&fade>0 ? .498*Math.min(fade,1):0))
      }
      if(offset>start)draw(reflected&&b.reflected||b.geo,b,offset-start,start)
      if(end>lower){
        if(lower!==offset)packed.copyWithin(offset*16,lower*16,end*16)
        draw(far,b,end-lower,offset)
        offset+=end-lower
      }
      if(middleCount){
        const begin=offset
        for(let i=0;i<middleCount;i++){
          const it=this.middleItems[i]
          putMatrix(packed,(offset++)*16,it.world,it.color,it.skin+this.middleFade[i])
        }
        draw(b.middle,b,middleCount,begin)
      }
      start=offset
    }
    return offset
  }
}
