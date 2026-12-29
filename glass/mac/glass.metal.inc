#include <metal_stdlib>
using namespace metal;
struct Pane { float4 bounds, material, clip; };
struct Scene { float4 view,options; };
struct Colors { float3 base, key, accent; };
inline Colors colors(int i) {
    if(i==5) return {float3(.918,.914,.985),float3(.49,.19,.92),float3(.10,.81,.67)};
    if(i==1) return {float3(.085,.075,.112),float3(.59,.46,.72),float3(.61,.55,.72)};
    if(i==2 || i==4) return {float3(.055,.006,.021),float3(.65,.018,.15),float3(.90,.09,.135)};
    return {float3(.035,.029,.091),float3(.535,.18,.995),float3(.088,.962,.794)};
}
kernel void backdrop(texture2d<float,access::write> out [[texture(0)]],
                     constant Scene &s [[buffer(0)]],uint2 id [[thread_position_in_grid]]) {
    float2 uv=(float2(id)+.5)/float2(out.get_width(),out.get_height());
    float x=uv.x,y=uv.y,t=s.view.z;
    Colors c=colors(int(s.view.w));
    float purple=y-.42-.275*sin(x*5.85+.92+2.45*t);
    float green=y-.61-.225*cos(x*6.4+.25+3.75*t);
    float3 col=c.base+c.key*(.28*exp(-3.5*length(uv-float2(.22,.16))));
    float light=smoothstep(.0,.95,x);
    col+=c.key*(.42*exp(-abs(purple)*6.5)+.25*exp(-abs(purple)*65.))*(1.-smoothstep(-.004,.008,purple)*.87);
    col+=c.key*.11*exp(-abs(purple+.04)*48.);
    float glow=.21*exp(-abs(green)*6.)+.35*exp(-abs(green)*65.);
    col+=c.accent*glow*(.25+.75*light)*(.18+.82*smoothstep(-.004,.005,green));
    col+=c.accent*(.24*exp(-abs(green-.015)*370.)+.095*exp(-abs(green-.025)*420.));
    col+=c.accent*.10*exp(-4.*length(uv-float2(.88,.88)));
    col*=1.-.55*smoothstep(.31,.52,abs(y-.5));
    if(s.view.w==5.) {
        float u=y-.32-.14*sin(5.6*x+1.2), v=y-.84-.09*sin(8.*x-.8);
        float rose=exp(-3.*length(uv-float2(.14,0.)))+.56*exp(-4.*length(uv-float2(1.,.95)));
        float blue=exp(-3.*length(uv-float2(.85,.27)));
        float lilac=exp(-abs(u)*11.)*smoothstep(-.008,.012,u);
        float cyan=exp(-abs(v)*14.)*smoothstep(-.008,.012,v);
        float glint=.048*(exp(-abs(u)*90.)+exp(-abs(v)*110.));
        col=c.base+float3(.066,-.036,-.023)*rose+float3(-.074,-.017,.019)*blue
            +float3(-.037,-.055,0.)*lilac+float3(-.072,.015,0.)*cyan+glint;
    } else if(s.view.w>=3.) {
        float a=.46*exp(-5.*length(uv-float2(0.,.84)))+.14*exp(-5.*length(uv-float2(.43,.22)));
        float b=.62*exp(-7.*length(uv-float2(.96,0.)))+.15*exp(-5.*length(uv-float2(.9,1.)));
        float strength=s.view.w==4.0 ? 0.45 : 1.0;
        col=.85*(c.base+c.key*a+c.accent*b*strength);
    }
    if (s.options.w > .5) {
        float line=abs(fract(dot(uv,s.view.xy)/36.)-.5)*36.;
        col+=.27*(1.-smoothstep(.45,1.45,line));
    }
    out.write(float4(col,1.),id);
}
inline float dist(float2 p,float2 halfSize,float radius) {
    float2 q=abs(p)-halfSize+radius;
    return length(max(q,0.))+min(max(q.x,q.y),0.)-radius;
}
kernel void glass(texture2d<float,access::write> out [[texture(0)]],
                  texture2d<float> paper [[texture(1)]],texture2d<float> soft [[texture(2)]],
                  constant Scene &s [[buffer(0)]],device const Pane *panes [[buffer(1)]],
                  uint2 id [[thread_position_in_grid]]) {
    constexpr sampler smp(coord::normalized,filter::linear,address::clamp_to_edge);
    float2 px=s.view.xy/float2(out.get_width(),out.get_height());
    float2 pt=(float2(id)+.5)*px;
    float3 rgb=paper.sample(smp,pt/s.view.xy).rgb;
    Colors c=colors(int(s.view.w));
    for(int i=0;i<int(s.options.z);++i) {
        Pane l=panes[i];
        if(l.clip.z>0. && (any(pt<l.clip.xy) || any(pt>=l.clip.xy+l.clip.zw))) continue;
        float2 halfSize=l.bounds.zw*.5;
        float2 p=pt-l.bounds.xy-halfSize;
        if(any(abs(p)>halfSize+30.)) continue;
        float r=max(.1,min(l.material.x,min(halfSize.x,halfSize.y)));
        float opacity=saturate(l.material.z);
        int type=int(l.material.y);
        bool panel=type==1,primary=type==3,lit=type==7,field=type==4||lit,on=type==5;
        float d=dist(p,halfSize,r);
        bool pale=s.view.w==5.;
        float shadow=dist(p-float2(0.,pale?(panel?5.:2.):(panel?9.:4.)),halfSize,r);
        rgb*=1.-(pale?float3(.056,.056,.021):float3(.34))*opacity*exp(-max(shadow,0.)/(panel?9.:5.));
        if(d>px.x) continue;
        float2 local=p/halfSize;
        float depth=max(-d,0.);
        float2 q=abs(p)-halfSize+r;
        float2 n=sign(p)*normalize(max(q,0.)+.0001);
        float span=min(20.,r*.91);
        float z=saturate(depth/span);
        float slope=(1.-z)*.996;
        float cosI=sqrt(1.-slope*slope);
        float sinT=slope/1.49;
        float turn=slope*sqrt(1.-sinT*sinT)-cosI*sinT;
        float2 offset=n*span*(2.45+cosI)*turn;
        float2 uv=(pt-offset)/s.view.xy;
        float3 clear=paper.sample(smp,uv).rgb;
        if(z<1.) {
            clear.r=paper.sample(smp,uv-offset*.035/s.view.xy).r;
            clear.b=paper.sample(smp,uv+offset*.035/s.view.xy).b;
        }
        float3 under=clear;
        if(s.options.x>.5) under=mix(clear,soft.sample(smp,uv).rgb,.94*smoothstep(.09,.88,z));
        float side=smoothstep(-.45,.82,dot(local,float2(.48,.52)));
        float3 tint=on?c.accent:(primary?c.key:mix(c.base,c.key,field?.075:.12));
        float3 rim=panel?mix(c.key,c.accent,side):mix(tint,float3(1),.55);
        float3 body=mix(under,tint,on?.82:(primary?.70:(field?.49:.42)));
        float shoulder=pow(abs(dot(local,float2(.53,.47))),2.);
        float spec=pow(abs(dot(n,float2(.60,.80))),18.);
        float key=saturate(.08+.72*shoulder+.68*spec);
        float bevel=exp(-depth/3.1);
        float line=1.-smoothstep(.48,1.32,depth);
        body+=rim*(.08+.18*key)*bevel;
        body+=rim*(panel?.17:.08)*shoulder*exp(-depth/(panel?36.:9.));
        body+=float3(.046,.045,.053)*(1.-local.y)*.46;
        body*=1.-.13*exp(-abs(depth-1.7)*2.);
        body=mix(body,mix(rim,float3(1.),.38+.45*spec),(.28+.65*key)*line);
        if(lit) {
            // White grazing light on the bevel, with the glass hue intact at center.
            float top=saturate(.5-.5*local.y);
            float shine=exp(-depth/4.)*(.10+.36*top+.22*shoulder);
            body=mix(body*1.32,float3(1.),saturate(shine+.35*line));
        }
        if(pale) {
            body=mix(under,float3(1.),panel?.28:.44);
            if(primary||on) body=mix(under,tint,.92+.06*local.y);
            else {
                if(lit) body=mix(body,c.key,.085);
                body=mix(body,mix(c.key,c.accent,side),.055*shoulder*exp(-depth/4.));
            }
            float edge=(.08+.18*key)*bevel+(panel?.17:.08)*shoulder*exp(-depth/(panel?36.:9.));
            body=mix(body,hue,exp(-depth/4.)*(.23+.11*local.y)+.09*shoulder*exp(-depth/18.));
            body=mix(body,float3(1.),saturate(edge*.48+(.55+.32*key)*line));
        }
        if(type==6) body=mix(rgb,body,.58);
        if(s.options.y>.5) body=mix(c.base,tint,(on||primary)?.76:.36)+.043;
        rgb=mix(rgb,body,opacity*(1.-smoothstep(-.58*px.x,.58*px.x,d)));
    }
    out.write(float4(rgb,1.),id);
}
