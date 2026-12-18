import {Matrix4} from 'three'

// The plane's image is invariant under reflection. Restrict the reflected
// frustum to the projected wet cells, padded for the change of direction
// caused by ripples. The material still samples the original projection.
export class RiverView {
  constructor(){
    this.frustum=new Matrix4()
    this.rect=[0,0,0,0]
  }
  capture(view,water,proj,storm,w,h){
    const e=view.elements
    let minX=1,maxX=-1,minY=1,maxY=-1
    const sx=6.1*(Math.abs(e[0])+Math.abs(e[8]))
    const sy=6.1*(Math.abs(e[1])+Math.abs(e[9]))
    const sw=6.1*(Math.abs(e[3])+Math.abs(e[11]))
    for(const cell of water){
      const {x,z}=cell.center
      const depth=e[3]*x+e[11]*z+e[15]
      if(depth+sw<.05)continue
      const a=e[0]*x+e[8]*z+e[12],b=e[1]*x+e[9]*z+e[13]
      if(Math.abs(a)>depth+sx+sw||Math.abs(b)>depth+sy+sw)continue
      const near=Math.max(depth-sw,.021),far=depth+sw
      minX=Math.min(minX,(a-sx)/(a<sx?near:far))
      maxX=Math.max(maxX,(a+sx)/(a> -sx?near:far))
      minY=Math.min(minY,(b-sy)/(b<sy?near:far))
      maxY=Math.max(maxY,(b+sy)/(b> -sy?near:far))
    }
    // Four standard deviations of the layered flow map. Storm gusts
    // increase its maximum slope. Keep a bilinear guard band at the edge.
    const push=.173*(1+1.316*storm)
    const u=push*proj.elements[0],v=push*proj.elements[5]
    let x0=Math.max(0,Math.floor((minX-u+1)*w*.5)-3)
    let x1=Math.min(w,Math.ceil((maxX+u+1)*w*.5)+3)
    let y0=Math.max(0,Math.floor((1-maxY-v)*h*.5)-3)
    let y1=Math.min(h,Math.ceil((1-minY+v)*h*.5)+3)
    if(x1<=x0||y1<=y0){x0=y0=0;x1=w;y1=h}
    this.rect[0]=x0;this.rect[1]=y0;this.rect[2]=x1-x0;this.rect[3]=y1-y0
    // Remap the rectangle's NDC bounds to [-1,1] only for plane tests.
    const scaleX=w/(x1-x0),scaleY=h/(y1-y0)
    const shiftX=(w-x1-x0)/(x1-x0),shiftY=(y1+y0-h)/(y1-y0)
    this.frustum.set(scaleX,0,0,shiftX,0,scaleY,0,shiftY,0,0,1,0,0,0,0,1).multiply(view)
  }
}
