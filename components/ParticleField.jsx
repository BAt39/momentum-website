'use client';

import {useEffect, useRef} from 'react';

// A depth-distributed dust field. Each particle is a single point; the GPU
// computes its drift from time, so nothing in the field is layout-dependent.
const vertex = `
attribute vec4 aParticle;
attribute float aVariation;
attribute float aGroup;
attribute vec3 aMark;
uniform vec2 uSize;
uniform vec2 uPointer;
uniform vec4 uCard;
uniform float uPull;
uniform vec4 uMark;
uniform float uMarkProgress;
uniform float uTime;
uniform float uDpr;
varying vec3 vColour;
varying float vOpacity;
varying vec2 vShape;
varying vec2 vDirection;
varying float vPollen;
// Three airy, open curves. Their only geometry consists of drifting grains.
// A slow curl changes the silhouette while preserving one continuous field.
vec2 ribbon(float u, float group, float t){
  float phase=t*.115;
  float a=u*6.2831853;
  if(group<1.5){
    return vec2(.175+.125*cos(a+phase*.3)+.044*cos(a*2.4+phase),
      .43+.24*sin(a+.7)+.08*sin(2.0*a+.4+phase*.66));
  }
  if(group<2.5){
    return vec2(.815+.108*cos(a*1.13+.2+phase*.27)+.052*sin(a*2.7+phase*.7),
      .53+.235*sin(a*.86-.8)+.065*cos(a*2.1+phase));
  }
  return vec2(.31+.36*u+.024*sin(u*10.0+phase),
    .86+.065*sin(u*6.0+phase*.6)+.026*sin(u*13.0+phase*.4));
}
void main() {
  float depth = aParticle.z;
  float phase = aParticle.w * 6.2831853;
  float near = pow(depth, 1.8);
  float foreground = pow(depth, 9.0);
  // Airflow has a common direction and a slow spatial curl. Deeper grains
  // drift slowly, nearer dust motes pass through the light a little faster.
  float eddy = aParticle.x * 6.4 + aParticle.y * 4.1 + uTime * .15;
  vec2 current = vec2(5.5 + near*13.0, -3.4 - near*9.0);
  vec2 drift = vec2(sin(eddy), cos(eddy*.87)) * (5.0+near*19.0);
  drift += vec2(sin(uTime*.34+phase), cos(uTime*.28+phase)) * (1.8+near*6.0);
  vec2 position = aParticle.xy + (current*uTime + drift + uPointer*(4.0+near*19.0))/uSize;
  position = fract(position);
  // Extra micrograins stay almost imperceptible until the dust gathers.
  float seedOnly=step(3.5,aGroup);
  float group=mod(aGroup,4.0);
  float sculpted=step(.5,group);
  float shapeAlpha=1.0;
  if(sculpted>.5){
    float u=fract(aParticle.x+uTime*(.012+near*.004));
    vec2 center=ribbon(u,group,uTime);
    vec2 tangent=normalize((ribbon(u+.006,group,uTime)-ribbon(u-.006,group,uTime))*uSize);
    vec2 normal=vec2(-tangent.y,tangent.x);
    float gaussian=sqrt(-2.0*log(max(.005,aParticle.y)))*cos(phase);
    float width=(7.0+12.0*sin(u*3.1415927)+5.0*sin(u*12.0+uTime*.22)*sin(u*12.0+uTime*.22))*min(1.0,uSize.x/760.0);
    float flutter=sin(uTime*.3+phase+u*5.0)*(2.0+near*7.0);
    position=center+(normal*(gaussian*width+flutter)+tangent*(sin(phase)*5.0)+uPointer*(4.0+near*12.0))/uSize;
    shapeAlpha=smoothstep(0.0,.13,u)*(1.0-smoothstep(.87,1.0,u));
  }
  // The hover gathers nearby grains into a loose, irregular rim around the
  // card. Keep their original drift so exiting the card returns them gently.
  float pull=0.0;
  if(uPull>.001){
    vec2 delta=position*uSize-uCard.xy;
    vec2 halfSize=max(uCard.zw,vec2(1.0));
    vec2 q=delta/halfSize;
    float norm=pow(pow(abs(q.x),4.0)+pow(abs(q.y),4.0),.25);
    float distance=length(max(abs(delta)-halfSize,vec2(0.0)));
    float reach=clamp(max(halfSize.x,halfSize.y)*.95,180.0,380.0);
    float recruit=smoothstep(.15,.55,aVariation)*(1.0-.44*sculpted);
    pull=uPull*recruit*(1.0-smoothstep(8.0,reach,distance));
    float spread=.76+.30*fract(aParticle.w*23.71);
    vec2 rim=delta/max(.15,norm)*spread;
    vec2 tangent=normalize(vec2(-delta.y,delta.x)+vec2(.01));
    vec2 goal=uCard.xy+rim+tangent*(sin(phase+uTime*.68)*15.0);
    position=mix(position,goal/uSize,pull*.90);
  }
  // Every grain travels into the word. Stagger the arrival across the
  // letters, and bend each trajectory into a shared clockwise sweep.
  // The source is in the existing field; there is no second particle layer.
  float stagger=.14*aMark.x+.09*aParticle.w;
  float morph=smoothstep(.02+stagger,.73+stagger,uMarkProgress);
  if(morph>.001){
    vec2 source=position*uSize;
    vec2 destination=uMark.xy+aMark.xy*uMark.zw;
    // The mask provides the safe interior radius of each grain, so the
    // lettering keeps its silhouette while every particle continues flowing.
    float turn=phase+uTime*(.72+near*.66)+aMark.x*6.283;
    float breath=sin(uTime*.86+aMark.x*15.0);
    float scale=clamp(uMark.z/780.0,.48,1.3);
    vec2 eddy=vec2(cos(turn),sin(turn*.89+phase*.18)) * aMark.z*.48;
    vec2 strand=vec2(sin(uTime*.72+aMark.x*9.0)*.84,breath*1.25)*scale;
    // Sparse independent grains loosen the contour; the main body stays legible.
    float loose=step(.95,fract(aParticle.w*71.37));
    eddy+=loose*vec2(cos(turn*.43),sin(turn*.49))*scale*(4.5+near*8.0);
    destination+=(eddy+strand)*smoothstep(.66,1.0,morph);
    vec2 delta=destination-source;
    vec2 tangent=normalize(vec2(-delta.y,delta.x)+vec2(.01));
    float arc=sin(morph*3.1415927)*min(235.0,length(delta)*.36);
    vec2 sweep=tangent*arc*(.65+near*.5);
    float wave=sin(aMark.x*12.0+phase+uTime*.22)*sin(morph*3.1415927)*(11.0+near*18.0);
    position=(mix(source,destination,morph)+sweep+vec2(0.0,wave))/uSize;
  }
  gl_Position = vec4(position.x * 2.0 - 1.0, 1.0 - position.y * 2.0, 0.0, 1.0);
  float elongation = smoothstep(.65,1.0,aVariation);
  float grain = fract(aParticle.w*29.31);
  float flake = smoothstep(.78,.99,grain)*(1.0-elongation);
  // Most dust is 2–3px across, with a handful of slightly defocused foreground
  // grains. Short directional streaks signal motion rather than starlight.
  float diameter = (1.55 + near*2.65 + foreground*3.5 + elongation*2.1 + flake*.95) * (.78+grain*.42);
  // The halo is drawn in the same point primitive as its brighter centre.
  // Assign luminance independently from size so large grains can be dim too.
  float tint = fract(aParticle.w*11.37);
  float intensity=pow(fract(aParticle.w*47.83+aParticle.y*31.16),1.25);
  vec3 moss=vec3(.17,.43,.27);
  vec3 emerald=vec3(.25,.68,.43);
  vec3 jade=vec3(.46,.86,.61);
  vec3 mint=vec3(.80,.98,.79);
  vec3 teal=vec3(.27,.78,.70);
  vec3 amber=vec3(.83,.88,.47);
  vec3 shade=mix(moss,emerald,smoothstep(.03,.46,tint));
  shade=mix(shade,jade,smoothstep(.40,.82,tint));
  shade=mix(shade,mint,smoothstep(.88,1.0,tint)*.94);
  float hue=fract(aParticle.x*17.73+aParticle.y*8.13);
  shade=mix(shade,teal,smoothstep(.63,.80,hue)*(1.0-smoothstep(.88,.94,hue))*.90);
  shade=mix(shade,amber,smoothstep(.94,1.0,hue)*.82);
  float light=.89+.11*sin(uTime*.36+phase);
  float wordLight=.90+.10*sin(uTime*.69+aMark.x*11.0+phase*.3);
  float dustSize=diameter*(1.20+.40*intensity);
  float micro=clamp(uMark.z/570.0,.68,1.18);
  float wordSize=(1.15+near*.78+grain*.48+intensity*.36+flake*.35)*micro;
  dustSize=mix(dustSize,1.05+near*.45,seedOnly);
  gl_PointSize=mix(dustSize,wordSize,morph)*uDpr;
  vec3 dustColour=mix(shade,jade,.10*depth);
  vec3 wordColour=mix(shade,emerald,.07);
  wordColour=mix(wordColour,mint,.42*intensity);
  vColour=mix(dustColour,wordColour,morph);
  float dustOpacity=min(.99,(.38+near*.27-foreground*.15)*(.53+1.04*intensity)*light*mix(1.0,1.58,sculpted)*shapeAlpha*(1.0+pull*.22));
  dustOpacity*=mix(1.0,.045,seedOnly);
  float wordOpacity=(.58+.42*intensity)*wordLight;
  vOpacity=mix(dustOpacity,wordOpacity,morph);
  vShape=mix(vec2(mix(.96,.30,elongation)*(1.0-flake*.26),mix(22.0,8.5,foreground)*(.8+grain*.4)),vec2(mix(.93,.63,elongation),15.0+grain*7.0),morph);
  vPollen=morph;
  float angle=-.5+sin(phase)*.48+sin(eddy)*.24;
  vDirection=vec2(cos(angle),sin(angle));
}`;
const fragment = `
precision mediump float;
varying vec3 vColour;
varying float vOpacity;
varying vec2 vShape;
varying vec2 vDirection;
varying float vPollen;
void main(){
  vec2 p = gl_PointCoord-vec2(.5);
  vec2 q = vec2(dot(p,vDirection),dot(p,vec2(-vDirection.y,vDirection.x)));
  float radius = length(vec2(q.x,q.y/vShape.x));
  // A soft glow outside the diffuse core, with a fully transparent edge.
  // No extra render pass, postprocess bloom or flickering pinprick.
  float core=exp(-radius*radius*vShape.y);
  float halo=exp(-radius*radius*7.7)*.34;
  float alpha=mix((core*.68+halo)*(1.0-smoothstep(.32,.5,radius)),
    (core*.94+halo*.55)*(1.0-smoothstep(.38,.5,radius)),vPollen)*vOpacity;
  gl_FragColor = vec4(vColour*alpha, alpha);
}`;

function randomSource(seed = 4419) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
function particles(count, base=count) {
  const random = randomSource();
  const data = new Float32Array(count * 6);
  for (let i=0; i<data.length; i+=6){
    for(let n=0;n<5;n++)data[i+n]=random();
    const group=random();
    data[i+5]=(group<.50?0:group<.73?1:group<.96?2:3)+(i/6>=base?4:0);
  }
  return data;
}
// Rasterize the actual footer typography once, at its own layout size.
// The mask is sampled into particle destinations; there is no image overlay.
function markMask(element){
  if(!element)return null;
  const r=element.getBoundingClientRect(),style=getComputedStyle(element);
  const w=Math.ceil(r.width),h=Math.ceil(r.height);
  if(w<1||h<1)return null;
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  if(!ctx)return null;
  ctx.font=`${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  ctx.fillStyle='#fff';
  const word=element.textContent.trim(),spacing=parseFloat(style.letterSpacing)||0;
  const metrics=ctx.measureText(word);
  const ascent=metrics.fontBoundingBoxAscent||parseFloat(style.fontSize)*.80;
  const descent=metrics.fontBoundingBoxDescent||parseFloat(style.fontSize)*.20;
  const baseline=(h-ascent-descent)/2+ascent;
  const natural=metrics.width+word.length*spacing;
  ctx.scale(w/Math.max(1,natural),1);
  for(let i=0;i<word.length;i++){
    ctx.fillText(word[i],ctx.measureText(word.slice(0,i)).width+i*spacing,baseline);
  }
  const pixels=ctx.getImageData(0,0,w,h).data,filled=[],distance=new Uint16Array(w*h);
  for(let i=0;i<w*h;i++){
    if(pixels[i*4+3]>175){filled.push(i);distance[i]=1024;}
  }
  // Two passes measure distance to the nearest empty pixel. A mote near
  // a glyph edge can travel a little; a mote deep inside can swirl further.
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x;
    distance[i]=Math.min(distance[i],x?distance[i-1]+1:1,y?distance[i-w]+1:1);
  }
  for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){
    const i=y*w+x;
    distance[i]=Math.min(distance[i],x+1<w?distance[i+1]+1:1,y+1<h?distance[i+w]+1:1);
  }
  return filled.length?{w,h,filled,distance}:null;
}
function markTargets(count,mask){
  const result=new Float32Array(count*3),random=randomSource(17371);
  if(!mask)return result;
  const {w,h,filled,distance}=mask;
  // Sample the opaque glyph pixels across the whole mask, then shuffle the
  // assignment to original grains. This avoids holes and obvious bands.
  const picks=new Uint32Array(count);
  for(let i=0;i<count;i++)picks[i]=filled[Math.floor((i+random())/count*filled.length)];
  for(let i=count-1;i>0;i--){
    const j=Math.floor(random()*(i+1)),temp=picks[i];picks[i]=picks[j];picks[j]=temp;
  }
  for(let i=0;i<count;i++){
    const index=picks[i];
    result[i*3]=(index%w+.12+random()*.76)/w;
    result[i*3+1]=(Math.floor(index/w)+.12+random()*.76)/h;
    result[i*3+2]=Math.max(.35,Math.min(7,distance[index]*.45));
  }
  return result;
}
const smooth=(a,b,x)=>{const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u);};
const countFor = (w,h) => Math.min(7900, Math.max(860, Math.round(w*h/218)));
// The word is sampled at glyph density, not screen density. Compact letters
// get fine pollen too, rather than a handful of oversized points.
const wordCount=(w,h,mask)=>mask?Math.min(w<760?11500:26000,Math.max(countFor(w,h),Math.round(mask.filled.length*.84))):countFor(w,h);
function createShader(gl,type,source){
  const shader = gl.createShader(type);
  gl.shaderSource(shader,source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) {gl.deleteShader(shader); return null;}
  return shader;
}
function webGLRenderer(canvas) {
  const gl=canvas.getContext('webgl', {alpha:true, antialias:false, depth:false, stencil:false, premultipliedAlpha:true, powerPreference:'low-power'});
  if (!gl) return null;
  const vs=createShader(gl,gl.VERTEX_SHADER,vertex), fs=createShader(gl,gl.FRAGMENT_SHADER,fragment);
  if (!vs || !fs) return null;
  const program=gl.createProgram();
  gl.attachShader(program,vs); gl.attachShader(program,fs); gl.linkProgram(program);
  gl.deleteShader(vs); gl.deleteShader(fs);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) {gl.deleteProgram(program);return null;}
  gl.useProgram(program);
  const buffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  const particle=gl.getAttribLocation(program,'aParticle'), variation=gl.getAttribLocation(program,'aVariation'), group=gl.getAttribLocation(program,'aGroup');
  gl.enableVertexAttribArray(particle); gl.vertexAttribPointer(particle,4,gl.FLOAT,false,24,0);
  gl.enableVertexAttribArray(variation); gl.vertexAttribPointer(variation,1,gl.FLOAT,false,24,16);
  gl.enableVertexAttribArray(group); gl.vertexAttribPointer(group,1,gl.FLOAT,false,24,20);
  const size=gl.getUniformLocation(program,'uSize'), dprLocation=gl.getUniformLocation(program,'uDpr'), pointer=gl.getUniformLocation(program,'uPointer'), time=gl.getUniformLocation(program,'uTime');
  const card=gl.getUniformLocation(program,'uCard'), pull=gl.getUniformLocation(program,'uPull');
  const mark=gl.getUniformLocation(program,'uMark'), markProgress=gl.getUniformLocation(program,'uMarkProgress');
  const markBuffer=gl.createBuffer(),markAttrib=gl.getAttribLocation(program,'aMark');
  gl.bindBuffer(gl.ARRAY_BUFFER,markBuffer);
  gl.enableVertexAttribArray(markAttrib);gl.vertexAttribPointer(markAttrib,3,gl.FLOAT,false,0,0);
  let count=0,baseCount=0;
  gl.clearColor(0,0,0,0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  return {
    resize(w,h,dpr,mask){
      const base=countFor(w,h),next=wordCount(w,h,mask);
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      if (next!==count||base!==baseCount) {count=next;baseCount=base;gl.bufferData(gl.ARRAY_BUFFER,particles(count,base),gl.STATIC_DRAW);}
      gl.bindBuffer(gl.ARRAY_BUFFER,markBuffer);gl.bufferData(gl.ARRAY_BUFFER,markTargets(count,mask),gl.STATIC_DRAW);
      gl.viewport(0,0,canvas.width,canvas.height); gl.uniform2f(size,w,h); gl.uniform1f(dprLocation,dpr);
    },
    draw(t,x,y,cx,cy,hw,hh,amount,mx,my,mw,mh,progress){gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform1f(time,t);gl.uniform2f(pointer,x,y);gl.uniform4f(card,cx,cy,hw,hh);gl.uniform1f(pull,amount);gl.uniform4f(mark,mx,my,mw,mh);gl.uniform1f(markProgress,progress);gl.drawArrays(gl.POINTS,0,progress>.002?count:baseCount);},
    dispose(){gl.deleteBuffer(buffer);gl.deleteBuffer(markBuffer);gl.deleteProgram(program);},
    name:'webgl'
  };
}

// Software-only browsers still receive moving dust. Group the points into
// colour/size buckets and batch paths, rather than hundreds of fills.
function ribbonPoint(u,group,t){
  const phase=t*.115,a=u*Math.PI*2;
  if(group===1)return [.175+.125*Math.cos(a+phase*.3)+.044*Math.cos(a*2.4+phase),.43+.24*Math.sin(a+.7)+.08*Math.sin(2*a+.4+phase*.66)];
  if(group===2)return [.815+.108*Math.cos(a*1.13+.2+phase*.27)+.052*Math.sin(a*2.7+phase*.7),.53+.235*Math.sin(a*.86-.8)+.065*Math.cos(a*2.1+phase)];
  return [.31+.36*u+.024*Math.sin(u*10+phase),.86+.065*Math.sin(u*6+phase*.6)+.026*Math.sin(u*13+phase*.4)];
}
function canvasRenderer(canvas){
  const context=canvas.getContext('2d',{alpha:true});
  if(!context)return null;
  let w=1,h=1,dpr=1,data,targets;
  return {
    resize(width,height,ratio,mask){w=width;h=height;dpr=ratio;data=particles(Math.min(5200,wordCount(w,h,mask)),Math.min(2400,countFor(w,h)));targets=markTargets(data.length/6,mask);context.setTransform(dpr,0,0,dpr,0,0);},
    draw(t,x,y,cx,cy,hw,hh,amount,mx,my,mw,mh,progress){
      context.clearRect(0,0,w,h);
      for(let group=0;group<15;group++){
        const tint=group%5,v=Math.floor(group/5)/2;
        const hues=[[44,116,75],[66,176,112],[121,213,147],[59,179,156],[166,183,96]];
        const finalAmount=smooth(.15,.82,progress);
        const rgb=hues[tint].map((c,k)=>Math.min(255,Math.round(c+(k===1?24:29)*v+finalAmount*(k===1?10:4))));
        // Two soft passes give the outer haze and a dimmer dust core. Both
        // remain batched; no per-particle gradients or canvas state changes.
        for(let pass=0;pass<2;pass++){
          context.fillStyle=`rgba(${rgb.join(',')},${(pass===0?.10+.05*v:.18+.22*v)*(1-finalAmount)+(pass===0?.13+.08*v:.45+.35*v)*finalAmount})`;
          context.beginPath();
          for(let i=0;i<data.length;i+=6){
            const depth=data[i+2],hue=(data[i]*17.73+data[i+1]*8.13)%1;
            const tint=hue>.94?4:hue>.72?3:Math.floor((data[i+3]*11.37%1)*3);
            if(Math.min(2,Math.floor(depth*3))*5+tint!==group)continue;
            const near=Math.pow(depth,1.8),foreground=Math.pow(depth,9);
            const phase=data[i+3]*Math.PI*2,eddy=data[i]*6.4+data[i+1]*4.1+t*.15;
            let px=((data[i]*w + (5.5+near*13)*t + Math.sin(eddy)*(5+near*19)+Math.sin(t*.34+phase)*(1.8+near*6) + x*(4+near*19))%w+w)%w;
            let py=((data[i+1]*h - (3.4+near*9)*t + Math.cos(eddy*.87)*(5+near*19)+Math.cos(t*.28+phase)*(1.8+near*6)+y*(4+near*19))%h+h)%h;
            const extra=data[i+5]>=4,band=data[i+5]%4;
            if(extra&&data[i+3]>smooth(.04,.72,progress))continue;
            if(band){
              const u=(data[i]+t*(.012+near*.004))%1;
              // Fade endpoints in the low-cost fallback by dropping grains
              // nearest the outside of each open curve.
              if((u<.04||u>.96)&&progress<.01)continue;
              const [rx,ry]=ribbonPoint(u,band,t);
              const gaussian=Math.sqrt(-2*Math.log(Math.max(.005,data[i+1])))*Math.cos(phase);
              const width=(7.0+12.0*Math.sin(u*Math.PI))*Math.min(1,w/760);
              px=rx*w+gaussian*width+x*(4+near*15);
              py=ry*h+Math.sin(phase)*width+y*(4+near*15);
            }
            if(amount>.001){
              const dx=px-cx,dy=py-cy,halfW=Math.max(hw,1),halfH=Math.max(hh,1);
              const distance=Math.hypot(Math.max(0,Math.abs(dx)-halfW),Math.max(0,Math.abs(dy)-halfH));
              const reach=Math.min(380,Math.max(180,Math.max(halfW,halfH)*.95));
              if(distance<reach){
                const q=Math.min(1,Math.max(0,(distance-8)/(reach-8)));
                const recruit=Math.min(1,Math.max(0,(data[i+4]-.15)/.4));
                const power=amount*recruit*recruit*(3-2*recruit)*(band?.56:1)*(1-q*q*(3-2*q))*.9;
                const norm=Math.max(.15,Math.pow(Math.pow(dx/halfW,4)+Math.pow(dy/halfH,4),.25));
                const spread=.76+.30*(data[i+3]*23.71%1);
                const length=Math.max(.01,Math.hypot(dx,dy)),curl=Math.sin(phase+t*.68)*15;
                px+=(cx+dx/norm*spread-dy/length*curl-px)*power;
                py+=(cy+dy/norm*spread+dx/length*curl-py)*power;
              }
            }
            let morph=0;
            if(progress>.001){
              const j=i/2,stagger=.14*targets[j]+.09*data[i+3];
              morph=smooth(.02+stagger,.73+stagger,progress);
              const travel=smooth(.66,1,morph),turn=phase+t*(.72+near*.66)+targets[j]*Math.PI*2;
              const scale=Math.min(1.3,Math.max(.48,mw/780));
              const orbitX=(Math.cos(turn)*targets[j+2]*.48+Math.sin(t*.72+targets[j]*9)*.84*scale)*travel;
              const orbitY=(Math.sin(turn*.89+phase*.18)*targets[j+2]*.48+Math.sin(t*.86+targets[j]*15)*1.25*scale)*travel;
              const dx=mx+targets[j]*mw+orbitX-px,dy=my+targets[j+1]*mh+orbitY-py;
              const len=Math.max(.01,Math.hypot(dx,dy));
              const arc=Math.sin(morph*Math.PI)*Math.min(235,len*.36)*(.65+near*.5);
              const wave=Math.sin(targets[j]*12+phase+t*.22)*Math.sin(morph*Math.PI)*(11+near*18);
              px+=dx*morph-dy/len*arc;
              py+=dy*morph+dx/len*arc+wave;
            }
            const streak=Math.max(0,(data[i+4]-.65)/.35),grain=data[i+3]*29.31%1;
            const baseRadius=extra?.45:(.90+near*1.5+foreground*2.05+streak*1.1)*(.78+grain*.42);
            const pollenRadius=(.61+near*.36+grain*.31)*Math.min(1.16,Math.max(.72,mw/570));
            const radius=(baseRadius*(1-morph)+pollenRadius*morph)*(pass===0?1.29:.68);
            context.moveTo(px+radius,py);context.ellipse(px,py,radius,radius*(.96-streak*.66*(1-morph)),-.50+Math.sin(phase)*.48+Math.sin(eddy)*.24,0,Math.PI*2);
          }
          context.fill();
        }
      }
    },dispose(){},name:'canvas'
  };
}
function staticDust(){
  const data=particles(1500),circles=[];
  for(let i=0;i<data.length;i+=6){
    const near=data[i+2],band=data[i+5];let x=data[i]*1000,y=data[i+1]*700;
    if(band){
      const u=data[i];if(u<.04||u>.96)continue;
      const [rx,ry]=ribbonPoint(u,band,0),phase=data[i+3]*Math.PI*2;
      const spread=9+11*Math.sin(u*Math.PI);
      x=rx*1000+Math.sqrt(-2*Math.log(Math.max(.005,data[i+1])))*Math.cos(phase)*spread;
      y=ry*700+Math.sin(phase)*spread;
    }
    circles.push(`<ellipse cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" rx="${(.55+near*1.6).toFixed(2)}" ry="${(.45+near*.9).toFixed(2)}" fill="${['#36764b','#58c48a','#9ee4a7'][Math.floor((data[i+3]*11.37%1)*3)]}" opacity="${((.10+near*.15)*(band?1.35:1)).toFixed(2)}"/>`);
  }
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 700">${circles.join('')}</svg>`)}")`;
}

export default function ParticleField(){
  const fieldRef=useRef(null),canvasRef=useRef(null);
  useEffect(()=>{
    const field=fieldRef.current,canvas=canvasRef.current;
    if(!canvas||!field)return;
    const query=matchMedia('(prefers-reduced-motion: reduce)');
    let renderer=null;
    try{renderer=webGLRenderer(canvas);}catch{}
    if(!renderer)try{renderer=canvasRenderer(canvas);}catch{}
    if(!renderer){field.style.backgroundImage=staticDust();return;}
    canvas.dataset.renderer=renderer.name;
    let frame=0,lastDraw=0,lastTick=0,elapsed=0,px=0,py=0,tx=0,ty=0,w=1,h=1,lost=false;
    let hovered=null,amount=0,aimAmount=0,cx=0,cy=0,hw=1,hh=1;
    let cardX=0,cardY=0,cardW=1,cardH=1;
    const wordmark=document.querySelector('.footer-giant');
    let mask=null,markX=0,markY=0,markW=1,markH=1,markProgress=0,aimMark=0,markDirty=true;
    const interval=renderer.name==='webgl'?1000/60:1000/30;
    const stop=()=>{if(frame)cancelAnimationFrame(frame);frame=0;lastTick=lastDraw=0;};
    function measureMark(){
      if(!wordmark||!mask||query.matches){aimMark=0;return;}
      const r=wordmark.getBoundingClientRect();
      markX=r.left;markY=r.top;markW=r.width;markH=r.height;
      const start=h+r.height*.46;
      const end=r.top+scrollY-Math.max(0,document.documentElement.scrollHeight-h);
      aimMark=Math.max(0,Math.min(1,(start-r.top)/Math.max(1,start-end)));
    }
    function draw(){
      if(markDirty){markDirty=false;measureMark();}
      markProgress+=(aimMark-markProgress)*(renderer.name==='webgl'?.035:.069);
      if(Math.abs(markProgress-aimMark)<.002)markProgress=aimMark;
      renderer.draw(elapsed,px,py,cx,cy,hw,hh,amount,markX,markY,markW,markH,markProgress);
    }
    function tick(now){
      frame=0;
      if(document.hidden||query.matches||lost)return;
      if(!lastTick)lastTick=now;
      elapsed+=Math.min(.06,(now-lastTick)/1000);lastTick=now;
      if(!lastDraw||now-lastDraw>=interval-1){
        // Catch up to the exact 60fps phase, even on a 120Hz display.
        lastDraw=now-((now-lastDraw)%interval);
        px+=(tx-px)*.10;py+=(ty-py)*.10;
        amount+=(aimAmount-amount)*(aimAmount?.063:.045);
        if(amount<.001&&!aimAmount)amount=0;
        cx+=(cardX-cx)*.10;cy+=(cardY-cy)*.10;
        hw+=(cardW-hw)*.10;hh+=(cardH-hh)*.10;
        draw();
      }
      frame=requestAnimationFrame(tick);
    }
    function wake(){
      stop();
      if(document.hidden||lost)return;
      if(query.matches){px=py=tx=ty=amount=aimAmount=markProgress=aimMark=0;hovered=null;draw();return;}
      markDirty=true;
      frame=requestAnimationFrame(tick);
    }
    function resize(){
      if(lost)return;
      w=Math.max(1,field.clientWidth);h=Math.max(1,field.clientHeight);
      const dpr=Math.min(renderer.name==='webgl'?1.5:1.25,devicePixelRatio||1);
      const backingW=Math.round(w*dpr),backingH=Math.round(h*dpr);
      if(canvas.width!==backingW)canvas.width=backingW;
      if(canvas.height!==backingH)canvas.height=backingH;
      mask=markMask(wordmark);if(mask)wordmark?.classList.add('dust-wordmark');else wordmark?.classList.remove('dust-wordmark');
      markDirty=true;renderer.resize(w,h,dpr,mask);draw();
    }
    function clearCard(){hovered=null;aimAmount=0;}
    function scrolled(){clearCard();markDirty=true;}
    function point(e){
      if(query.matches||e.pointerType==='touch')return;
      tx=e.clientX/w*2-1;ty=e.clientY/h*2-1;
      const card=e.target.closest?.('.closing-features .essentials-list article');
      if(!card){clearCard();return;}
      if(card===hovered)return;
      hovered=card;
      const rect=card.getBoundingClientRect();
      cardX=rect.left+rect.width/2;cardY=rect.top+rect.height/2;
      cardW=rect.width/2;cardH=rect.height/2;
      if(amount<.02){cx=cardX;cy=cardY;hw=cardW;hh=cardH;}
      aimAmount=1;
    }
    function leave(){tx=ty=0;clearCard();}
    function contextLost(e){e.preventDefault();lost=true;stop();wordmark?.classList.remove('dust-wordmark');field.style.backgroundImage=staticDust();canvas.style.visibility='hidden';}
    function contextRestored(){
      try{renderer=webGLRenderer(canvas);}catch{renderer=null;}
      if(renderer){lost=false;field.style.backgroundImage='';canvas.style.visibility='';resize();wake();}
    }
    resize();wake();
    const observer=new ResizeObserver(resize);observer.observe(field);
    query.addEventListener('change',wake);document.addEventListener('visibilitychange',wake);
    window.addEventListener('pointermove',point,{passive:true});window.addEventListener('pointerleave',leave,{passive:true});window.addEventListener('scroll',scrolled,{passive:true});
    canvas.addEventListener('webglcontextlost',contextLost);canvas.addEventListener('webglcontextrestored',contextRestored);
    return()=>{stop();observer.disconnect();renderer?.dispose();query.removeEventListener('change',wake);document.removeEventListener('visibilitychange',wake);window.removeEventListener('pointermove',point);window.removeEventListener('pointerleave',leave);window.removeEventListener('scroll',scrolled);wordmark?.classList.remove('dust-wordmark');canvas.removeEventListener('webglcontextlost',contextLost);canvas.removeEventListener('webglcontextrestored',contextRestored);};
  },[]);
  return <div className="particle-field" ref={fieldRef} aria-hidden="true"><canvas ref={canvasRef}/></div>;
}
