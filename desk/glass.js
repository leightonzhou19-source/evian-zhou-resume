// One small surface per hand. The alpha field joins fingers to the palm before shading.
const bones=[[0,1],[1,2],[2,3],[3,4],...[5,9,13,17].flatMap(n=>[[n,n+1],[n+1,n+2],[n+2,n+3]])];
const radii=[.345,.27,.188,.145,.122,.16,.126,.112,.103,.158,.132,.114,.104,.15,.122,.107,.096,.135,.106,.094,.084];
const vertex='attribute vec2 p; varying vec2 uv; void main(){gl_Position=vec4(p,0.,1.);uv=vec2(p.x,-p.y)*.5+.5;}';
const fragment=`precision mediump float;
varying vec2 uv;
uniform sampler2D field;
uniform vec2 stepUV;
uniform float grip;
float heightAt(vec2 p){return dot(texture2D(field,p).rgb,vec3(.46,.42,.12));}
void main(){
 vec3 fieldValue=texture2D(field,uv).rgb;
 float coverage=smoothstep(.34,.62,fieldValue.b);
 if(coverage<.01)discard;
 vec2 u=vec2(stepUV.x,0.),v=vec2(0.,stepUV.y);
 vec2 g=vec2(heightAt(uv-u)-heightAt(uv+u),heightAt(uv-v)-heightAt(uv+v));
 vec3 n=normalize(vec3(g*5.8,1.));
 vec3 refl=reflect(vec3(0.,0.,-1.),n);
 float edge=1.-n.z;
 float stripe=dot(refl.xy,vec2(.68,.73))+.22*(uv.y-uv.x);
 float light=exp(-pow(abs(stripe+.65)*5.,2.))*.72+exp(-pow(abs(stripe-.72)*10.,2.))*.55;
 float rim=1.-smoothstep(.5,.98,fieldValue.b);
 float shadow=smoothstep(.18,.58,edge);
 float glow=pow(max(0.,dot(n,normalize(vec3(-.34,-.44,.85)))),24.);
 vec3 base=mix(vec3(.65,.78,.86),vec3(1.,.73,.30),grip);
 vec3 col=mix(base,vec3(.22,.30,.40),shadow*.83);
 col=mix(col,vec3(1.,.986,.95),clamp(light+glow*.82+rim*.88,0.,1.));
 col+=.065*cos(vec3(0.,2.,4.)+stripe*4.+uv.x*5.);
 float a=coverage*clamp(.24+edge*.56+light*.46+glow*.42+rim*.62,0.,.96);
 gl_FragColor=vec4(min(col,1.)*a,a);
}`;
function renderer(canvas){
 const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,preserveDrawingBuffer:true});
 if(!gl)return null;
 const program=gl.createProgram();
 for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
  const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))return null;
  gl.attachShader(program,s);
 }
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
 gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 const p=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0);
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
 for(const d of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,d,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 const step=gl.getUniformLocation(program,'stepUV'),grip=gl.getUniformLocation(program,'grip');
 return (mask,closed)=>{
  gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,mask);
  gl.uniform2f(step,2/canvas.width,2/canvas.height);gl.uniform1f(grip,closed?1:0);
  gl.drawArrays(gl.TRIANGLES,0,3);
 };
}
export function makeHand(){
 const surface=document.createElement('canvas'),mask=document.createElement('canvas'),shape=document.createElement('canvas');
 const size=300;
 for(const el of [surface,mask,shape])el.width=el.height=size;
 const render=renderer(surface),el=render?surface:shape;
 el.className='glass-hand';el.hidden=true;el.setAttribute('aria-hidden','true');document.body.append(el);
 const ctx=shape.getContext('2d'),m=mask.getContext('2d');
 return {hide(){el.hidden=true},draw(points,closed){
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  const span=Math.max(18,Math.hypot(xs[5]-xs[17],ys[5]-ys[17]),Math.hypot(xs[9]-xs[0],ys[9]-ys[0])*.82);
  const side=Math.max(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys))+span*1.65;
  const x=(Math.min(...xs)+Math.max(...xs)-side)/2,y=(Math.min(...ys)+Math.max(...ys)-side)/2;
  const k=size/side;
  el.hidden=false;Object.assign(el.style,{width:side+'px',height:side+'px',transform:'translate3d('+x+'px,'+y+'px,0)'});
  ctx.clearRect(0,0,size,size);
  const pts=points.map(([a,b])=>[(a-x)*k,(b-y)*k]);
  ctx.fillStyle=render?'white':'#d5edfa';
  ctx.beginPath();for(const i of [0,1,2,5,9,13,17])ctx.lineTo(...pts[i]);ctx.closePath();ctx.fill();
  const circles=pts.map(([a,b],i)=>[a,b,radii[i]*span*k]);
  // Follow the wrist axis rather than ending the palm in a single point.
  const wrist=pts[0],axis=Math.atan2(wrist[1]-pts[9][1],wrist[0]-pts[9][0]);
  const unit=span*k;
  ctx.save();ctx.translate(...wrist);ctx.rotate(axis);
  ctx.beginPath();ctx.moveTo(-.22*unit,-.38*unit);
  ctx.bezierCurveTo(.16*unit,-.29*unit,.38*unit,-.36*unit,.42*unit,-.30*unit);
  ctx.quadraticCurveTo(.54*unit,0,.42*unit,.30*unit);
  ctx.bezierCurveTo(.38*unit,.36*unit,.16*unit,.29*unit,-.22*unit,.38*unit);ctx.fill();ctx.restore();
  for(const [a,b,r] of circles){ctx.beginPath();ctx.arc(a,b,r,0,Math.PI*2);ctx.fill()}
  for(const [i,j] of [...bones,[0,17],[5,9],[9,13],[13,17],[1,5]]){
   const [a,b,r]=circles[i],[u,v,s]=circles[j],t=Math.atan2(v-b,u-a),dx=Math.sin(t),dy=-Math.cos(t);
   ctx.beginPath();ctx.moveTo(a+r*dx,b+r*dy);ctx.lineTo(u+s*dx,v+s*dy);ctx.lineTo(u-s*dx,v-s*dy);ctx.lineTo(a-r*dx,b-r*dy);ctx.fill();
  }
  if(render){
   m.filter='none';m.fillStyle='#000';m.fillRect(0,0,size,size);
   m.globalCompositeOperation='lighter';
   for(const [color,blur] of [['#f00',8],['#0f0',17],['#00f',2.2]]){
    ctx.globalCompositeOperation='source-in';ctx.fillStyle=color;ctx.fillRect(0,0,size,size);
    ctx.globalCompositeOperation='source-over';m.filter='blur('+blur+'px)';m.drawImage(shape,0,0);
   }
   m.globalCompositeOperation='source-over';
   render(mask,closed);
  }else el.style.opacity='.45';
 }};
}
export function pointerPose(x,y,closed,scale){
 const pose=[[45,190],[5,164],[-29,140],[-52,114],[-66,91],[4,98],[0,54],[-1,23],[0,0],[36,91],[39,44],[42,11],[43,-14],[66,96],[74,55],[79,26],[82,4],[91,108],[106,78],[115,58],[121,41]];
 if(closed){
  pose.splice(1,4,[-3,150],[-41,98],[-37,44],[-11,12]);
  pose.splice(9,12,[39,94],[56,55],[53,79],[44,99],[70,106],[91,74],[81,99],[68,113],[91,123],[115,101],[106,127],[93,138]);
 }
 return pose.map(([a,b])=>[x+a*scale,y+b*scale]);
}
