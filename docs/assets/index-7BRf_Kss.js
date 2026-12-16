import{W as ga}from"./three-renderer-BMQIzC5W.js";import{c6 as va,P as jt,bR as xa,c7 as ba,c8 as Ma,c9 as Sa,C as V,an as Ye,av as qt,ak as ee,ca as x,af as ya,V as D,M as Lt,a as Ft,b as Ee,H as Pe,bx as Le,bC as wa,cb as Xt,bK as Mt,cc as Ta,cd as _a,ce as Ca,cf as Da,cg as Ea,ch as St,ci as Kt,cj as Pa,ck as Aa,cl as za,cm as La,g as E,bJ as Fa,al as Ra,cn as Rt,ap as Ua,co as Ba,cp as Na,d as Oa,aN as Ga,bY as Ia,bX as ka,bW as Ha,bV as Va,bU as Wa,bT as Qa,bS as ja,bs as qa,cq as Xa,D as Ka,cr as Ya}from"./three-core-B4o-qKD5.js";(function(){const e=document.createElement("link").relList;if(e&&e.supports&&e.supports("modulepreload"))return;for(const i of document.querySelectorAll('link[rel="modulepreload"]'))s(i);new MutationObserver(i=>{for(const o of i)if(o.type==="childList")for(const r of o.addedNodes)r.tagName==="LINK"&&r.rel==="modulepreload"&&s(r)}).observe(document,{childList:!0,subtree:!0});function a(i){const o={};return i.integrity&&(o.integrity=i.integrity),i.referrerPolicy&&(o.referrerPolicy=i.referrerPolicy),i.crossOrigin==="use-credentials"?o.credentials="include":i.crossOrigin==="anonymous"?o.credentials="omit":o.credentials="same-origin",o}function s(i){if(i.ep)return;i.ep=!0;const o=a(i);fetch(i.href,o)}})();const Yt={cream:"#F6D6B8",pink:"#F4A99B",coral:"#E58A7B",lilac:"#B9A3D6",blue:"#8FB5C9",green:"#A8C3A0",gold:"#F7D488",ivory:"#fff2d6",teal:"#55a9a8",berry:"#af5771"},$a=[["#ddbbdf","#ffdab5","#efb3bd","#c5b7de","#ffdfb3","#fff5ff","#eea2cb"],["#7965ae","#ffbc88","#bd809f","#a18ac7","#ffac56","#ecc4ff","#bc7fc0"],["#16204f","#596ba6","#303766","#515791","#89aaff","#92a0fc","#a869a9"]],w=new va,_=new jt(37,1,.2,205),ae=new ga({antialias:!0});document.body.append(ae.domElement);ae.shadowMap.enabled=!0;ae.shadowMap.type=xa;const se=new ba(16777215,1.85),pt=new Ma(16777215,16777215,2);se.position.set(-9,16,7);se.castShadow=!0;se.shadow.mapSize.set(1536,1536);Object.assign(se.shadow.camera,{left:-17,right:17,top:17,bottom:-17,far:55});se.shadow.normalBias=.035;se.shadow.intensity=.46;w.add(se,pt);w.fog=new Sa(0,39,78);const $t=$a.map(t=>t.map(e=>new V(e))),X=$t[0].map(t=>t.clone()),te={sky:{value:X[0]},haze:{value:X[1]},sea:{value:X[2]},ratio:{value:1},night:{value:0},time:{value:0}},yt=new Ye(new qt(2,2),new ee({uniforms:te,depthWrite:!1,vertexShader:"varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}",fragmentShader:`varying vec2 v;uniform vec3 sky,haze,sea;uniform float ratio,night,time;
float hash(vec2 p){return fract(sin(dot(p,vec2(13.51,45.21)))*43758.54);}
void main(){
 vec2 p=(v-vec2(.5+min(.254,.37/ratio),.74))*vec2(ratio,1.);
 float d=length(p);
 vec3 c=mix(haze,sky,smoothstep(.51,1.08,v.y));
 c=mix(sea,c,smoothstep(-.17,.56,v.y));
 vec3 sun=mix(vec3(1.,.88,.56),vec3(.8,.94,1.),night);
 c+=sun*(.34-.26*night)*exp(-d*6.);
 c=mix(c,sun*1.35,.82*(1.-smoothstep(.075,.076,d)));
 c+=.24*(1.-smoothstep(.0001,.001,abs(d-.09)));
 c+=.13*(1.-smoothstep(.0001,.001,abs(d-.119)));
 vec2 q=p*39.;float h=hash(floor(q));
 c+=night*step(.82,h)*(1.-smoothstep(.0,.06,length(fract(q)-.5)))*(.7+.3*sin(time+h*73.));
 vec2 ray=p+vec2(.45,.9)*fract(time*.08)*1.7-vec2(.18,.32);
 c+=night*exp(-abs(ray.x-.5*ray.y)*800.-abs(ray.y)*26.);
 c+=.045*max(0.,sin(35.*(p.x-p.y*.44)))*(1.-smoothstep(.0,.5,d))*step(p.y,0.);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`}));yt.frustumCulled=!1;yt.renderOrder=-100;w.add(yt);let Ae=0;function Ja(){return Ae=(Ae+1)%3,Ae}function Za(t,e){const a=1-Math.exp(-e*1.35);return X.forEach((s,i)=>s.lerp($t[Ae][i],a)),w.fog.color.copy(X[3]).lerp(X[1],.14),se.color.copy(X[4]),pt.color.copy(X[5]),pt.groundColor.copy(X[6]),te.ratio.value=_.aspect,te.time.value=t,te.night.value=x.lerp(te.night.value,+(Ae===2),a)}class $e extends Ye{constructor(e,a={}){super(e),this.isReflector=!0,this.type="Reflector",this.forceUpdate=!1,this.camera=new jt;const s=this,i=a.color!==void 0?new V(a.color):new V(8355711),o=a.textureWidth||512,r=a.textureHeight||512,n=a.clipBias||0,l=a.shader||$e.ReflectorShader,f=a.multisample!==void 0?a.multisample:4,c=new ya,g=new D,A=new D,h=new D,b=new Lt,C=new D(0,0,-1),U=new Ft,z=new D,ce=new D,ue=new Ft,Q=new Lt,M=this.camera,B=new Ee(o,r,{samples:f,type:Pe}),j=new ee({name:l.name!==void 0?l.name:"unspecified",uniforms:Le.clone(l.uniforms),fragmentShader:l.fragmentShader,vertexShader:l.vertexShader});j.uniforms.tDiffuse.value=B.texture,j.uniforms.color.value=i,j.uniforms.textureMatrix.value=Q,this.material=j,this.onBeforeRender=function(v,me,ye){if(A.setFromMatrixPosition(s.matrixWorld),h.setFromMatrixPosition(ye.matrixWorld),b.extractRotation(s.matrixWorld),g.set(0,0,1),g.applyMatrix4(b),z.subVectors(A,h),z.dot(g)>0===!0&&this.forceUpdate===!1)return;z.reflect(g).negate(),z.add(A),b.extractRotation(ye.matrixWorld),C.set(0,0,-1),C.applyMatrix4(b),C.add(h),ce.subVectors(A,C),ce.reflect(g).negate(),ce.add(A),M.position.copy(z),M.up.set(0,1,0),M.up.applyMatrix4(b),M.up.reflect(g),M.lookAt(ce),M.far=ye.far,M.updateMatrixWorld(),M.projectionMatrix.copy(ye.projectionMatrix),Q.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),Q.multiply(M.projectionMatrix),Q.multiply(M.matrixWorldInverse),Q.multiply(s.matrixWorld),c.setFromNormalAndCoplanarPoint(g,A),c.applyMatrix4(M.matrixWorldInverse),U.set(c.normal.x,c.normal.y,c.normal.z,c.constant);const G=M.projectionMatrix;ue.x=(Math.sign(U.x)+G.elements[8])/G.elements[0],ue.y=(Math.sign(U.y)+G.elements[9])/G.elements[5],ue.z=-1,ue.w=(1+G.elements[10])/G.elements[14],U.multiplyScalar(2/U.dot(ue)),G.elements[2]=U.x,G.elements[6]=U.y,G.elements[10]=U.z+1-n,G.elements[14]=U.w,s.visible=!1;const da=v.getRenderTarget(),pa=v.xr.enabled,ma=v.shadowMap.autoUpdate;v.xr.enabled=!1,v.shadowMap.autoUpdate=!1,v.setRenderTarget(B),v.state.buffers.depth.setMask(!0),v.autoClear===!1&&v.clear(),v.render(me,M),v.xr.enabled=pa,v.shadowMap.autoUpdate=ma,v.setRenderTarget(da);const zt=ye.viewport;zt!==void 0&&v.state.viewport(zt),s.visible=!0,this.forceUpdate=!1},this.getRenderTarget=function(){return B},this.dispose=function(){B.dispose(),s.material.dispose()}}}$e.ReflectorShader={name:"ReflectorShader",uniforms:{color:{value:null},tDiffuse:{value:null},textureMatrix:{value:null}},vertexShader:`
		uniform mat4 textureMatrix;
		varying vec4 vUv;

		#include <common>
		#include <logdepthbuf_pars_vertex>

		void main() {

			vUv = textureMatrix * vec4( position, 1.0 );

			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

			#include <logdepthbuf_vertex>

		}`,fragmentShader:`
		uniform vec3 color;
		uniform sampler2D tDiffuse;
		varying vec4 vUv;

		#include <logdepthbuf_pars_fragment>

		float blendOverlay( float base, float blend ) {

			return( base < 0.5 ? ( 2.0 * base * blend ) : ( 1.0 - 2.0 * ( 1.0 - base ) * ( 1.0 - blend ) ) );

		}

		vec3 blendOverlay( vec3 base, vec3 blend ) {

			return vec3( blendOverlay( base.r, blend.r ), blendOverlay( base.g, blend.g ), blendOverlay( base.b, blend.b ) );

		}

		void main() {

			#include <logdepthbuf_fragment>

			vec4 base = texture2DProj( tDiffuse, vUv );
			gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );

			#include <tonemapping_fragment>
			#include <colorspace_fragment>

		}`};const W=2*Math.PI,T=[],wt=[];function Jt(t,e,a,s,i){return t.add(e),e.position.set(a,s,i),e}const p=(t=w,e=0,a=0,s=0)=>Jt(t,new Ta,e,a,s),ei=new wa,ti=new Xt(1,24,16),nt={},lt={};function Ue(t,e,a,s,i,o){const r=a.isMaterial?a:lt[a]??(lt[a]=new Kt({color:Yt[a]||a})),n=Jt(t,new Ye(e,r),s,i,o);return n.castShadow=n.receiveShadow=!0,n}function u(t,e,a,s,i,o,r,n){const l=Ue(t,ei,e,a,s,i);return l.scale.set(o,r,n),l}function y(t,e,a,s,i,o){const r=Ue(t,ti,e,a,s,i);return r.scale.setScalar(o),r}function d(t,e,a,s,i,o,r,n=o,l=32){const f=l+"_"+n/o,c=Ue(t,nt[f]??(nt[f]=new _a(n/o,1,1,l)),e,a,s,i);return c.scale.set(o,r,o),c}function H(t,e,a,s,i,o,r){return Ue(t,new Ea(o,r,8,96),e,a,s,i)}function oe(t,e=1.65,a=1){return new Mt({color:new V(Yt[t]||t).multiplyScalar(e),transparent:a<1,opacity:a,depthWrite:a===1})}const P=oe("gold",2.2);function pe(t,e,a){const s=p(w,t,e,a);return wt.push({o:s,y:e}),s}function re(t,e,a,s,i){const o=p(t,e,a,s);d(o,"berry",0,i*.25,0,.045*i,i*.5),d(o,"teal",0,i*.68,0,i*.245,i,.015,12),d(o,"green",0,i*.94,0,i*.155,i*.58,0,12),T.push(r=>o.rotation.z=Math.sin(r*1.1+e)*.045)}function ne(t,e,a,s,i,o,r,n="cream",l=.34){const f=i/2-l,c=new Ca,g=o-f-l;return c.moveTo(-i/2,0),c.lineTo(-f,0),c.lineTo(-f,g),c.absarc(0,g,f,Math.PI,0,!0),c.lineTo(f,0),c.lineTo(i/2,0),c.lineTo(i/2,o),c.lineTo(-i/2,o),c.closePath(),Ue(t,new Da(c,{depth:r,bevelEnabled:!1}),n,e,a,s-r/2)}function Tt(t){for(const a of[...t.children])a.isGroup&&Tt(a);const e=new Map;for(const a of t.children){if(!a.isMesh||a.userData.dynamic)continue;const s=a.geometry.uuid+a.material.uuid;e.has(s)||e.set(s,[]),e.get(s).push(a)}for(const a of e.values())if(a.length>=3){const s=new St(a[0].geometry,a[0].material,a.length);s.castShadow=s.receiveShadow=!0,a.forEach((i,o)=>{i.updateMatrix(),s.setMatrixAt(o,i.matrix),t.remove(i)}),t.add(s)}}const N=p();N.rotation.y=.59;const S=x.seededRandom;S(42);const _t=oe("#fff1e5",1,.16);_t.fog=!1;for(let t=0;t<24;t++){const e=p(N,S()*116-58,S()*6-5,-29-S()*22);for(let a=0;a<5;a++)d(e,_t,a*1.9,S(),0,1+S()*2,.52+S()*.8);T.push((a,s)=>{e.position.x+=s*.23,e.position.x>59&&(e.position.x=-59)}),d(N,"lilac",(t%2?1:-1)*(35+S()*38),3+S()*6,-43-S()*20,.03,9+S()*11,4+S()*7,5)}for(const[t,[e,a,s,i]]of[[-20,1,-18,.71],[-12,4,-31,.62],[3,1,-32,.58],[22,-3,-17,.62],[31,3,-32,.5]].entries()){const o=p(N,e,a,s);o.scale.setScalar(i),d(o,"lilac",0,-3,0,.14,6,3.15,6),d(o,"cream",0,.06,0,3.2,.32,3.2,6),t%2?ne(o,0,0,0,3.6,5,1.2,"blue",.59):(d(o,"blue",0,2,0,1.36,4,1.36,10),d(o,"lilac",0,5.55,0,1.67,3.1,0,10),y(o,oe("gold"),0,7.3,0,.23)),re(o,-1.91,0,.85,2),T.push(r=>{o.position.y=a+.35*Math.sin(r*.37+e),o.rotation.y=.4+.12*Math.sin(r*.21+e)})}for(let t=0;t<26;t++){const e=S()*66-33,a=S()*19-13,s=-S()*26-11,i=S()*.38+.11,o=t%3?u(N,t%2?"blue":"lilac",e,a,s,i,i,i):y(N,"pink",e,a,s,i);o.userData.dynamic=!0,e>6&&e<20&&(o.position.x+=18),T.push(r=>{o.position.y=a+.48*Math.sin(r*.51+t),o.rotation.set(t+r*.09,r*.12,t)})}for(const t of[0,1]){const e=p(N,16+t*4,-1,-25-t*13),a=10+t*6,s=oe("ivory",1.3,t?.25:.57);H(e,s,0,0,0,a,.14),H(e,s,0,0,0,a+.52,.038);for(let i=0;i<8;i++)y(e,s,a*Math.sin(i*W/8),a*Math.cos(i*W/8),0,i%2?.17:.34);T.push(i=>{e.rotation.y=.35+.09*Math.sin(.19*i),e.rotation.z=i*.04})}const Y=p(N,0,0,19);ne(Y,-8.25,6,0,7,7,2,"coral",1.25);u(Y,"pink",-8.25,13,0,7.45,.49,2.28);re(Y,-5.8,13.25,0,1.46);for(let t=0;t<9;t++)u(Y,"lilac",7.6+t,9+Math.min(t,3)*.48,0,1,5,2);Y.traverse(t=>{t.isMesh&&(t.material=t.material.clone(),t.material.transparent=!0,t.castShadow=!1)});T.push((t,e,a,s)=>{const i=_.position.distanceTo({x:2,y:5,z:0}),o=Math.atan2(_.position.x-2,_.position.z),r=x.smoothstep(_.position.y/i,.48,.59)*x.smoothstep(s,32,37)*x.smoothstep(Math.cos(o-.59),.82,.99)*x.smoothstep(_.aspect,.78,1.25);Y.visible=r>.01,Y.traverse(n=>{n.isMesh&&(n.material.opacity=r)}),_t.color.copy(te.haze.value).multiplyScalar(1.42)});Tt(N);_.layers.enable(1);N.traverse(t=>{t.isMesh&&(t.layers.set(1),t.castShadow=!1,t.receiveShadow=!1)});const Zt=new Pa(Object.assign(document.createElement("canvas"),{width:64,height:64})),Ct=Zt.image.getContext("2d"),Je=Ct.createRadialGradient(32,32,0,32,32,32);Je.addColorStop(0,"#fffede");Je.addColorStop(.37,"#ffe3a788");Je.addColorStop(1,"#ffe3a700");Ct.fillStyle=Je;Ct.fillRect(0,0,64,64);const Ut=new Aa({map:Zt,transparent:!0,depthWrite:!1});for(let t=0;t<14;t++){const e=t%2?1:-1,a=new za(Ut);a.layers.set(1),Y.add(a),a.scale.setScalar(.19+.26*S()),T.push(s=>{const i=s*.24+t;a.position.set(e*(4+2*ai[t])+.6*Math.cos(i),12+Math.sin(i)*1.8,t%3),Ut.opacity=.8*Y.children[0].material.opacity})}const ai=Array.from({length:14},()=>S()),Ze=new $e(new qt(62,62),{textureWidth:384,textureHeight:384,multisample:0});Ze.rotation.x=-Math.PI/2;Ze.position.y=-4.35;const ie=Ze.material;ie.transparent=!0;ie.depthWrite=!1;ie.uniforms.clock=te.time;ie.uniforms.tint=te.sea;ie.vertexShader=`varying vec2 coord;
`+ie.vertexShader.replace("vUv =","coord=uv; vUv =");ie.fragmentShader=`varying vec2 coord;uniform float clock;uniform vec3 tint;
`+ie.fragmentShader.replace(/vec4 base =[^;]+;\s*gl_FragColor =[^;]+;/,`
 vec2 q=vUv.xy/vUv.w;
 float wave=sin(coord.y*550.+clock+sin(coord.x*80.))*.002+sin(coord.y*235.+clock*.7)*.003;
 vec3 reflection=texture2D(tDiffuse,q+vec2(wave,wave*.66)).rgb;
 gl_FragColor=vec4(mix(tint,reflection,.48)+wave*1.8,.66*(1.-smoothstep(.17,.47,length(coord-.5))));
`);w.add(Ze);const et=oe("#a15b71",1);function tt(t,e,a,s,i,o){const r=pe(t,e,a);u(r,o,0,-2.9,0,s-.42,5.2,i-.42);for(const[n,l,f,c]of[[-.65,.14,-.14,"coral"],[-.45,.16,0,"pink"],[-.27,.34,.14,"cream"],[-.055,.11,.18,"ivory"]])u(r,c,0,n,0,s+f,l,i+f);for(let n=0;n<5;n++){const l=1+Math.sin(n*5+t)*.9;u(r,n%2?"lilac":"pink",(n-2)*s*.16,-5.4-l/2,0,s*.15,l,i*.6)}return r}const K=tt(-2,2,2,6,6,"pink");for(let t=-2;t<=2;t++){const e=t*1.03;u(K,"berry",e,-3,2.8,.53,2.9,.05),d(K,"berry",e,-1.55,2.8,.266,.06).rotation.x=Math.PI/2,u(K,et,e,-2.7,2.84,.12,1.7,.04)}re(K,-2.4,0,2.3,2.25);re(K,-1.73,0,2.45,1.25);const le=tt(-10,2,2,4,4,"lilac");ne(le,0,0,-1.25,3.55,4.5,.74,"pink",.47);u(le,"ivory",0,4.5,-1.25,3.75,.22,1);H(le,P,0,2.56,-1.25,.66,.038);y(le,P,0,2.56,-1.25,.16);re(le,-1.52,0,.96,2.4);const at=pe(-6.5,2,2);ne(at,0,-1.88,0,3.05,1.7,1.33,"coral");u(at,"ivory",0,-.1,0,3.08,.2,1.55);for(let t=-4;t<=4;t++)u(at,"gold",t*.33,.006,0,.039,.018,1.52);const Fe=pe(-4,2,-2);d(Fe,"pink",0,-1,0,1.68,11);for(let t=0;t<16;t++){const e=t*W/16;d(Fe,"cream",1.69*Math.sin(e),1.3,1.69*Math.cos(e),.095,6.3)}const ea=[];for(let t=0;t<30;t++){const e=t*Math.PI/20,a=2.45*Math.sin(e),s=2.45*Math.cos(e),i=(t+1)/6,o=u(Fe,"cream",a,i-.28,s,1.57,.46,.53);o.rotation.y=e+Math.PI/2,u(Fe,"ivory",a,i-.04,s,1.61,.08,.52).rotation.y=o.rotation.y,ea.push([a-4,i+2,s-2])}const F=pe(-4,7,-2);for(const[t,e,a,s]of[[-.5,2,.32,"coral"],[-.29,2.18,.2,"gold"],[-.12,2.32,.24,"ivory"],[3,1.95,.3,"cream"],[3.24,2.09,.18,"coral"],[3.4,2.18,.14,"gold"]])d(F,s,0,t,0,e,a);u(F,"cream",-2.65,-.25,0,2.2,.5,2.3);d(F,"berry",0,1.38,0,1.13,2.8);for(let t=0;t<10;t++){const e=t*W/10,a=Math.sin(e),s=Math.cos(e);ne(F,a*1.68,0,s*1.68,1.1,3,.34,"cream",.12).rotation.y=e,u(F,et,a*1.12,1.42,s*1.12,.37,1.96,.05).rotation.y=e,d(F,"ivory",a*1.8,.12,s*1.8,.12,.24)}d(F,"teal",0,4.94,0,2.26,3.02,.14,20);for(let t=0;t<10;t++){const e=t*W/10,a=p(F);a.rotation.y=e,d(a,"gold",0,4.94,1.2,.026,3.7).rotation.x=-.612}d(F,"gold",0,6.63,0,.1,.74);y(F,P,0,7.22,0,.39);H(F,P,0,7.22,0,.79,.025).rotation.y=.59;const it=pe(1,2,4);ne(it,2,-3,0,4,3,1.65,"pink");for(let t=0;t<12;t++)u(it,"cream",(t+.5)/3,(t+1)/12,0,.337,(t+1)/6,1.78);for(let t=0;t<12;t++)u(it,"ivory",(t+.5)/3,(t+1)/6+.014,0,.336,.036,1.84);const Be=tt(7,4,4,4,4,"coral");re(Be,1.2,0,1,2.1);re(Be,.55,0,1.35,1.3);const Z=pe(9,4,.5);u(Z,"blue",0,-.83,0,2.24,1.36,3);u(Z,"ivory",0,-.1,0,2.4,.2,3);u(Z,"gold",0,-.43,0,2.3,.09,3.04);const Me=tt(7,4,-3,4,4,"lilac");for(let t=0;t<3;t++)ne(Me,-1.55+t*1.55,0,-1,1.56,3.7,.58,"cream",.16);u(Me,"ivory",0,3.76,-1,4.96,.22,.85);re(Me,1.52,0,.56,2.6);const ii=[4.9,4,-3],si=[19.04,25.74,25.48],[oi,ri,ni]=ii.map((t,e)=>t+(t-si[e])*.19),st=pe(oi,ri,ni);u(st,"pink",-2.5,-.34,0,5,.48,1.7);u(st,"ivory",-2.5,-.06,0,5,.12,1.75);d(st,"blue",-4,-3,0,.55,6);ne(st,-4,0,0,2,3,.62,"lilac");for(const t of[Be,le,Me]){for(let e=-2;e<=2;e++){const a=2.2+1.4*Math.cos(e*.88);u(t,"gold",e*.57,-.72-a/2,1.806,.035,a,.034),u(t,e?"cream":P,e*.57,-.72-a,1.82,.19,.19,.058).rotation.z=.785}for(let e=-1;e<=1;e++)u(t,"berry",1.802,-2.85,e*.81,.03,2.9,.37),u(t,et,1.83,-2.85,e*.81,.03,2.22,.09);d(t,"gold",0,-5.65,0,1.08,.23,1.5,4),y(t,P,0,-7.53,0,.128)}for(const[t,e]of[[1.27,.024],[1.1,.017],[.52,.022]])H(K,"gold",1.1,.021,.62,t,e).rotation.x=Math.PI/2;for(let t=0;t<8;t++){const e=t*W/8;u(K,"pink",1.1+Math.sin(e)*.87,.018,.62+Math.cos(e)*.87,.1,.024,.1).rotation.y=e+.785}for(const[t,e,a]of[[le,-1.16,1.2],[K,-1.62,2.25],[Be,1.37,.42],[Me,1.6,1]])for(let s=0;s<5;s++){const i=s*W/5;y(t,s%2?"green":"teal",e+.28*Math.sin(i),.16,a+.27*Math.cos(i),.28-s*.021)}for(const t of[K,Fe,F,it,Me,le,Be])Tt(t);const{clamp:ct,lerp:Ne}=x,fe=ae.domElement,I=new Map;let Ve=.59,We=.595,_e=37,mt=Ve,gt=We,Ce=_e,ut,he,we,ta=performance.now(),Oe=0;const ft=()=>ta=performance.now(),ht=()=>{const[t,e]=I.values();return Math.hypot(t.x-e.x,t.y-e.y)};function li({pick:t,hover:e,click:a,sound:s}){fe.onpointerdown=i=>{var o;ft(),s(),fe.setPointerCapture(i.pointerId),I.set(i.pointerId,i),ut=i,we=I.size>1,he=we?null:(o=t(i))==null?void 0:o.drag},fe.onpointermove=i=>{if(ft(),!I.has(i.pointerId)){e(t(i));return}const o=I.get(i.pointerId),r=I.size===2?ht():0;if(I.set(i.pointerId,i),r&&ht()>1){Ce=ct(Ce*r/Math.max(1,ht()),16,46);return}const n=i.x-o.x,l=i.y-o.y;if(Math.hypot(i.x-ut.x,i.y-ut.y)>4&&(we=!0),he){he(n-l);return}mt-=n*.005,gt=ct(gt+l*.004,.26,1.09)},fe.onpointerup=i=>{I.delete(i.pointerId),he?he(0,!0):we||a(t(i)),he=null},fe.onpointercancel=i=>{I.delete(i.pointerId),he=null,we=!0},fe.onpointerleave=()=>e(null),fe.onwheel=i=>{i.preventDefault(),ft(),Ce=ct(Ce+i.deltaY*.019,16,46)}}function ci(t,e,a){const s=1-Math.exp(-e*6);Oe=Ne(Oe,+(!I.size&&performance.now()-ta>8500),s*.32),mt+=Oe*e*.015,Ve=Ne(Ve,mt,s),We=Ne(We,gt,s),_e=Ne(_e,Ce,s);const i=(_e+a*14)*Math.max(1,Math.min(2.52,.94/_.aspect)),o=We+Oe*.012*Math.sin(t*.48),r=2*x.smoothstep(_.aspect,.52,1.1);return _.position.setFromSphericalCoords(i,Math.PI/2-o,Ve).add({x:r,y:5,z:0}),_.lookAt(r,5,0),_e}const vt=[!1,!1],aa=[],ui=(...t)=>new D(...t);function ot(t,e,a){const s={o:t,action:e,drag:a};return aa.push(s),s}const fi=new Mt({visible:!1});function R(t,e,a,s,i,o=t){const r={p:ui(...t),edges:[]};if(s&&(r.edges.push([s,i]),s.edges.push([r,i])),e){const n=u(p(),fi,...o,e,.1,a);n.castShadow=!1,ot(n,null).node=r}return r}const rt=R([-.9,2,2.62],4,4),ia=R([-4,2,2],2,5,rt),hi=R([-6.5,2,2],3,1.6,ia,0);R([-8.88,2,2.49],4,4,hi,0,[-10,2,2]);let O=R([-4,2,.44],0,0,ia);for(const t of ea)O=R(t,.91,.79,O);R([-6.7,7,-2],2.2,2.3,O);O=R([.9,2,4],1,2,rt);for(let t=1;t<=12;t++)O=R([1+(t-.5)/3,2+t/6,4],.34,1.8,O);O=R([7,4,4],4,4,O);O=R([6.26,4,.5],2.3,3,O,1);R([7.41,4,-2.05],4,4,O,1,[7,4,-3]);function di(t,e){const a=[[t,[]]],s=new Set([t]);for(const[i,o]of a){if(i===e)return o;for(const[r,n]of i.edges)!s.has(r)&&(n===void 0||vt[n])&&(s.add(r),a.push([r,[...o,r]]))}return null}const Dt=p();Dt.position.copy(rt.p);const L=p(Dt);d(L,"coral",0,.5,0,.39,.84,.165);d(L,"pink",0,.61,0,.42,.67,.15);y(L,"ivory",0,1.13,0,.328);for(const t of[-1,1])y(L,"#4d324f",t*.117,1.12,.299,.034),y(L,"berry",t*.145,.095,0,.102);d(L,P,0,1.34,0,.414,.076);d(L,"gold",0,1.59,0,.313,.47,.02);y(L,P,0,1.84,0,.072);L.rotation.y=.65;let qe=rt,k=[],q=0,Te=0;function pi(t){const e=di(k[0]||qe,t);return e?(k=k.length?[k[0],...e]:e,!0):!1}function mi(t){return[qe,...k].some(e=>e.edges.some(a=>a[1]===t)&&e.edges.length===2&&e.edges.every(a=>a[1]===t))}T.push((t,e)=>{Te=x.damp(Te,+!!k.length,8,e);const a=Math.abs(Math.sin(t*8))*Te;if(k.length){const i=k[0].p,o=qe.p;q=Math.min(1,q+e*(1+Te*1.85)/o.distanceTo(i));const r=k.length===1?q*(1+q-q*q):q;Dt.position.lerpVectors(o,i,r);const n=Math.atan2(i.x-o.x,i.z-o.z)-L.rotation.y;L.rotation.y+=Math.atan2(Math.sin(n),Math.cos(n))*(1-Math.exp(-e*11)),q===1&&(qe=k.shift(),q=0)}L.position.y=a*.12;const s=.024*Math.sin(t*2.4)+.1*a-.05*Te;L.scale.set(1-s*.45,1+s,1-s*.45)});const Bt=new La,Nt=new E;let ze=null,Et=!1;function gi(){Et=!0}function vi(t){var a;if(!Et)return;Nt.set(t.x/innerWidth*2-1,1-t.y/innerHeight*2),Bt.setFromCamera(Nt,_);const e=aa.map(s=>({item:s,hit:Bt.intersectObject(s.o,!0)[0]})).filter(s=>s.hit);return e.sort((s,i)=>+!!s.item.node-+!!i.item.node||s.hit.distance-i.hit.distance),(a=e[0])==null?void 0:a.item}function xi(t){ze=t,ae.domElement.style.cursor=t?"pointer":"grab"}const J=H(w,oe("gold",1.9,0),0,0,0,.41,.021);J.rotation.x=Math.PI/2;J.castShadow=!1;T.push((t,e)=>{const a=ze==null?void 0:ze.node;J.material.opacity=x.damp(J.material.opacity,a?.78:0,10,e),a&&(J.position.copy(a.p).y+=.09),J.visible=J.material.opacity>.01,J.scale.setScalar(1+.15*Math.sin(2*t))});const Qe=[];function dt(t,e=0){const a=p(w,t.x,t.y+.09,t.z),s=oe("gold",2,.85),i=H(a,s,0,0,0,1,.025);i.rotation.x=Math.PI/2;for(let o=0;o<e;o++)y(a,s,0,0,0,.044);Qe.push({o:a,mat:s,ring:i,age:0})}T.push((t,e)=>{for(let a=Qe.length-1;a>=0;a--){const s=Qe[a],i=s.age+=e*.65;s.ring.scale.setScalar(.1+1.54*(1-(1-i)**3)),s.mat.opacity=Math.max(0,1-i),s.o.children.forEach((o,r)=>{r&&o.position.set(Math.cos(r*4)*i*1.6,i*(r%6)*.6,Math.sin(r*4)*i*1.6)}),i>=1&&(w.remove(s.o),s.ring.geometry.dispose(),s.mat.dispose(),Qe.splice(a,1))}});function Ge(t,e,a){const s=ot(t,e,a),i=t.position.y;let o=0;const r=[];t.traverse(n=>{var l;(l=n.material)!=null&&l.emissive&&(n.material=n.material.clone(),r.push(n.material))}),T.push((n,l)=>{o=x.damp(o,+(ze===s),9,l),t.position.y=i+o*.14,r.forEach(f=>f.emissive.setRGB(.26*o,.13*o,.06*o))})}const Ie=t=>t<.5?4*t**3:1-(-2*t+2)**3/2;function bi(t,e){function a(h){dt(h.getWorldPosition(new D),22);for(let b=0;b<4;b++)e(b+1,b*.13)}li({sound:t,pick:vi,hover:xi,click(h){if(Et){if(!h){e(0);return}h.node?pi(h.node)?(dt(h.node.p),e(2)):(e(0),dt((h.node.p.x<0?s:Z).getWorldPosition(new D))):h.action()}}});const s=p(w,-4.38,2.96,2.96);s.rotation.y=.59;const i=p(s);d(s,"berry",0,-.53,0,.105,1.04),H(i,"berry",0,0,0,.64,.117),H(i,P,0,0,.1,.64,.042);for(let h=0;h<3;h++)u(i,"gold",0,0,0,.08,1.26,.1).rotation.z=h*W/6;y(i,P,0,0,.1,.2),y(i,"coral",0,.64,.22,.19);let o=[0,0],r=[0,0],n=0;function l(h){mi(h)||(vt[h]=!1,o[h]=1-o[h],a(h?Z:s))}Ge(s,()=>l(0),(h,b)=>{n+=h*.018,b&&(l(0),n=0)});const f=p(Z);u(f,"teal",0,.43,0,.93,.86,.93),u(f,P,0,.88,0,.68,.07,.68).rotation.y=.785;for(const h of[-1,1])u(f,"gold",0,.47,h*.47,.36,.36,.04).rotation.z=.785;Ge(f,()=>l(1)),ot(Z,()=>l(1)),T.push((h,b)=>{for(let C=0;C<2;C++)r[C]+=x.clamp(o[C]-r[C],-b*.68,b*.68),vt[C]=r[C]===1;i.rotation.z=x.damp(i.rotation.z,n+Ie(r[0])*Math.PI,10,b),at.rotation.y=(1-Ie(r[0]))*Math.PI/2,Z.position.x=9-2*Ie(r[1])});function c(h,b,C,U){const z=p(w,h,b,C),ce=[];z.scale.setScalar(U),d(z,"green",0,.4,0,.088,.8),d(z,"teal",0,.18,0,.54,.34,.36,10);const ue=y(z,P,0,.98,0,.26);for(let B=0;B<8;B++){const j=p(z,0,.68,0);j.rotation.y=B*W/8;const v=p(j,0,0,.18),me=y(v,B%2?"pink":"coral",0,.55,.16,1);me.scale.set(.26,.64,.18),me.rotation.x=-.18,ce.push(v)}let Q=!1,M=0;Ge(z,()=>{Q=!Q,a(z)}),T.push((B,j)=>{M=x.clamp(M+j*(Q?1:-1),0,2),ce.forEach((v,me)=>v.rotation.x=1.33*Ie(x.clamp(M-me*.125,0,1))),ue.position.y=1+M*.25+.05*Math.sin(B*2)})}c(6.3,4,-2.4,1.23),c(-7.23,7,-1.9,.77),c(-2.6,2,4.25,.53);const g=p(w,-10.6,2.88,1.96),A=u(g,P,0,0,0,.69,.69,.69);A.rotation.z=.785,H(g,"gold",0,0,0,.76,.033),T.push(h=>A.rotation.y=h*.66),Ge(g,()=>a(g))}let m,ge,ve,De=!1;const sa=[],Ot=[0,2,4,7,9,12,14,16];function oa(){if(m){m.state==="suspended"&&m.resume();return}m=new AudioContext,ge=m.createGain(),ge.gain.value=.32,ge.connect(m.destination),ve=m.createBiquadFilter(),ve.frequency.value=540,ve.connect(ge);const t=m.createGain();t.gain.value=0,t.gain.setTargetAtTime(1,m.currentTime,1.8),t.connect(ve);for(const[e,a]of[130.81,196,246.94*2**(2/12),329.63,440].entries()){const s=m.createOscillator(),i=m.createGain(),o=m.createOscillator(),r=m.createGain();s.frequency.value=a,i.gain.value=.032,o.frequency.value=.043+.018*e,r.gain.value=.02,o.connect(r).connect(i.gain),s.connect(i).connect(t),s.start(),o.start(),sa.push(s)}}function Mi(t){sa.forEach(e=>e.detune.setTargetAtTime(t?-1200:0,m.currentTime,1.2)),ve&&ve.frequency.setTargetAtTime(t?280:540,m.currentTime,1)}function Si(){return m?(De=!De,ge.gain.setTargetAtTime(De?0:.32,m.currentTime,.08),De):(oa(),!1)}function Xe(t,e=0){if(!m||De)return;const a=m.currentTime+e;for(const s of[1,2,3]){const i=m.createOscillator(),o=m.createGain();i.frequency.value=392*2**(Ot[t%Ot.length]/12)*s,o.gain.setValueAtTime(0,a),o.gain.linearRampToValueAtTime(.125/s**2,a+.024),o.gain.exponentialRampToValueAtTime(1e-5,a+2.9/s),i.connect(o).connect(ge),i.start(a),i.stop(a+3)}}const yi=["M3 12h2m3-5v10m4-14v18m4-14v10m3-5h2","M4 10v4h4l5 4V6l-5 4H4m13 0 5 5m0-5-5 5","M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0","M2 16h20M5 20h14M6 14a6 6 0 0 1 12 0M12 2v3M3 6l2 2m14 0 2-2","M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z"],Re=t=>'<svg width="23" height="23" viewBox="0 0 24 24"><path d="'+yi[t]+'"/></svg>';document.body.insertAdjacentHTML("beforeend",'<header>Dream <span>· 梦屿</span></header><footer><small>拖动旋转 · 滚轮缩放 · 点击探索</small><button aria-label="音效开关">'+Re(1)+'</button><button aria-label="切换昼夜">'+Re(2)+"</button></footer>");const[xe,Gt]=document.querySelectorAll("button");xe.onclick=()=>{xe.dataset.started="1",xe.innerHTML=Re(+Si())};function ra(){oa(),xe.dataset.started||(xe.dataset.started="1",xe.innerHTML=Re(0))}Gt.onclick=()=>{ra();const t=Ja();Mi(t===2),Xe(t+1),Gt.innerHTML=Re(2+t),document.body.classList.toggle("dark",t!==0)};const je={name:"CopyShader",uniforms:{tDiffuse:{value:null},opacity:{value:1}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform float opacity;

		uniform sampler2D tDiffuse;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );
			gl_FragColor = opacity * texel;


		}`};class Se{constructor(){this.isPass=!0,this.enabled=!0,this.needsSwap=!0,this.clear=!1,this.renderToScreen=!1}setSize(){}render(){console.error("THREE.Pass: .render() must be implemented in derived pass.")}dispose(){}}const wi=new Fa(-1,1,1,-1,0,1);class Ti extends Ra{constructor(){super(),this.setAttribute("position",new Rt([-1,3,0,-1,-1,0,3,-1,0],3)),this.setAttribute("uv",new Rt([0,2,0,0,2,0],2))}}const _i=new Ti;class Pt{constructor(e){this._mesh=new Ye(_i,e)}dispose(){this._mesh.geometry.dispose()}render(e){e.render(this._mesh,wi)}get material(){return this._mesh.material}set material(e){this._mesh.material=e}}class At extends Se{constructor(e,a="tDiffuse"){super(),this.textureID=a,this.uniforms=null,this.material=null,e instanceof ee?(this.uniforms=e.uniforms,this.material=e):e&&(this.uniforms=Le.clone(e.uniforms),this.material=new ee({name:e.name!==void 0?e.name:"unspecified",defines:Object.assign({},e.defines),uniforms:this.uniforms,vertexShader:e.vertexShader,fragmentShader:e.fragmentShader})),this._fsQuad=new Pt(this.material)}render(e,a,s){this.uniforms[this.textureID]&&(this.uniforms[this.textureID].value=s.texture),this._fsQuad.material=this.material,this.renderToScreen?(e.setRenderTarget(null),this._fsQuad.render(e)):(e.setRenderTarget(a),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this._fsQuad.render(e))}dispose(){this.material.dispose(),this._fsQuad.dispose()}}class It extends Se{constructor(e,a){super(),this.scene=e,this.camera=a,this.clear=!0,this.needsSwap=!1,this.inverse=!1}render(e,a,s){const i=e.getContext(),o=e.state;o.buffers.color.setMask(!1),o.buffers.depth.setMask(!1),o.buffers.color.setLocked(!0),o.buffers.depth.setLocked(!0);let r,n;this.inverse?(r=0,n=1):(r=1,n=0),o.buffers.stencil.setTest(!0),o.buffers.stencil.setOp(i.REPLACE,i.REPLACE,i.REPLACE),o.buffers.stencil.setFunc(i.ALWAYS,r,4294967295),o.buffers.stencil.setClear(n),o.buffers.stencil.setLocked(!0),e.setRenderTarget(s),this.clear&&e.clear(),e.render(this.scene,this.camera),e.setRenderTarget(a),this.clear&&e.clear(),e.render(this.scene,this.camera),o.buffers.color.setLocked(!1),o.buffers.depth.setLocked(!1),o.buffers.color.setMask(!0),o.buffers.depth.setMask(!0),o.buffers.stencil.setLocked(!1),o.buffers.stencil.setFunc(i.EQUAL,1,4294967295),o.buffers.stencil.setOp(i.KEEP,i.KEEP,i.KEEP),o.buffers.stencil.setLocked(!0)}}class Ci extends Se{constructor(){super(),this.needsSwap=!1}render(e){e.state.buffers.stencil.setLocked(!1),e.state.buffers.stencil.setTest(!1)}}class Di{constructor(e,a){if(this.renderer=e,this._pixelRatio=e.getPixelRatio(),a===void 0){const s=e.getSize(new E);this._width=s.width,this._height=s.height,a=new Ee(this._width*this._pixelRatio,this._height*this._pixelRatio,{type:Pe}),a.texture.name="EffectComposer.rt1"}else this._width=a.width,this._height=a.height;this.renderTarget1=a,this.renderTarget2=a.clone(),this.renderTarget2.texture.name="EffectComposer.rt2",this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2,this.renderToScreen=!0,this.passes=[],this.copyPass=new At(je),this.copyPass.material.blending=Ua,this.clock=new Ba}swapBuffers(){const e=this.readBuffer;this.readBuffer=this.writeBuffer,this.writeBuffer=e}addPass(e){this.passes.push(e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}insertPass(e,a){this.passes.splice(a,0,e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}removePass(e){const a=this.passes.indexOf(e);a!==-1&&this.passes.splice(a,1)}isLastEnabledPass(e){for(let a=e+1;a<this.passes.length;a++)if(this.passes[a].enabled)return!1;return!0}render(e){e===void 0&&(e=this.clock.getDelta());const a=this.renderer.getRenderTarget();let s=!1;for(let i=0,o=this.passes.length;i<o;i++){const r=this.passes[i];if(r.enabled!==!1){if(r.renderToScreen=this.renderToScreen&&this.isLastEnabledPass(i),r.render(this.renderer,this.writeBuffer,this.readBuffer,e,s),r.needsSwap){if(s){const n=this.renderer.getContext(),l=this.renderer.state.buffers.stencil;l.setFunc(n.NOTEQUAL,1,4294967295),this.copyPass.render(this.renderer,this.writeBuffer,this.readBuffer,e),l.setFunc(n.EQUAL,1,4294967295)}this.swapBuffers()}It!==void 0&&(r instanceof It?s=!0:r instanceof Ci&&(s=!1))}}this.renderer.setRenderTarget(a)}reset(e){if(e===void 0){const a=this.renderer.getSize(new E);this._pixelRatio=this.renderer.getPixelRatio(),this._width=a.width,this._height=a.height,e=this.renderTarget1.clone(),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.renderTarget1=e,this.renderTarget2=e.clone(),this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2}setSize(e,a){this._width=e,this._height=a;const s=this._width*this._pixelRatio,i=this._height*this._pixelRatio;this.renderTarget1.setSize(s,i),this.renderTarget2.setSize(s,i);for(let o=0;o<this.passes.length;o++)this.passes[o].setSize(s,i)}setPixelRatio(e){this._pixelRatio=e,this.setSize(this._width,this._height)}dispose(){this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.copyPass.dispose()}}class Ei extends Se{constructor(e,a,s=null,i=null,o=null){super(),this.scene=e,this.camera=a,this.overrideMaterial=s,this.clearColor=i,this.clearAlpha=o,this.clear=!0,this.clearDepth=!1,this.needsSwap=!1,this._oldClearColor=new V}render(e,a,s){const i=e.autoClear;e.autoClear=!1;let o,r;this.overrideMaterial!==null&&(r=this.scene.overrideMaterial,this.scene.overrideMaterial=this.overrideMaterial),this.clearColor!==null&&(e.getClearColor(this._oldClearColor),e.setClearColor(this.clearColor,e.getClearAlpha())),this.clearAlpha!==null&&(o=e.getClearAlpha(),e.setClearAlpha(this.clearAlpha)),this.clearDepth==!0&&e.clearDepth(),e.setRenderTarget(this.renderToScreen?null:s),this.clear===!0&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),e.render(this.scene,this.camera),this.clearColor!==null&&e.setClearColor(this._oldClearColor),this.clearAlpha!==null&&e.setClearAlpha(o),this.overrideMaterial!==null&&(this.scene.overrideMaterial=r),e.autoClear=i}}const ke={name:"OutputShader",uniforms:{tDiffuse:{value:null},toneMappingExposure:{value:1}},vertexShader:`
		precision highp float;

		uniform mat4 modelViewMatrix;
		uniform mat4 projectionMatrix;

		attribute vec3 position;
		attribute vec2 uv;

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		precision highp float;

		uniform sampler2D tDiffuse;

		#include <tonemapping_pars_fragment>
		#include <colorspace_pars_fragment>

		varying vec2 vUv;

		void main() {

			gl_FragColor = texture2D( tDiffuse, vUv );

			// tone mapping

			#ifdef LINEAR_TONE_MAPPING

				gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );

			#elif defined( REINHARD_TONE_MAPPING )

				gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );

			#elif defined( CINEON_TONE_MAPPING )

				gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );

			#elif defined( ACES_FILMIC_TONE_MAPPING )

				gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );

			#elif defined( AGX_TONE_MAPPING )

				gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );

			#elif defined( NEUTRAL_TONE_MAPPING )

				gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );

			#elif defined( CUSTOM_TONE_MAPPING )

				gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );

			#endif

			// color space

			#ifdef SRGB_TRANSFER

				gl_FragColor = sRGBTransferOETF( gl_FragColor );

			#endif

		}`};class Pi extends Se{constructor(){super(),this.uniforms=Le.clone(ke.uniforms),this.material=new Na({name:ke.name,uniforms:this.uniforms,vertexShader:ke.vertexShader,fragmentShader:ke.fragmentShader}),this._fsQuad=new Pt(this.material),this._outputColorSpace=null,this._toneMapping=null}render(e,a,s){this.uniforms.tDiffuse.value=s.texture,this.uniforms.toneMappingExposure.value=e.toneMappingExposure,(this._outputColorSpace!==e.outputColorSpace||this._toneMapping!==e.toneMapping)&&(this._outputColorSpace=e.outputColorSpace,this._toneMapping=e.toneMapping,this.material.defines={},Oa.getTransfer(this._outputColorSpace)===Ga&&(this.material.defines.SRGB_TRANSFER=""),this._toneMapping===Ia?this.material.defines.LINEAR_TONE_MAPPING="":this._toneMapping===ka?this.material.defines.REINHARD_TONE_MAPPING="":this._toneMapping===Ha?this.material.defines.CINEON_TONE_MAPPING="":this._toneMapping===Va?this.material.defines.ACES_FILMIC_TONE_MAPPING="":this._toneMapping===Wa?this.material.defines.AGX_TONE_MAPPING="":this._toneMapping===Qa?this.material.defines.NEUTRAL_TONE_MAPPING="":this._toneMapping===ja&&(this.material.defines.CUSTOM_TONE_MAPPING=""),this.material.needsUpdate=!0),this.renderToScreen===!0?(e.setRenderTarget(null),this._fsQuad.render(e)):(e.setRenderTarget(a),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this._fsQuad.render(e))}dispose(){this.material.dispose(),this._fsQuad.dispose()}}const Ai={uniforms:{tDiffuse:{value:null},luminosityThreshold:{value:1},smoothWidth:{value:1},defaultColor:{value:new V(0)},defaultOpacity:{value:0}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;

			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform sampler2D tDiffuse;
		uniform vec3 defaultColor;
		uniform float defaultOpacity;
		uniform float luminosityThreshold;
		uniform float smoothWidth;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );

			float v = luminance( texel.xyz );

			vec4 outputColor = vec4( defaultColor.rgb, defaultOpacity );

			float alpha = smoothstep( luminosityThreshold, luminosityThreshold + smoothWidth, v );

			gl_FragColor = mix( outputColor, texel, alpha );

		}`};class be extends Se{constructor(e,a=1,s,i){super(),this.strength=a,this.radius=s,this.threshold=i,this.resolution=e!==void 0?new E(e.x,e.y):new E(256,256),this.clearColor=new V(0,0,0),this.needsSwap=!1,this.renderTargetsHorizontal=[],this.renderTargetsVertical=[],this.nMips=5;let o=Math.round(this.resolution.x/2),r=Math.round(this.resolution.y/2);this.renderTargetBright=new Ee(o,r,{type:Pe}),this.renderTargetBright.texture.name="UnrealBloomPass.bright",this.renderTargetBright.texture.generateMipmaps=!1;for(let c=0;c<this.nMips;c++){const g=new Ee(o,r,{type:Pe});g.texture.name="UnrealBloomPass.h"+c,g.texture.generateMipmaps=!1,this.renderTargetsHorizontal.push(g);const A=new Ee(o,r,{type:Pe});A.texture.name="UnrealBloomPass.v"+c,A.texture.generateMipmaps=!1,this.renderTargetsVertical.push(A),o=Math.round(o/2),r=Math.round(r/2)}const n=Ai;this.highPassUniforms=Le.clone(n.uniforms),this.highPassUniforms.luminosityThreshold.value=i,this.highPassUniforms.smoothWidth.value=.01,this.materialHighPassFilter=new ee({uniforms:this.highPassUniforms,vertexShader:n.vertexShader,fragmentShader:n.fragmentShader}),this.separableBlurMaterials=[];const l=[3,5,7,9,11];o=Math.round(this.resolution.x/2),r=Math.round(this.resolution.y/2);for(let c=0;c<this.nMips;c++)this.separableBlurMaterials.push(this._getSeparableBlurMaterial(l[c])),this.separableBlurMaterials[c].uniforms.invSize.value=new E(1/o,1/r),o=Math.round(o/2),r=Math.round(r/2);this.compositeMaterial=this._getCompositeMaterial(this.nMips),this.compositeMaterial.uniforms.blurTexture1.value=this.renderTargetsVertical[0].texture,this.compositeMaterial.uniforms.blurTexture2.value=this.renderTargetsVertical[1].texture,this.compositeMaterial.uniforms.blurTexture3.value=this.renderTargetsVertical[2].texture,this.compositeMaterial.uniforms.blurTexture4.value=this.renderTargetsVertical[3].texture,this.compositeMaterial.uniforms.blurTexture5.value=this.renderTargetsVertical[4].texture,this.compositeMaterial.uniforms.bloomStrength.value=a,this.compositeMaterial.uniforms.bloomRadius.value=.1;const f=[1,.8,.6,.4,.2];this.compositeMaterial.uniforms.bloomFactors.value=f,this.bloomTintColors=[new D(1,1,1),new D(1,1,1),new D(1,1,1),new D(1,1,1),new D(1,1,1)],this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,this.copyUniforms=Le.clone(je.uniforms),this.blendMaterial=new ee({uniforms:this.copyUniforms,vertexShader:je.vertexShader,fragmentShader:je.fragmentShader,blending:qa,depthTest:!1,depthWrite:!1,transparent:!0}),this._oldClearColor=new V,this._oldClearAlpha=1,this._basic=new Mt,this._fsQuad=new Pt(null)}dispose(){for(let e=0;e<this.renderTargetsHorizontal.length;e++)this.renderTargetsHorizontal[e].dispose();for(let e=0;e<this.renderTargetsVertical.length;e++)this.renderTargetsVertical[e].dispose();this.renderTargetBright.dispose();for(let e=0;e<this.separableBlurMaterials.length;e++)this.separableBlurMaterials[e].dispose();this.compositeMaterial.dispose(),this.blendMaterial.dispose(),this._basic.dispose(),this._fsQuad.dispose()}setSize(e,a){let s=Math.round(e/2),i=Math.round(a/2);this.renderTargetBright.setSize(s,i);for(let o=0;o<this.nMips;o++)this.renderTargetsHorizontal[o].setSize(s,i),this.renderTargetsVertical[o].setSize(s,i),this.separableBlurMaterials[o].uniforms.invSize.value=new E(1/s,1/i),s=Math.round(s/2),i=Math.round(i/2)}render(e,a,s,i,o){e.getClearColor(this._oldClearColor),this._oldClearAlpha=e.getClearAlpha();const r=e.autoClear;e.autoClear=!1,e.setClearColor(this.clearColor,0),o&&e.state.buffers.stencil.setTest(!1),this.renderToScreen&&(this._fsQuad.material=this._basic,this._basic.map=s.texture,e.setRenderTarget(null),e.clear(),this._fsQuad.render(e)),this.highPassUniforms.tDiffuse.value=s.texture,this.highPassUniforms.luminosityThreshold.value=this.threshold,this._fsQuad.material=this.materialHighPassFilter,e.setRenderTarget(this.renderTargetBright),e.clear(),this._fsQuad.render(e);let n=this.renderTargetBright;for(let l=0;l<this.nMips;l++)this._fsQuad.material=this.separableBlurMaterials[l],this.separableBlurMaterials[l].uniforms.colorTexture.value=n.texture,this.separableBlurMaterials[l].uniforms.direction.value=be.BlurDirectionX,e.setRenderTarget(this.renderTargetsHorizontal[l]),e.clear(),this._fsQuad.render(e),this.separableBlurMaterials[l].uniforms.colorTexture.value=this.renderTargetsHorizontal[l].texture,this.separableBlurMaterials[l].uniforms.direction.value=be.BlurDirectionY,e.setRenderTarget(this.renderTargetsVertical[l]),e.clear(),this._fsQuad.render(e),n=this.renderTargetsVertical[l];this._fsQuad.material=this.compositeMaterial,this.compositeMaterial.uniforms.bloomStrength.value=this.strength,this.compositeMaterial.uniforms.bloomRadius.value=this.radius,this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,e.setRenderTarget(this.renderTargetsHorizontal[0]),e.clear(),this._fsQuad.render(e),this._fsQuad.material=this.blendMaterial,this.copyUniforms.tDiffuse.value=this.renderTargetsHorizontal[0].texture,o&&e.state.buffers.stencil.setTest(!0),this.renderToScreen?(e.setRenderTarget(null),this._fsQuad.render(e)):(e.setRenderTarget(s),this._fsQuad.render(e)),e.setClearColor(this._oldClearColor,this._oldClearAlpha),e.autoClear=r}_getSeparableBlurMaterial(e){const a=[];for(let s=0;s<e;s++)a.push(.39894*Math.exp(-.5*s*s/(e*e))/e);return new ee({defines:{KERNEL_RADIUS:e},uniforms:{colorTexture:{value:null},invSize:{value:new E(.5,.5)},direction:{value:new E(.5,.5)},gaussianCoefficients:{value:a}},vertexShader:`varying vec2 vUv;
				void main() {
					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
				}`,fragmentShader:`#include <common>
				varying vec2 vUv;
				uniform sampler2D colorTexture;
				uniform vec2 invSize;
				uniform vec2 direction;
				uniform float gaussianCoefficients[KERNEL_RADIUS];

				void main() {
					float weightSum = gaussianCoefficients[0];
					vec3 diffuseSum = texture2D( colorTexture, vUv ).rgb * weightSum;
					for( int i = 1; i < KERNEL_RADIUS; i ++ ) {
						float x = float(i);
						float w = gaussianCoefficients[i];
						vec2 uvOffset = direction * invSize * x;
						vec3 sample1 = texture2D( colorTexture, vUv + uvOffset ).rgb;
						vec3 sample2 = texture2D( colorTexture, vUv - uvOffset ).rgb;
						diffuseSum += (sample1 + sample2) * w;
						weightSum += 2.0 * w;
					}
					gl_FragColor = vec4(diffuseSum/weightSum, 1.0);
				}`})}_getCompositeMaterial(e){return new ee({defines:{NUM_MIPS:e},uniforms:{blurTexture1:{value:null},blurTexture2:{value:null},blurTexture3:{value:null},blurTexture4:{value:null},blurTexture5:{value:null},bloomStrength:{value:1},bloomFactors:{value:null},bloomTintColors:{value:null},bloomRadius:{value:0}},vertexShader:`varying vec2 vUv;
				void main() {
					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
				}`,fragmentShader:`varying vec2 vUv;
				uniform sampler2D blurTexture1;
				uniform sampler2D blurTexture2;
				uniform sampler2D blurTexture3;
				uniform sampler2D blurTexture4;
				uniform sampler2D blurTexture5;
				uniform float bloomStrength;
				uniform float bloomRadius;
				uniform float bloomFactors[NUM_MIPS];
				uniform vec3 bloomTintColors[NUM_MIPS];

				float lerpBloomFactor(const in float factor) {
					float mirrorFactor = 1.2 - factor;
					return mix(factor, mirrorFactor, bloomRadius);
				}

				void main() {
					gl_FragColor = bloomStrength * ( lerpBloomFactor(bloomFactors[0]) * vec4(bloomTintColors[0], 1.0) * texture2D(blurTexture1, vUv) +
						lerpBloomFactor(bloomFactors[1]) * vec4(bloomTintColors[1], 1.0) * texture2D(blurTexture2, vUv) +
						lerpBloomFactor(bloomFactors[2]) * vec4(bloomTintColors[2], 1.0) * texture2D(blurTexture3, vUv) +
						lerpBloomFactor(bloomFactors[3]) * vec4(bloomTintColors[3], 1.0) * texture2D(blurTexture4, vUv) +
						lerpBloomFactor(bloomFactors[4]) * vec4(bloomTintColors[4], 1.0) * texture2D(blurTexture5, vUv) );
				}`})}}be.BlurDirectionX=new E(1,0);be.BlurDirectionY=new E(0,1);const zi={name:"FXAAShader",uniforms:{tDiffuse:{value:null},resolution:{value:new E(1/1024,1/512)}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform sampler2D tDiffuse;
		uniform vec2 resolution;
		varying vec2 vUv;

		#define EDGE_STEP_COUNT 6
		#define EDGE_GUESS 8.0
		#define EDGE_STEPS 1.0, 1.5, 2.0, 2.0, 2.0, 4.0
		const float edgeSteps[EDGE_STEP_COUNT] = float[EDGE_STEP_COUNT]( EDGE_STEPS );

		float _ContrastThreshold = 0.0312;
		float _RelativeThreshold = 0.063;
		float _SubpixelBlending = 1.0;

		vec4 Sample( sampler2D  tex2D, vec2 uv ) {

			return texture( tex2D, uv );

		}

		float SampleLuminance( sampler2D tex2D, vec2 uv ) {

			return dot( Sample( tex2D, uv ).rgb, vec3( 0.3, 0.59, 0.11 ) );

		}

		float SampleLuminance( sampler2D tex2D, vec2 texSize, vec2 uv, float uOffset, float vOffset ) {

			uv += texSize * vec2(uOffset, vOffset);
			return SampleLuminance(tex2D, uv);

		}

		struct LuminanceData {

			float m, n, e, s, w;
			float ne, nw, se, sw;
			float highest, lowest, contrast;

		};

		LuminanceData SampleLuminanceNeighborhood( sampler2D tex2D, vec2 texSize, vec2 uv ) {

			LuminanceData l;
			l.m = SampleLuminance( tex2D, uv );
			l.n = SampleLuminance( tex2D, texSize, uv,  0.0,  1.0 );
			l.e = SampleLuminance( tex2D, texSize, uv,  1.0,  0.0 );
			l.s = SampleLuminance( tex2D, texSize, uv,  0.0, -1.0 );
			l.w = SampleLuminance( tex2D, texSize, uv, -1.0,  0.0 );

			l.ne = SampleLuminance( tex2D, texSize, uv,  1.0,  1.0 );
			l.nw = SampleLuminance( tex2D, texSize, uv, -1.0,  1.0 );
			l.se = SampleLuminance( tex2D, texSize, uv,  1.0, -1.0 );
			l.sw = SampleLuminance( tex2D, texSize, uv, -1.0, -1.0 );

			l.highest = max( max( max( max( l.n, l.e ), l.s ), l.w ), l.m );
			l.lowest = min( min( min( min( l.n, l.e ), l.s ), l.w ), l.m );
			l.contrast = l.highest - l.lowest;
			return l;

		}

		bool ShouldSkipPixel( LuminanceData l ) {

			float threshold = max( _ContrastThreshold, _RelativeThreshold * l.highest );
			return l.contrast < threshold;

		}

		float DeterminePixelBlendFactor( LuminanceData l ) {

			float f = 2.0 * ( l.n + l.e + l.s + l.w );
			f += l.ne + l.nw + l.se + l.sw;
			f *= 1.0 / 12.0;
			f = abs( f - l.m );
			f = clamp( f / l.contrast, 0.0, 1.0 );

			float blendFactor = smoothstep( 0.0, 1.0, f );
			return blendFactor * blendFactor * _SubpixelBlending;

		}

		struct EdgeData {

			bool isHorizontal;
			float pixelStep;
			float oppositeLuminance, gradient;

		};

		EdgeData DetermineEdge( vec2 texSize, LuminanceData l ) {

			EdgeData e;
			float horizontal =
				abs( l.n + l.s - 2.0 * l.m ) * 2.0 +
				abs( l.ne + l.se - 2.0 * l.e ) +
				abs( l.nw + l.sw - 2.0 * l.w );
			float vertical =
				abs( l.e + l.w - 2.0 * l.m ) * 2.0 +
				abs( l.ne + l.nw - 2.0 * l.n ) +
				abs( l.se + l.sw - 2.0 * l.s );
			e.isHorizontal = horizontal >= vertical;

			float pLuminance = e.isHorizontal ? l.n : l.e;
			float nLuminance = e.isHorizontal ? l.s : l.w;
			float pGradient = abs( pLuminance - l.m );
			float nGradient = abs( nLuminance - l.m );

			e.pixelStep = e.isHorizontal ? texSize.y : texSize.x;

			if (pGradient < nGradient) {

				e.pixelStep = -e.pixelStep;
				e.oppositeLuminance = nLuminance;
				e.gradient = nGradient;

			} else {

				e.oppositeLuminance = pLuminance;
				e.gradient = pGradient;

			}

			return e;

		}

		float DetermineEdgeBlendFactor( sampler2D  tex2D, vec2 texSize, LuminanceData l, EdgeData e, vec2 uv ) {

			vec2 uvEdge = uv;
			vec2 edgeStep;
			if (e.isHorizontal) {

				uvEdge.y += e.pixelStep * 0.5;
				edgeStep = vec2( texSize.x, 0.0 );

			} else {

				uvEdge.x += e.pixelStep * 0.5;
				edgeStep = vec2( 0.0, texSize.y );

			}

			float edgeLuminance = ( l.m + e.oppositeLuminance ) * 0.5;
			float gradientThreshold = e.gradient * 0.25;

			vec2 puv = uvEdge + edgeStep * edgeSteps[0];
			float pLuminanceDelta = SampleLuminance( tex2D, puv ) - edgeLuminance;
			bool pAtEnd = abs( pLuminanceDelta ) >= gradientThreshold;

			for ( int i = 1; i < EDGE_STEP_COUNT && !pAtEnd; i++ ) {

				puv += edgeStep * edgeSteps[i];
				pLuminanceDelta = SampleLuminance( tex2D, puv ) - edgeLuminance;
				pAtEnd = abs( pLuminanceDelta ) >= gradientThreshold;

			}

			if ( !pAtEnd ) {

				puv += edgeStep * EDGE_GUESS;

			}

			vec2 nuv = uvEdge - edgeStep * edgeSteps[0];
			float nLuminanceDelta = SampleLuminance( tex2D, nuv ) - edgeLuminance;
			bool nAtEnd = abs( nLuminanceDelta ) >= gradientThreshold;

			for ( int i = 1; i < EDGE_STEP_COUNT && !nAtEnd; i++ ) {

				nuv -= edgeStep * edgeSteps[i];
				nLuminanceDelta = SampleLuminance( tex2D, nuv ) - edgeLuminance;
				nAtEnd = abs( nLuminanceDelta ) >= gradientThreshold;

			}

			if ( !nAtEnd ) {

				nuv -= edgeStep * EDGE_GUESS;

			}

			float pDistance, nDistance;
			if ( e.isHorizontal ) {

				pDistance = puv.x - uv.x;
				nDistance = uv.x - nuv.x;

			} else {

				pDistance = puv.y - uv.y;
				nDistance = uv.y - nuv.y;

			}

			float shortestDistance;
			bool deltaSign;
			if ( pDistance <= nDistance ) {

				shortestDistance = pDistance;
				deltaSign = pLuminanceDelta >= 0.0;

			} else {

				shortestDistance = nDistance;
				deltaSign = nLuminanceDelta >= 0.0;

			}

			if ( deltaSign == ( l.m - edgeLuminance >= 0.0 ) ) {

				return 0.0;

			}

			return 0.5 - shortestDistance / ( pDistance + nDistance );

		}

		vec4 ApplyFXAA( sampler2D  tex2D, vec2 texSize, vec2 uv ) {

			LuminanceData luminance = SampleLuminanceNeighborhood( tex2D, texSize, uv );
			if ( ShouldSkipPixel( luminance ) ) {

				return Sample( tex2D, uv );

			}

			float pixelBlend = DeterminePixelBlendFactor( luminance );
			EdgeData edge = DetermineEdge( texSize, luminance );
			float edgeBlend = DetermineEdgeBlendFactor( tex2D, texSize, luminance, edge, uv );
			float finalBlend = max( pixelBlend, edgeBlend );

			if (edge.isHorizontal) {

				uv.y += edge.pixelStep * finalBlend;

			} else {

				uv.x += edge.pixelStep * finalBlend;

			}

			return Sample( tex2D, uv );

		}

		void main() {

			gl_FragColor = ApplyFXAA( tDiffuse, resolution.xy, vUv );

		}`},Ke=new Di(ae),na=new be(new E(512,320),.21,.47,1.03),la=new At(zi),ca=new At({uniforms:{tDiffuse:{value:null},px:{value:new E}},vertexShader:"varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",fragmentShader:`varying vec2 v;uniform sampler2D tDiffuse;uniform vec2 px;
 void main(){
 float edge=smoothstep(.26,.51,abs(v.x-.5))*(1.-smoothstep(.0,.32,v.y));
 vec2 d=px*1.55*edge;
 vec3 c=texture2D(tDiffuse,v).rgb*.4;
 c+=.15*(texture2D(tDiffuse,v+d).rgb+texture2D(tDiffuse,v-d).rgb+texture2D(tDiffuse,v+vec2(d.x,-d.y)).rgb+texture2D(tDiffuse,v+vec2(-d.x,d.y)).rgb);
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
 gl_FragColor=vec4(c*(1.-.13*dot(v-.5,v-.5))+.017*(grain-.5),1.);
 }`});for(const t of[new Ei(w,_),na,new Pi,la,ca])Ke.addPass(t);function ua(){const t=innerWidth,e=innerHeight,a=Math.min(2,devicePixelRatio,Math.sqrt(26e5/(t*e)));_.aspect=t/e,_.updateProjectionMatrix(),ae.setPixelRatio(a),ae.setSize(t,e),Ke.setPixelRatio(a),Ke.setSize(t,e),na.setSize(t*a*.5,e*a*.5);for(const s of[la.uniforms.resolution,ca.uniforms.px])s.value.set(1/(t*a),1/(e*a))}const He=x.seededRandom,xt=new St(new Xa,oe("gold",2,.82),185),bt=new St(new Xt(1,7,5),new Kt({color:16752274,side:Ka}),48);w.add(xt,bt);const de=new Ya;for(const t of[xt,bt]){t.frustumCulled=!1;const e=Array.from({length:t.count},()=>[He()*42-21,He()*23,He()*35-12,He()]);T.push(a=>{e.forEach(([s,i,o,r],n)=>{const l=(i+a*(.22+r*.38))%23;de.position.set(s+Math.sin(a*.5+n),l-5,o+Math.cos(n+a*.24)),de.rotation.set(r+a*.62,n+a*.55,n);const f=Math.min(1,l,23-l);t===bt?de.scale.set(.15*f,.026*f,.069*f):de.scale.setScalar((.029+.019*Math.cos(n+a*2))*f),n<15&&t===xt&&de.position.set(1+(n/15+a*.21)%1*4,1.1+.16*Math.sin(n+a*2),4.9),de.updateMatrix(),t.setMatrixAt(n,de.matrix)}),t.instanceMatrix.needsUpdate=!0})}function fa(t,e){const a=p();let s=0,i=e;for(let o=0;o<t;o++){const r=p(a,o*.58,o%2*.12,o%2*.38);y(r,"ivory",0,0,0,.15).scale.z=.26,u(r,"gold",0,.04,.26,.085,.07,.1);for(const n of[-1,1]){const l=p(r);y(l,"ivory",n*.29,0,0,.1).scale.set(.34,.041,.125),T.push(f=>l.rotation.z=n*(i?.76*Math.sin(f*7+o):-.32))}}e||ot(a,()=>{i=!0,Xe(4),Xe(6,.21)}),T.push((o,r)=>{if(e){const n=(o+6)%37;a.position.set(-22+n*3,9+Math.sin(o),17-n*1.6),a.rotation.y=2,a.visible=n<16}else{i&&(s+=r);const n=Math.sin(Math.PI*s/12);a.position.set(6+Math.sin(W*s/12)*5,4.21+6*n,5.3-7*n),s>12&&(s=0,i=!1)}})}fa(3,!1);fa(2,!0);bi(ra,Xe);ua();addEventListener("resize",ua);const $=document.querySelector("#load");$.textContent="梦屿 · 正在构建场景";const Li=w.children.filter(t=>t.isGroup&&!wt.some(e=>e.o===t)&&t!==N),Fi=new V("#a15b71"),Ri=new V(2,1.06,.32),kt=new Set;let Ht=0,Vt,Wt=!1,Qt=!1;function ha(t){var e;try{Vt??(Vt=t);const a=(t-Vt)/1e3,s=Math.max(0,Math.min(a-Ht,.067));Ht=a;const i=ci(a,s,(1-Math.min(1,a/5))**3),o=Za(a,s),r=_.position.distanceTo({x:2*x.smoothstep(_.aspect,.52,1.1),y:5,z:0});if(w.fog.near=r+1,w.fog.far=r+41,et.color.lerpColors(Fi,Ri,o),P.color.set("#F7D488").multiplyScalar(1.8+o+.14*Math.sin(a*1.5)),T.forEach(n=>{if(!kt.has(n))try{n(a,s,o,i)}catch(l){kt.add(n),console.error("[梦屿] 动画更新失败，已隔离该动画：",l)}}),!Wt){wt.forEach(({o:n,y:l},f)=>{const c=x.clamp((a-.48-.154*f)/2.62,0,1);n.position.y=l-22*(1-c)**3,n.visible=c>0});for(const n of Li){const l=(e=n.userData).baseScale??(e.baseScale=n.scale.x);n.scale.setScalar(x.smoothstep(a,3.1,4.5)*l)}a>=4.5&&(Wt=!0,gi())}Ke.render(s),Qt||(Qt=!0,$.textContent="梦屿 · 100%",$.style.opacity=0,setTimeout(()=>$.remove(),1800))}catch(a){console.error("[梦屿] 渲染循环发生错误：",a),$&&($.textContent="场景渲染遇到问题，请刷新页面或更换支持 WebGL 2 的浏览器",$.style.pointerEvents="auto",$.style.opacity=1)}finally{requestAnimationFrame(ha)}}requestAnimationFrame(ha);
