// One fragment shader, two resolutions. The smooth field is cheaper to sample from
// a small texture than to recompute for each refraction / diffusion tap.
function createLight(canvas) {
  const gl = canvas.getContext('webgl', {
    alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'default'
  })
  if (!gl) return null
  const vertex = `
    attribute vec2 position;
    varying vec2 uv;
    void main() {
      gl_Position = vec4(position,0.,1.);
      uv = vec2(position.x,-position.y) * .5 + .5;
    }`
  const fragment = `
    precision highp float;
    varying vec2 uv;
    uniform vec2 viewport;
    uniform vec3 copyBounds;
    uniform float time, surge;
    uniform vec4 objects[3];
    uniform vec3 source;
    uniform vec4 pointer;
    uniform vec3 tint;
    // A padded render target lets the diffusion kernel reach a little beyond the viewport.
    const float padding = .08;
    const float scale = 1. + padding * 2.;
    float soft(float x) { return 1./(1.+x*x); }
    float breath() { return sin(1.62*time); }
    uniform vec4 plates[4], bounds[3];
    uniform vec3 drops[18];
    uniform vec4 radii;
    uniform float pixel;
    uniform bool painting;
    uniform sampler2D field;
    // Tilt the expanding front on wide screens so the left mark sees it
    // first. In portrait the same wave travels down the column of marks.
    float pulse(vec2 pos) {
      vec2 delta = pos-source.xy;
      if (objects[1].z == 0.) {
        float distanceToMark = max(1.,length(objects[0].xy-source.xy));
        return soft(4.2*(mod(time-length(delta)/distanceToMark*1.8+2.8,5.6)-2.8));
      }
      vec2 span = objects[2].xy-objects[0].xy;
      bool stacked = span.y > span.x;
      vec2 ray = stacked ? delta/vec2(viewport.x,objects[2].y-source.y)
                         : delta/vec2(span.x*.5,objects[1].y-source.y);
      float reach = stacked ? length(ray*vec2(.52,1.))*2.94
                            : (length(ray*vec2(.43,1.))+.38*ray.x)*1.96;
      float design = stacked ? (pos.y-objects[1].y)/span.y : ray.x*.5;
      float delay = mod(time-reach+2.8,5.6)-2.8;
      return soft(delay*4.2)*(1.-.71*smoothstep(.02,.45,design));
    }
    float hash(vec2 p) {
      vec3 q = fract(p.xyx*vec3(.1031,.103,.0973));
      q += dot(q, q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    float noise(vec2 p) {
      vec2 f=fract(p), i=floor(p);
      f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                 mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y)-.5;
    }
    vec3 aurora(vec2 pos) {
      float t = time*.32;
      vec2 p = pos/viewport;
      vec2 delta = (pos-pointer.xy)/min(viewport.y,viewport.x);
      float d = length(delta);
      float pull = pointer.z*soft(5.1*d);
      float ring = pointer.w;
      float ripples = sin(55.*d-12.*ring) * soft((d-.21*ring)*9.) * max(0.,1.-ring*.48);
      p += delta*(.105*pull + .078*ripples);
      // Two moving noise domains bend the boundaries of the orange light on a clear field.
      vec2 q = p*vec2(2.65,2.4);
      vec2 warp = vec2(noise(q+vec2(.52*t,-.33*t)),noise(q.yx+vec2(4.+.32*t,t*.46)));
      vec2 w = vec2(noise(q*1.6+warp+vec2(t*.21,6.)),noise(q*1.85+warp-vec2(7.,t*.34)));
      p += warp*vec2(.115,.133) + w*vec2(.04,.054);
      float x = p.x, y = p.y;
      float side = x-.5;
      float wave = y + .064*sin(5.65*x+.7*t+.5) + .034*sin(10.*x-.53*t+3.*y);
      float horizon = wave-.60 + .095*cos(6.*x+1.35*y+t*.53);
      // Use a single light level for all the folds so overlapping waves
      // stay within the same cobalt / sky / mist palette.
      float sky = .07 + .11*smoothstep(-.12,.20,wave) - .14*smoothstep(.105,.42,wave);
      sky += .22*smoothstep(.275,.51,y+.085*warp.x) + .18*smoothstep(-.14,.14,horizon);
      sky += .22*smoothstep(.52,.85,wave) + .24*smoothstep(.685,1.,y+.06*sin(7.*x+t));
      // Wide folds and their scattered light merge towards the three rows.
      float sheet = y - .47 + 1.19*side*side + .087*sin(6.8*x+1.5+t*.64)
                    + .035*sin(x*11.+y*5.-t*.77);
      float second = y-.58 + .13*sin(x*6.+1.-t*.46)+.05*cos(12.*x+t*.88);
      float scatter = soft(sheet*10.)*.48 + soft((sheet+.029)*29.)*.29;
      float edge = smoothstep(.04,.45,abs(side)+.19*y)*smoothstep(.035,.21,y);
      sky += .46*scatter*(.12+.88*edge) + .12*edge*soft((sheet-.016)*53.);
      sky += .12*soft((second+.013)*21.) + .08*soft((second-.035)*56.);
      sky += .1*soft((horizon-.11)*18.);
      float plume = y-.615 + .145*sin(4.7*x-.5+t*.7)+.068*sin(11.*x+t+2.*y);
      sky += .1*soft(plume*26.);
      float arc = y-.53+.11*cos(5.4*x+t*.62)+.049*sin(11.*x-t*.88+2.*y)+.06*w.y;
      sky += .16*soft(arc*26.) + .06*soft((arc-.045)*51.) - .11*soft((arc+.083)*13.);
      float stream = .5+.5*cos((x-.5)*16.-3.5*warp.y+.9*sin(t+4.*x));
      sky += .1*stream*soft(7.*(y-.48)) - .10*soft((plume+.074)*14.);
      float pool = .5+.5*cos(13.*x+6.*y-1.3*t+warp.x*3.);
      sky += .12*pool*smoothstep(.49,.93,y) + .07*soft((wave-.79)*35.);
      sky += .13*pull + .06*ripples;
      // Uneven folds breathe independently over the slower bands.
      float fold = x+.048*sin(6.*y+1.24*t)+.028*sin(9.*y-2.1*t+4.*x)+.035*warp.x;
      float curtain = sin(21.*fold-1.7*t+1.3*sin(fold*9.+t*.9));
      float silk = .5+.5*cos(47.*fold+2.2*t+2.*curtain);
      float haze = soft(3.2*curtain)*(.58+.42*silk)+.26*silk*silk;
      float veil = smoothstep(.015,.28,y)*(1.-smoothstep(.44,.83,y));
      float shine = .72+.28*sin(time*.81+6.*x-1.7*y);
      float wing = smoothstep(.09,.42,abs(side));
      sky += .22*haze*shine*veil*(.24+.95*wing);
      sky += .11*soft((wave-.51+.047*sin(7.*x+t))*23.)*shine;
      float waveLight = pulse(pos);
      float halo = soft(1.4*length((pos-source.xy)/source.z));
      sky += .14*waveLight + .23*halo*(.9+.3*breath());
      for(int i=0;i<3;i++) {
        if (objects[i].z == 0.) continue;
        vec2 local = (pos-objects[i].xy)/objects[i].z;
        sky += .14*soft(length(local))*(tint[i]+waveLight);
      }
      // Keep the white navigation and copy legible even as a wave passes.
      // The fade follows the last line, including wrapped translations.
      float header = 1.-smoothstep(copyBounds.z,copyBounds.z+85.,pos.y);
      float text = (1.-smoothstep(copyBounds.x,copyBounds.x+.18*viewport.x,pos.x))
                  *(1.-smoothstep(copyBounds.y,copyBounds.y+.17*viewport.y,pos.y));
      float cover = max(text,header);
      // 12-20: clear white field; the signature orange gathers in the folds and
      // behind the glass, as light seen through frosted sheets.
      vec3 paper = vec3(.984,.984,.992);
      float glow = smoothstep(.40,1.,sky);
      float hot = smoothstep(.78,1.18,sky);
      vec3 c = mix(paper,vec3(1.,.9,.84),smoothstep(.16,.52,sky));
      c = mix(c,vec3(1.,.52,.22),.64*glow);
      c = mix(c,vec3(.95,.3,.08),.32*hot);
      c = mix(c,vec3(1.,.80,.55),.35*smoothstep(1.05,1.4,sky));
      return mix(c,paper,.82*cover);
    }
    vec3 lightAt(vec2 pos) {
      vec2 st = (pos/viewport+padding)/scale;
      return texture2D(field,vec2(st.x,1.-st.y)).rgb;
    }
    // Diffuse the field through a flat, translucent sheet. No rim or lens.
    vec3 diffuse(vec2 pos, float radius) {
      vec2 dx = vec2(.94,.34)*radius, dy = vec2(-dx.y,dx.x);
      return .2*(lightAt(pos)+lightAt(pos+dx)+lightAt(pos-dx)+lightAt(pos+dy)+lightAt(pos-dy));
    }
    vec3 glass(vec2 pos, vec4 plate, float radius, bool tag, vec3 base) {
      vec2 v = pos - plate.xy, halfSize = plate.zw*.5;
      float r = min(radius,min(halfSize.x,halfSize.y));
      vec2 q = abs(v) - halfSize + r;
      float depth = r - length(max(q,vec2(0.))) - min(max(q.x,q.y),0.);
      if (depth < -pixel) return base;
      // Clear frosted glass: the light behind reads through, a thin bright rim marks the edge.
      float haze = tag ? .5 : .2 + .08*v.y/halfSize.y;
      vec3 milk = mix(diffuse(pos,tag ? 12. : 26.),vec3(1.),haze);
      milk = mix(milk,vec3(1.),.75*(1.-smoothstep(0.,1.6*pixel,depth)));
      return mix(base,milk,smoothstep(-pixel*.58,pixel*.58,depth));
    }
    // A polar liquid surface. A nearby pointer pulls one lobe outwards,
    // and a wave from the point of contact travels across the refracted light.
    vec3 liquid(vec2 pos, vec3 base) {
      float t = time;
      vec2 p = (pos-source.xy)*2./source.z;
      vec2 cursor = (pointer.xy-source.xy)*2./source.z;
      float dist = length(cursor);
      float nearBy = pointer.z*(1.-smoothstep(.9,3.15,dist));
      vec2 aim = cursor/max(.25,dist);
      p -= .075*aim*nearBy+vec2(.035*cos(t*1.56),.039*sin(t*1.19));
      float a = atan(p.y,p.x+.00001);
      float pull = max(0.,dot(aim,p/max(.01,length(p))));
      float bulge = .068*sin(3.*a+t*1.34+.54)+.061*sin(2.*a-t*1.72)
                  +.03*cos(4.*a-t*.91+1.5)+.02*sin(5.*a+t*1.8);
      float rippleD = length(p-aim*min(.96,dist));
      float run = rippleD-1.8*pointer.w;
      float splash = sin(18.*run)*soft(3.4*run)*nearBy;
      float radius = .88+.052*breath()+.055*pulse(source.xy)+bulge*(1.+surge*.85)
                   +.17*nearBy*pull*pull*pull+.036*splash;
      float d = length(p)/radius;
      float aa = 1.22*pixel/source.z;
      float pool = soft(length((p-vec2(.03,.91))*vec2(1.7,9.)));
      base = mix(base,vec3(1.,.62,.36),.22*pool);
      if (d>1.+aa) return base;
      float z = sqrt(max(0.,1.-d*d));
      vec2 q = p + .047*splash*aim;
      vec2 glow = vec2(.51*cos(t*1.19-.8),.46*sin(t*1.19-.8));
      float lamp = soft(3.1*length(q-glow));
      float arc = length(q+.42*glow) - .28*z;
      float ripple = sin(14.*arc-t*3.2+.83*sin(a*2.)*d)*.045;
      float h = q.y+.19*sin(3.4*q.x-1.58*t+z*2.3)
               +.2*cos(q.x*2.2+z*4.3+t) + .14*q.x*sin(t)+ripple+.12*splash;
      vec3 c = lightAt(pos - q*source.z*(1.8*z+.4) + vec2(0.,source.z*h));
      c = mix(c,vec3(.86,.22,.04),.91);
      c = mix(c,vec3(1.,.52,.18),smoothstep(-.33,.21,h));
      c = mix(c,vec3(1.,.93,.84),smoothstep(.19,.79,h));
      c += vec3(.28,.24,.12)*soft((h-.11)*8.) + vec3(.18,.14,.08)*lamp + .15*splash;
      c = mix(c,base,.32*smoothstep(.78,1.,d));
      return mix(base,c,1.-smoothstep(1.-aa,1.+aa,d));
    }
    vec3 seven(vec2 pos, vec4 obj, int i, bool merging, vec3 base) {
      vec2 p = (pos-obj.xy)*88./obj.z + vec2(34.955,34.);
      float aa = pixel*52./obj.z;
      // Brand viewBox 69.91 x 68. Clip the union once so the shared
      // diagonal changes pigment without a translucent seam.
      vec2 joint = p-vec2(58.,0.);
      float split = dot(joint,normalize(vec2(18.,7.64)));
      float left = dot(joint,normalize(vec2(68.,28.86)));
      float shoulder = dot(joint,normalize(vec2(-18.,11.91)));
      float edge = dot(vec2(69.91,18.)-p,normalize(vec2(50.,21.22)));
      float top = min(min(p.x,p.y),18.-p.y);
      float stem = min(left,68.-p.y);
      float depth = min(min(shoulder,edge),max(top,stem));
      // The 7 keeps the brand's straight edges at all times. Incoming icons
      // fade into it as they arrive (home.js); they never bulge the outline.
      if (depth < -aa) return base;
      bool cad = obj.w > .5 && obj.w < 1.5;
      bool mint = i==2 || obj.w > 1.5;
      vec3 bar = cad ? vec3(91.,123.,255.) : (mint ? vec3(0.,214.,156.) : vec3(255.,129.,89.));
      vec3 leg = cad ? vec3(39.,71.,240.) : (mint ? vec3(0.,149.,113.) : vec3(242.,72.,29.));
      vec3 ink = mix(bar,leg,smoothstep(-aa,aa,split))/255.;
      vec3 milk = mix(mix(base,diffuse(pos,24.),.35),vec3(1.),.46);
      vec3 color = mix(milk,ink,(cad ? .86 : .76) - .055*pulse(pos));
      return mix(base,color,smoothstep(-aa,aa,depth));
    }
    void main() {
      if(painting) {
        gl_FragColor=vec4(aurora((uv*scale-padding)*viewport),1.);
        return;
      }
      vec2 pos = uv*viewport;
      vec3 color = lightAt(pos);
      for(int i=0;i<4;i++) {
        vec4 plate = plates[i];
        if(plate.z > 0. && all(lessThan(abs(pos-plate.xy),plate.zw*.5+pixel))) {
          color = glass(pos,plate,radii[i],i==3,color);
        }
      }
      if(all(lessThan(abs(pos-source.xy),vec2(.84*source.z)))) color = liquid(pos,color);
      for(int i=0;i<3;i++) {
        vec4 obj = objects[i];
        if (obj.z == 0.) continue;
        vec2 delta = pos-obj.xy;
        vec4 range = bounds[i];
        if (all(lessThan(abs(delta),vec2(.68*obj.z))) ||
           (all(greaterThan(delta,range.xy)) && all(lessThan(delta,range.zw)))) {
          color = seven(pos,obj,i,range.z>0.,color);
        }
      }
      float grain = fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
      color = mix(color,vec3(.984,.984,.992),smoothstep(.8,1.,uv.y));
      gl_FragColor = vec4(color + (grain-.5)*.009,1.);
    }`
  function compile(kind, code) {
    const shader = gl.createShader(kind)
    gl.shaderSource(shader, code)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
    return shader
  }
  const vs = compile(gl.VERTEX_SHADER,vertex)
  function program(source, names) {
    const id = gl.createProgram()
    gl.attachShader(id,vs)
    gl.attachShader(id,compile(gl.FRAGMENT_SHADER,source))
    gl.bindAttribLocation(id,0,'position')
    gl.linkProgram(id)
    if (!gl.getProgramParameter(id,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(id))
    const loc = { id }
    for (const name of ['viewport','copyBounds','time','painting','pointer','tint','source','surge','objects', ...names]) {
      loc[name] = gl.getUniformLocation(id,name)
    }
    return loc
  }
  const shader = program(fragment,['plates','drops','bounds','radii','pixel','field'])
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
  gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0)
  gl.enableVertexAttribArray(0)

  function texture(unit) {
    const tex = gl.createTexture()
    gl.activeTexture(unit)
    gl.bindTexture(gl.TEXTURE_2D,tex)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
    return tex
  }
  const fbo = gl.createFramebuffer()
  const field = texture(gl.TEXTURE0)
  gl.useProgram(shader.id)
  gl.uniform1i(shader.field,0)
  let w,h,fw,fh,dpr
  function resize(width,height) {
    w = width
    h = height
    dpr = Math.min(devicePixelRatio,1.5)
    canvas.width = Math.round(w*dpr)
    canvas.height = Math.round(h*dpr)
    fw = Math.ceil(w*.38)
    fh = Math.ceil(h*.38)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D,field)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,fw,fh,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
    gl.bindFramebuffer(gl.FRAMEBUFFER,fbo)
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,field,0)
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE) throw Error('Light field unavailable')
    gl.bindFramebuffer(gl.FRAMEBUFFER,null)
  }
  function draw({time,copyBounds,pointer,tint,plates,objects,radii,source,surge,drops,bounds}) {
    gl.uniform2f(shader.viewport,w,h)
    gl.uniform3fv(shader.copyBounds,copyBounds)
    gl.uniform1f(shader.time,time)
    gl.uniform1f(shader.surge,surge)
    gl.uniform4fv(shader.objects,objects)
    gl.uniform4fv(shader.pointer,pointer)
    gl.uniform3fv(shader.tint,tint)
    gl.uniform3fv(shader.source,source)
    gl.uniform4fv(shader.plates,plates)
    gl.uniform3fv(shader.drops,drops)
    gl.uniform4fv(shader.bounds,bounds)
    gl.uniform4fv(shader.radii,radii)
    gl.uniform1f(shader.pixel,1/dpr)
    // Never sample the texture currently attached to the framebuffer.
    gl.bindTexture(gl.TEXTURE_2D,null)
    gl.bindFramebuffer(gl.FRAMEBUFFER,fbo)
    gl.viewport(0,0,fw,fh)
    gl.uniform1i(shader.painting,1)
    gl.drawArrays(gl.TRIANGLES,0,3)
    gl.bindFramebuffer(gl.FRAMEBUFFER,null)
    gl.bindTexture(gl.TEXTURE_2D,field)
    gl.viewport(0,0,canvas.width,canvas.height)
    gl.uniform1i(shader.painting,0)
    gl.drawArrays(gl.TRIANGLES,0,3)
  }
  return { resize, draw }
}
