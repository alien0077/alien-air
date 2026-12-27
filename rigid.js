// Local North-East-Down, body X forward, Y starboard, Z down.
// Translational velocity is air-relative in NED, wind advection is added by tick.
// Inertias, damping and control authority are simulation estimates.
const D=Math.PI/180,cap=(v,l,h)=>Math.min(h,Math.max(l,v))
export function quaternion(bank,pitch,hdg){
 const a=bank*D/2,b=pitch*D/2,c=hdg*D/2
 const x=Math.sin(a),y=Math.sin(b),z=Math.sin(c),u=Math.cos(a),v=Math.cos(b),w=Math.cos(c)
 return [u*v*w+x*y*z,x*v*w-u*y*z,u*y*w+x*v*z,u*v*z-x*y*w]
}
export function matrix([w,x,y,z]){
 return [1-2*(y*y+z*z),2*(x*y-w*z),2*(x*z+w*y),
   2*(x*y+w*z),1-2*(x*x+z*z),2*(y*z-w*x),
   2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y)]
}
// Euler's equations in principal axes. Integrate attitude by the exponential of
// midpoint angular velocity rather than adding roll, pitch and yaw separately.
export function rotate(b,dt,I,M){
 const [p,q,r]=b.rates,[ix,iy,iz]=I
 const dp=(M[0]+(iy-iz)*q*r)/ix*dt,dq=(M[1]+(iz-ix)*r*p)/iy*dt,dr=(M[2]+(ix-iy)*p*q)/iz*dt
 b.rates=[p+dp,q+dq,r+dr]
 const u=p+dp*.5,v=q+dq*.5,t=r+dr*.5
 const mag=Math.hypot(u,v,t),a=mag*dt*.5,f=mag?Math.sin(a)/mag:dt*.5
 const A=Math.cos(a),B=f*u,C=f*v,E=f*t,[w,x,y,z]=b.attitude
 const next=[w*A-x*B-y*C-z*E,w*B+x*A+y*E-z*C,w*C-x*E+y*A+z*B,w*E+x*C-y*B+z*A]
 const norm=Math.hypot(...next)
 b.attitude=next.map(v=>v/norm)
}
export function velocityFrame(s){
 if(!s.rigid){
   const h=s.hdg*D,g=s.gamma*D,t=s.v*Math.cos(g)
   s.rigid={attitude:quaternion(s.bank,s.pitch,s.hdg),rates:[0,0,0],vn:t*Math.cos(h),ve:t*Math.sin(h),vd:-s.v*Math.sin(g)}
 }
 const b=s.rigid,R=b.R=matrix(b.attitude)
 const {vn,ve,vd}=b
 const u=R[0]*vn+R[3]*ve+R[6]*vd,v=R[1]*vn+R[4]*ve+R[7]*vd,w=R[2]*vn+R[5]*ve+R[8]*vd
 b.alpha=Math.atan2(w,u);b.beta=Math.atan2(v,Math.hypot(u,w))
 return b
}
export function inertia(s){
 // Approximate radii of gyration. Distribute mass between fuselage and wing.
 const span2=s.span**2,len2=s.length**2
 return [s.m*(span2*.025+s.width**2*.09),s.m*len2*.058,s.m*(span2*.022+len2*.051)]
}
export function fly(s,dt,{lift,drag,thrust,maxT,g,q,rollCmd,pitchCmd,rudder}){
 const b=s.rigid,{R,alpha,beta}=b,I=inertia(s)
 const [p,Q,r]=b.rates,phi=s.bank*D,theta=s.pitch*D
 const v=Math.max(s.v,12),area=q*s.S,chord=s.S/s.span
 const bank=cap(phi,-1.28,1.28)
 const turn=g*Math.tan(bank)/v
 const yaw=turn+rudder*2.8*D+beta*1.5
 // Rate-command stability augmentation, with finite surface moment authority.
 const roll=rollCmd*D-yaw*Math.sin(theta)
 const pitch=pitchCmd*D*Math.cos(phi)+yaw*Math.sin(phi)*Math.cos(theta)
 const heading=yaw*Math.cos(phi)*Math.cos(theta)-pitchCmd*D*Math.sin(phi)
 const power=area*s.span,tail=area*chord
 const w=s.wx,noise=w?(w.severity+.027*w.wet):0,t=s.time
 const L=cap(I[0]*5*(roll-p),-.042*power,.042*power)-.042*power*beta
 const M=cap(I[1]*5*(pitch-Q),-.32*tail,.32*tail)
 const N=cap(I[2]*4*(heading-r),-.026*power,.026*power)+(s.asymmetry||0)*s.span*.5*maxT
 b.moments=[L+noise*I[0]*.25*Math.sin(1.83*t),M+noise*I[1]*.11*Math.cos(t*2.3),N]
 rotate(b,dt,I,b.moments)
 const sa=Math.sin(alpha),ca=Math.cos(alpha),sb=Math.sin(beta),cb=Math.cos(beta)
 const side=-area*(.78*beta+.034*rudder)
 // Orthogonal wind axes: drag opposes the relative flow and lift has no component along it.
 const X=thrust-drag*ca*cb+lift*sa-side*ca*sb
 const Y=side*cb-drag*sb
 const Z=-drag*sa*cb-lift*ca-side*sa*sb
 b.load=-Z/(s.m*g)
 b.vn+=dt*(X*R[0]+Y*R[1]+Z*R[2])/s.m
 b.ve+=dt*(X*R[3]+Y*R[4]+Z*R[5])/s.m
 b.vd+=dt*(g+(X*R[6]+Y*R[7]+Z*R[8])/s.m)
 s.v=Math.hypot(b.vn,b.ve,b.vd)
 s.gamma=Math.atan2(-b.vd,Math.hypot(b.vn,b.ve))/D
 const m=matrix(b.attitude)
 s.pitch=Math.asin(cap(-m[6],-1,1))/D
 s.hdg=(Math.atan2(m[3],m[0])/D+360)%360
 s.bank=Math.atan2(m[7],m[8])/D
}
