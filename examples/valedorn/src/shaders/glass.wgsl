// Each room is a dome photograph made in Blender. Reproject the ray from
// this point on the window onto the enclosing box, then into the dome. The
// jump between the back and side walls is continuous at the box corners.
fn chamber(at:vec2f,ray:vec3f,id:f32)->vec2f{
    let limit=select(vec2f(-1.59,-1.544),vec2f(1.59,1.441),ray.xy>vec2f(0.));
    let t=abs(limit-at)/max(abs(ray.xy),vec2f(.0001));
    let hit=vec3f(at,0.)+ray*min(min(t.x,t.y),2.94/ray.z);
    let r=max(.00001,length(hit.xy));
    let theta=atan2(r,hit.z)/PI;
    let mirror=select(-1.,1.,id>.5);
    return vec2f(.5)+hit.xy*vec2f(mirror,-1.)*(theta/r);
}

fn casement(v:Vary,dir:vec3f,n:vec3f,d:f32)->Layer {
    let uv=v.uv;
    let p=v.world;
    let id=v.color.rgb;
    let tangent=vec3f(n.z,0.,-n.x);
    let dv=vec2f(dot(dir,tangent),dir.y);
    let facing=max(.03,dot(dir,n));
    let daylight=clamp(f.day-.181*f.storm,0.,1.);
    let distanceFade=smoothstep(20.,87.,d);
    let fire=windowFlame(id,daylight);

    // The lead cames divide individually blown diamonds. A very small
    // tilt in each piece moves the reflected street across the surface.
    let grid=(uv-.5)*vec2f(5.,7.);
    var cell=vec2f(grid.x+grid.y,grid.x-grid.y);
    if(id.b<.227){cell=vec2f(6.,8.)*uv;}
    let index=floor(cell);
    let seed=vec2f(hash(index+id.rg*9.7),hash(index.yx-id.gb*23.16));
    let size=clamp(fwidth(cell)*.516,vec2f(.0001),vec2f(.248));
    let crown=fract(cell)-.5;
    let edge=vec2f(.5)-abs(crown);
    let lead=smoothstep(vec2f(.026)-size,vec2f(.026)+size,edge);
    let rim=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));
    let glass=mix(lead.x*lead.y,.886,distanceFade)*smoothstep(.001,.023,rim);
    let bubbles=textureSample(noises,linearRepeat,uv*.723).rgb;
    let polish=textureSample(noises,linearRepeat,uv*2.31).rgb;
    let grime=(.31*bubbles.r+.69*polish.b);
    let slump=.031*(seed-.5)+.041*(bubbles.gb-.5)+.012*(polish.gb-.5)+crown*.016;
    let tilt=slump*(1.-distanceFade);
    let normal=normalize(n+glass*(tangent*tilt.x+vec3f(0.,tilt.y,0.)));
    let ray=vec3f(-dv+tilt*.376,facing);
    let at=(uv-.5)*vec2f(.967,-1.282);
    let q=chamber(at,ray,id.b);
    let lod=clamp(log2(max(.41,d*.145)),.117,5.4);
    let room=41+i32(floor(id.g*3.99999));
    let home=textureSampleLevel(decals,linearRepeat,q,room,lod).rgb;
    let open=textureSampleLevel(decals,linearRepeat,q,room+4,lod).rgb;
    let hueDay=mix(open,vec3f(luma(open)),.461)*vec3f(.843,.991,1.163);
    let cool=hueDay*(.008+.139*daylight);
    let warmth=vec3f(1.04,.763,.485)*home*fire;
    var color=cool+warmth;

    // Gathered linen sits just behind the glass. The two sides slide at a
    // different rate from the rear wall when walking past the window.
    let cloth=at-dv*(.106/facing);
    let wave=.041*sin(4.32*cloth.y+.061*f.time+id.b*12.);
    let folds=abs(cloth.x+wave)+.094*sin(2.714*cloth.y-1.359);
    let extent=.659-.472*id.b-.206*id.g;
    let mask=smoothstep(extent-.01,extent+.01,folds);
    let pleat=.74+.177*cos(folds*62.3)+.073*sin(folds*127.832);
    let hue=mix(vec3f(.74,.27,.111),vec3f(.349,.157,.087),id.r);
    let transmitted=hue*(.146+.741*max(0.,.53-cloth.y*.357))*fire;
    let surface=transmitted+vec3f(.028,.022,.016)*daylight;
    color=mix(color,surface*pleat,.824*mask*(1.-distanceFade));
    color*=.815+.442*seed.x;
    color*=mix(vec3f(.811,.93,.841),vec3f(1.,.967,.92),seed.y);
    let sill=smoothstep(.003,.134,rim+.037*grime);
    let ash=(.77+.231*sill)*(.87+.27*grime);
    let leadColor=vec3f(.0041,.0037,.0033)*(.14+daylight)+color*.046;
    let rough=mix(.467,.147+.119*grime+.116*(1.-sill),glass);
    return pack(mix(leadColor,color*ash,glass),normal,rough,21.,.911);
}
