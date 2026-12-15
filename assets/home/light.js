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
    uniform float time, surge;
    uniform vec4 objects[3];
    uniform vec3 source;
    uniform vec4 pointer;
    uniform vec3 tint;
    // A padded render target lets the lens reach a little beyond the viewport.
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
      // Two moving noise domains bend the boundaries between the warm pigments.
      vec2 q = p*vec2(2.65,2.4);
      vec2 warp = vec2(noise(q+vec2(.52*t,-.33*t)),noise(q.yx+vec2(4.+.32*t,t*.46)));
      vec2 w = vec2(noise(q*1.6+warp+vec2(t*.21,6.)),noise(q*1.85+warp-vec2(7.,t*.34)));
      p += warp*vec2(.115,.133) + w*vec2(.04,.054);
      float x = p.x, y = p.y;
      float side = x-.5;
      float wave = y + .064*sin(5.65*x+.7*t+.5) + .034*sin(10.*x-.53*t+3.*y);
      float horizon = wave-.60 + .095*cos(6.*x+1.35*y+t*.53);
      vec3 c = mix(vec3(.99,.36,.075),vec3(.97,.175,.11),smoothstep(-.12,.20,wave));
      c = mix(c,vec3(.83,.045,.285),smoothstep(.105,.42,wave));
      c = mix(c,vec3(.98,.122,.40),smoothstep(.275,.51,y+.085*warp.x));
      c = mix(c,vec3(1.,.42,.25),smoothstep(-.14,.14,horizon));
      c = mix(c,vec3(1.,.69,.225),smoothstep(.52,.85,wave));
      c = mix(c,vec3(1.,.904,.612),smoothstep(.685,1.,y+.06*sin(7.*x+t)));
      // Wide folds and their scattered light merge towards the three rows.
      float sheet = y - .47 + 1.19*side*side + .087*sin(6.8*x+1.5+t*.64)
                    + .035*sin(x*11.+y*5.-t*.77);
      float second = y-.58 + .13*sin(x*6.+1.-t*.46)+.05*cos(12.*x+t*.88);
      float scatter = soft(sheet*10.)*.48 + soft((sheet+.029)*29.)*.29;
      float edge = smoothstep(.04,.45,abs(side)+.19*y)*smoothstep(.035,.21,y);
      c = mix(c,vec3(1.,.69,.35),scatter*(.12+.88*edge));
      c += vec3(.068,.16,.15)*edge*soft((sheet-.016)*53.);
      c += vec3(.084,.13,.083)*soft((second+.013)*21.);
      c += vec3(.05,.095,.052)*soft((second-.035)*56.);
      c = mix(c,vec3(1.,.76,.39),.38*soft((horizon-.11)*18.));
      float plume = y-.615 + .145*sin(4.7*x-.5+t*.7)+.068*sin(11.*x+t+2.*y);
      c += vec3(.07,.11,.105)*soft(plume*26.);
      // A slow fan of transmitted light is strongest just above the glass.
      float arc = y-.53+.11*cos(5.4*x+t*.62)+.049*sin(11.*x-t*.88+2.*y)+.06*w.y;
      c += vec3(.11,.19,.13)*soft(arc*26.) + vec3(.04,.065,.03)*soft((arc-.045)*51.);
      c -= vec3(.025,.105,.065)*soft((arc+.083)*13.);
      float stream = .5+.5*cos((x-.5)*16.-3.5*warp.y+.9*sin(t+4.*x));
      c += vec3(.065,.12,.085)*stream*soft(7.*(y-.48));
      c -= vec3(.025,.078,.018)*soft((plume+.074)*14.);
      float pool = .5+.5*cos(13.*x+6.*y-1.3*t+warp.x*3.);
      c += vec3(.066,.159,.118)*pool*smoothstep(.49,.93,y);
      c += vec3(.05,.075,.07)*soft((wave-.79)*35.);
      c -= vec3(.067,.06,.031)*soft((y-.31)*7.)*(1.-edge);
      c += vec3(.09,.16,.11)*pull + vec3(.04,.055,.042)*ripples;
      float header = 1.-smoothstep(.04,.18,pos.y/viewport.y);
      c *= mix(vec3(1.),vec3(.81,.69,.74),header*smoothstep(.06,.31,abs(side)));
      // Uneven folds breathe independently over the slower bands.
      float fold = x+.048*sin(6.*y+1.24*t)+.028*sin(9.*y-2.1*t+4.*x)+.035*warp.x;
      float curtain = sin(21.*fold-1.7*t+1.3*sin(fold*9.+t*.9));
      float silk = .5+.5*cos(47.*fold+2.2*t+2.*curtain);
      float haze = soft(3.2*curtain)*(.58+.42*silk)+.26*silk*silk;
      float veil = smoothstep(.015,.28,y)*(1.-smoothstep(.44,.83,y));
      float shine = .72+.28*sin(time*.81+6.*x-1.7*y);
      float wing = smoothstep(.09,.42,abs(side));
      c += vec3(.12,.205,.118)*haze*shine*veil*(.24+.95*wing);
      c -= vec3(.014,.055,.015)*(1.-wing)*soft(9.*(y-.31));
      c += vec3(.052,.114,.042)*soft((wave-.51+.047*sin(7.*x+t))*23.)*shine;
      // One rising grain per sparse cell, fading at the edges.
      vec2 dust = pos/vec2(82.,95.) + vec2(.12*sin(t+y*9.),time*.135);
      vec2 cell = floor(dust);
      float seed = hash(cell);
      vec2 mote = fract(dust)-.17-.66*vec2(seed,hash(cell+7.));
      float star = soft(27.*length(mote))*(.5+.5*sin(time*.96+seed*73.));
      c += vec3(.22,.34,.24)*star*veil;
      float waveLight = pulse(pos);
      float halo = soft(1.4*length((pos-source.xy)/source.z));
      c += vec3(.1,.17,.12)*waveLight + vec3(.18,.24,.16)*halo*(.9+.3*breath());
      for(int i=0;i<3;i++) {
        if (objects[i].z == 0.) continue;
        vec2 local = (pos-objects[i].xy)/objects[i].z;
        c += vec3(.12,.22,.14)*soft(length(local))*(tint[i]+waveLight);
      }
      // Preserve contrast over bright waves behind the smaller page headings.
      if (objects[1].z == 0.) {
        vec2 page = pos/viewport;
        float mask = viewport.x > 800. ? (1.-smoothstep(.47,.65,page.x))*(1.-smoothstep(.60,.84,page.y))
                                     : 1.-smoothstep(.49,.70,page.y);
        float bright = smoothstep(.24,.8,c.g);
        c = mix(c,vec3(.47,.025,.15),mask*(.47+.24*bright));
      }
      return c;
    }
    vec3 lightAt(vec2 pos) {
      vec2 st = (pos/viewport+padding)/scale;
      return texture2D(field,vec2(st.x,1.-st.y)).rgb;
    }
    vec3 glass(vec2 pos, vec4 plate, float radius, bool tag, vec3 base) {
      vec2 v = pos - plate.xy, halfSize = plate.zw*.5;
      float r = min(radius,min(halfSize.x,halfSize.y));
      vec2 q = abs(v) - halfSize + r;
      vec2 corner = max(q,vec2(0.));
      float depth = r - (length(corner)+min(max(q.x,q.y),0.));
      if (depth < -pixel) return base;
      float n = smoothstep(-min(halfSize.x,halfSize.y)*.24,min(halfSize.x,halfSize.y)*.24,q.x-q.y);
      vec2 normal = sign(v) * vec2(n,1.-n);
      float thick = min(halfSize.x,halfSize.y);
      float rim = soft(max(depth,0.)/(thick*.14+4.));
      vec2 unit = v/halfSize;
      vec2 bend = mix(unit,normal,.48*rim);
      float drift = sin(pos.x*.026+time*.7)*cos(pos.y*.018-time*.36);
      vec2 at = pos - bend*thick*(.08+.35*rim) + vec2(drift,drift*.7)*rim*5.;
      float blur = min(thick*.12,16.)*(1.-.68*rim);
      vec2 sx = vec2(.94,.34)*blur, sy=vec2(-sx.y,sx.x);
      vec3 col = .2*(lightAt(at)+lightAt(at+sx)+lightAt(at-sx)+lightAt(at+sy)+lightAt(at-sy));
      float haze = .485+.086*unit.y + rim*.076 + .024*drift;
      float bloom = rim*(.06+.055*max(0.,-dot(bend,vec2(.65,.76))));
      if(tag) { haze=.59; bloom*=.65; }
      vec3 milk = mix(col,vec3(1.,.992,.969),haze) + bloom;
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
      base = mix(base,vec3(1.,.48,.14),.4*pool);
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
      c = mix(c,vec3(.94,.033,.19),.91);
      c = mix(c,vec3(1.,.48,.065),smoothstep(-.33,.21,h));
      c = mix(c,vec3(1.,.97,.63),smoothstep(.19,.79,h));
      c += vec3(.23,.58,.45)*soft((h-.11)*8.) + vec3(.1,.38,.36)*soft((h+.03)*35.);
      c += vec3(.17,.35,.26)*lamp + .2*splash + vec3(.085,.19,.24)*soft((h+.48)*12.);
      c += vec3(.18,.24,.29)*soft((sin(8.*arc-1.55*t)+.79)*7.)*d;
      // Soft overhead reflection, a narrow caustic at the foot and a clear lip.
      float sky = length((p+vec2(.25,.79+.08*sin(t)))*vec2(.84,1.4));
      c = mix(c,vec3(1.,.967,.955),.76*(1.-smoothstep(.1,.68,sky)));
      c += vec3(.93)*soft(13.*length((p+vec2(.37,.54)+.11*glow)*vec2(.56,1.)));
      c = mix(c,base,.34*smoothstep(.8,1.,d));
      c += vec3(.31,.39,.43)*soft(23.*(d-.825+.03*sin(4.*a+t)));
      c *= 1.-.34*soft(26.*(d-.93));
      c += vec3(.91)*soft((d-.979)*40.);
      return mix(base,c,1.-smoothstep(1.-aa,1.+aa,d));
    }
    float roundedMin(float a, float b) {
      float k = max(3.2-abs(a-b),0.);
      return min(a,b)-k*k/12.8;
    }
    // Signed distances inside the two original polygons in the 69.91 x 68
    // brand viewBox. Both surfaces meet on (58,0) - (50.36,18).
    vec2 folds(vec2 p) {
      float crease = dot(p-vec2(58.,0.),normalize(vec2(68.,28.86)));
      float top = roundedMin(roundedMin(p.x,-crease),min(p.y,18.-p.y));
      float shoulder = dot(p-vec2(58.,0.),normalize(vec2(-18.,11.91)));
      float edge = dot(vec2(69.91,18.)-p,normalize(vec2(50.,21.22)));
      float stem = roundedMin(min(crease,edge),min(shoulder,68.-p.y));
      return vec2(top,stem);
    }
    vec3 seven(vec2 pos, vec4 obj, int i, bool merging, float swell, vec3 base) {
      vec2 p = (pos-obj.xy)*88./obj.z + vec2(35.,34.);
      float t = time*.94+float(i)*1.87;
      p += vec2(.32*sin(t+p.y*.086),1.32*sin(t)+.26*cos(.093*p.x-t))*swell;
      float aa = pixel*52./obj.z;
      vec2 f = folds(p);
      float depth = max(f.x,f.y);
      float side = step(f.x,f.y);
      vec2 v = vec2(1.-side,side);
      vec2 n = vec2(dot(folds(p+vec2(.5,0.))-folds(p-vec2(.5,0.)),v),
                    dot(folds(p+vec2(0.,.5))-folds(p-vec2(0.,.5)),v));
      vec2 back = folds(p-vec2(1.7,4.));
      float body = max(back.x,back.y);
      float liquidPart = 0.;
      // Blend positive interior distances and their normals together so the
      // highlight follows the neck as the drop and the folded 7 become one.
      if (merging) {
        for (int j=0;j<6;j++) {
          vec3 drop = i==0 ? drops[j] : (i==1 ? drops[j+6] : drops[j+12]);
          if (drop.z<.01) continue;
          vec2 delta = drop.xy-p;
          float len = length(delta);
          float d = drop.z-len;
          float k = min(12.,drop.z*1.45);
          float blend = clamp(.5+.5*(d-depth)/k,0.,1.);
          depth = mix(depth,d,blend)+k*blend*(1.-blend);
          n = mix(n,delta/max(len,.01),blend);
          liquidPart = mix(liquidPart,1.,blend);
          body = max(body,drop.z-length(delta+vec2(.8,1.7)));
        }
      }
      int colorIndex = obj.w > .5 ? 1 : i;
      vec3 paint = colorIndex==0 ? vec3(.95,.20,.035) : (colorIndex==1 ? vec3(.04,.22,.98) : vec3(.01,.62,.43));
      vec3 sun = colorIndex==0 ? vec3(1.,.59,.16) : (colorIndex==1 ? vec3(.10,.85,1.) : vec3(.39,1.,.55));
      float shadow = soft(length((p-vec2(42.,74.))*vec2(.062,.27)));
      vec2 falloff = smoothstep(vec2(.48),vec2(.61),abs(pos-obj.xy)/obj.z);
      float shade = (.26*shadow+.12*soft(max(0.,-body)*.15))*(1.-max(falloff.x,falloff.y));
      float light = pulse(obj.xy);
      float glow = soft(length((p-vec2(42.,38.))*.037));
      base = mix(base,vec3(1.,.96,.72),glow*(.14+.56*light)*(1.-max(falloff.x,falloff.y)));
      base = mix(base,paint,shade);
      if (max(body,depth)<-aa) return base;
      vec3 edge = mix(paint*.75,sun,.2+.32*soft(body-2.4));
      edge += .45*soft(body*2.) + .32*soft((p.x+p.y*.3-56.)*.65);
      base = mix(base,edge,smoothstep(-aa,aa,body));
      if(depth < -aa) return base;
      float rim = soft(depth*.41);
      float bend = .5+.5*sin(.062*p.x+.1*p.y-1.3*t+2.3*rim);
      vec3 through = lightAt(pos+(n*rim*1.4+vec2(.1,bend-.7))*obj.z);
      vec3 color = mix(paint,sun,.22+.45*(1.-side)+.21*bend-.24*rim);
      color = mix(color,mix(paint,sun,.45+.4*n.y),liquidPart);
      color += light*(sun*.2+vec3(.2,.12,.07)*soft((p.y-31.)*.04));
      color = mix(color,mix(base,through,.52),.09+.14*bend);
      float caustic = p.y+.46*p.x+6.*sin(p.x*.074+t)-4.*rim;
      color += .25*sun*soft((caustic-18.)*.22) + .3*sun*soft((caustic-74.)*.37);
      color += vec3(.37,.4,.39)*soft((caustic-12.)*.16);
      color *= 1.-.21*soft((depth-2.6)*.98);
      float facing = dot(n,vec2(.57,.82));
      color += vec3(.98,.96,.9)*(.25+.65*max(0.,facing))*soft((depth-1.05)*1.85);
      color += vec3(.78)*soft(depth*3.)+.24*sun*soft((depth-4.)*.95);
      color += .4*soft((p.x-6.)*.41)*soft((p.y-3.)*.42);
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
          color = seven(pos,obj,i,range.z>0.,1.+tint[i],color);
        }
      }
      float grain = fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
      color = mix(color,vec3(1.,.963,.752),smoothstep(.92,1.,uv.y));
      gl_FragColor = vec4(color + (grain-.5)*.022,1.);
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
    for (const name of ['viewport','time','painting','pointer','tint','source','surge','objects', ...names]) {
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
  function draw({time,pointer,tint,plates,objects,radii,source,surge,drops,bounds}) {
    gl.uniform2f(shader.viewport,w,h)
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
