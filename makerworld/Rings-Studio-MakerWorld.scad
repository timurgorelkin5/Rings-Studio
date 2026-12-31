// RINGS & CUFFS STUDIO 1.3.11 — MakerWorld / OpenSCAD
// Standalone parametric geometry, ported from released Rings Studio 1.3.11.
// Seven cuff profiles + mirror; arrays emitted as one disconnected mesh to avoid slow CSG unions.
// All measurements in millimetres, angles in degrees.
// Geometry/fit-check prototypes only. Not validated for service in hydraulic brakes.
// No external imports, libraries, text fonts, network or preview bed geometry.
// In detailed inputs 999 means Auto (original profile); 0 is an intentional zero.
/* [01 - Тип детали] */
// Выберите одно из пяти колец или семи профилей манжет.
profile = 6; // [0:Кольцо круглое,1:Кольцо овальное,2:Кольцо плоское,3:D-кольцо,4:X-кольцо,5:Манжета исходная,6:Манжета тип 1,7:Манжета тип 2,8:Манжета U,9:Манжета L наружу,10:Манжета L внутрь,11:Манжета зонтик]
// Отразить сечение манжеты относительно радиальной середины
cuff_mirror = false;

/* [02 - Кольца (мм)] */
// Внутренний диаметр кольца
ring_id = 120;
// Радиальная толщина кольца
ring_wall = 14;
// Высота овального или плоского кольца
ring_height = 8;
// Усечение нижней части круглого/овального кольца
ring_flat_bottom = false;
// Глубина долины X-кольца в процентах
ring_valley = 16; // [0:1:45]
// Скругление углов плоского кольца (0 = без)
ring_round = 0;
// Фаска плоского кольца (0 = без; несовместима со скруглением)
ring_bevel = 0;
// Усадка материала, проценты (только кольца)
ring_shrink = 0; // [0:0.1:10]
// Радиальный припуск, мм (только кольца; 0 = нет)
ring_allowance = 0;
// Разрешение сечения кольца
ring_detail = 64; // [8:8:128]
// Число сегментов окружности кольца
ring_segments = 192; // [24:8:512]

/* [03 - Манжеты (мм)] */
// Внутренний диаметр
cuff_id = 31.4;
// Наружный диаметр
cuff_od = 37.9;
// Высота (0 = высота выбранного профиля автоматически)
cuff_height = 0;
// Толщина рабочего конца капюшона (0 = авто)
cuff_wall = 0;
// Толщина основания / ширина посадочной части (0 = авто)
cuff_support = 0;
// Высота основания для новых профилей (0 = авто)
cuff_base = 0;
// Радиус скругления (999 = авто; 0 = без скругления)
cuff_fillet = 999;
// Высота основания исходной манжеты (0 допустим)
legacy_lip_start = 2;

/* [04 - Манжеты: независимые углы (градусы)] */
// Угол всей рабочей кромки, обе грани совместно (999 = Auto; типы 0,1,2,U)
cuff_hood_angle = 999;
// Угол всей второй стенки, обе грани совместно (999 = Auto; типы 0,1,2,U)
cuff_second_angle = 999;
// Отдельный скос торца внутрь канавки, только тип 2 (999 = Auto)
cuff_inner_bevel_angle = 999;

/* [05 - Манжеты: основание и кромка (мм; 999 = Auto)] */
// Ширина пятки (типы 0,1,2,U)
cuff_heel_width = 999;
// Высота перегиба основания (типы 1,2,U,L)
cuff_shoulder_height = 999;
// Высота капюшона (типы 0,1,2,U)
cuff_hood_height = 999;
// Высота торца капюшона (типы 0,1,2,U,L)
cuff_tip_face = 999;
// Толщина свободного конца (исходная)
cuff_tip_width = 999;
// Толщина корня капюшона (типы 1,2,U,L)
cuff_root_width = 999;
// Толщина верха опорной стенки (типы 0,1,2)
cuff_support_top = 999;
// Толщина корня опорной стенки (тип 2)
cuff_support_root = 999;
// Высота наружного торца (типы 2,U)
cuff_outer_face = 999;
// Толщина наружной кромки (U)
cuff_outer_tip = 999;
// Толщина наружного корня (U)
cuff_outer_root = 999;
// Глубина канавки (типы 0,1,2,U)
cuff_groove_depth = 999;
// Ширина дна канавки (U)
cuff_groove_width = 999;

/* [06 - Манжеты: отдельные скругления (мм; 999 = Auto)] */
// Радиус пятки
cuff_heel_radius = 999;
// Радиус перегиба пятки
cuff_shoulder_radius = 999;
// Радиус корня
cuff_root_radius = 999;
// Радиус конца капюшона
cuff_tip_radius = 999;
// Радиус верха опоры
cuff_support_radius = 999;
// Радиус наружной кромки (U)
cuff_outer_tip_radius = 999;

/* [07 - Манжеты L и зонтик (мм; 999 = Auto)] */
// Радиальное смещение перегиба
cuff_shoulder_offset = 999;
// Ширина фаски пятки (зонтик)
cuff_heel_chamfer_width = 999;
// Высота фаски пятки (зонтик)
cuff_heel_chamfer_height = 999;
// Ширина нижней выемки (зонтик)
cuff_skirt_notch_width = 999;
// Высота нижней выемки (зонтик)
cuff_skirt_notch_height = 999;
// Смещение корня юбки (зонтик)
cuff_skirt_root_offset = 999;
// Высота корня юбки (зонтик)
cuff_skirt_root_height = 999;
// Высота свободного торца юбки (зонтик)
cuff_skirt_tip_height = 999;
// Ширина верхней посадочной части (зонтик)
cuff_skirt_top_width = 999;
// Ширина верхнего перегиба (зонтик)
cuff_skirt_shoulder_width = 999;
// Высота верхнего перегиба (зонтик)
cuff_skirt_shoulder_height = 999;
// Радиус нижней выемки (зонтик)
cuff_skirt_notch_radius = 999;

/* [08 - Принтер и раскладка] */
printer = 0; // [0:Bambu Lab A1,1:Bambu Lab H2S,2:Prusa MK4,3:180 x 180,4:Свой стол]
// Собственный стол: X
custom_x = 220;
// Собственный стол: Y
custom_y = 220;
// Собственный стол: Z
custom_z = 250;
// Количество в ряду (X)
columns = 1; // [1:1:12]
// Количество рядов (Y)
rows = 1; // [1:1:12]
// Зазор между деталями
spacing = 4;

/* [Hidden] */
_qa_echo = false;
AUTO=999;
is_cuff = profile>=5;
kind_user = profile-5;
k = kind_user;
mirror_actual = cuff_mirror;
W=(cuff_od-cuff_id)/2;
H=cuff_height==0 ? (k==2?5.5:k==3?5.2:k>=4?2.4:4.2) : cuff_height;
L=cuff_wall==0 ? (k==0?.8:k==1?.40:k==6?.49:k>=4?.39:.35) : cuff_wall;
S=cuff_support==0 ? (k==0?1:k==6?1.53:k>=4?2.18:.8) : cuff_support;
B=cuff_base==0 ? (k==1?1.9:k==6?.5:k>=4?1.31:1.2) : cuff_base;
F=k==0?0:(cuff_fillet==AUTO ? (k==3?.12:k>=4?.045:.1):cuff_fillet);
RISE=H-B;
A=[cuff_heel_width,cuff_shoulder_height,cuff_hood_height,cuff_hood_angle,
cuff_tip_face,cuff_tip_width,cuff_root_width,cuff_support_top,cuff_support_root,cuff_second_angle,
cuff_outer_face,cuff_outer_tip,cuff_outer_root,cuff_groove_depth,cuff_groove_width,
cuff_heel_radius,cuff_shoulder_radius,cuff_root_radius,cuff_tip_radius,cuff_support_radius,
cuff_outer_tip_radius,cuff_inner_bevel_angle,cuff_shoulder_offset,cuff_heel_chamfer_width,
cuff_heel_chamfer_height,cuff_skirt_notch_width,cuff_skirt_notch_height,
cuff_skirt_root_offset,cuff_skirt_root_height,cuff_skirt_tip_height,cuff_skirt_top_width,
cuff_skirt_shoulder_width,cuff_skirt_shoulder_height,cuff_skirt_notch_radius];
function ix(n)=n<=0?[]:[0:n-1];
function contains(a,v)=len([for(x=a)if(x==v)1])>0;
function rev(a)=[for(i=ix(len(a)))a[len(a)-1-i]];
function distinct(a,b)=norm(a-b)>1e-9;
function clamp(v,lo,hi)=min(hi,max(lo,v));
function manual(i)=A[i]!=AUTO;
function sel(i,v)=manual(i)?A[i]:v;
function any(ids)=len([for(i=ids)if(manual(i))1])>0;
function any_false(a)=contains(a,false);
function replace_pt(a,i,v)=[for(j=ix(len(a)))j==i?v:a[j]];
function xset(a,i,v)=replace_pt(a,i,[v,a[i][1]]);
function zset(a,i,v)=replace_pt(a,i,[a[i][0],v]);
function zsets(a,ids,v)=[for(j=ix(len(a)))contains(ids,j)?[a[j][0],v]:a[j]];
function sideX(a,ids,z)=let(hits=[for(i=[1:len(ids)-1])let(p=a[ids[i-1]],q=a[ids[i]])if(p[1]!=q[1]&&z>=min(p[1],q[1])-1e-8&&z<=max(p[1],q[1])+1e-8)p[0]+(q[0]-p[0])*(z-p[1])/(q[1]-p[1])])
assert(len(hits)>0,"Advanced dimension intersects no flank.") hits[0];
function supported(t)=
t==0?[0,2,3,4,5,7,9,13,15,16,17,18,19]:
t==1?[0,1,2,3,4,6,7,9,13,15,16,17,18,19]:
t==2?[0,1,2,3,4,21,6,7,8,9,10,13,15,16,17,18,19]:
t==3?[0,1,2,3,4,6,9,10,11,12,13,14,15,16,17,18,20]:
t==4||t==5?[1,22,4,6,15,16,17,18,19]:
[23,24,22,25,26,27,28,29,30,31,32,15,16,17,18,19,33];
function angle_key(i)=contains([3,9,21],i);
function radius_key(i)=contains([15,16,17,18,19,20,33],i);
function valid_advanced()=!any_false([for(i=supported(k)) !manual(i)||(A[i]>=0&&A[i]<=(angle_key(i)?89:radius_key(i)?50:max(W,H))&&(angle_key(i)||radius_key(i)||i==5||A[i]>0))]);
function arc_points(x,y,rad,start,end,n)=[for(i=[0:n])let(t=start+(end-start)*i/n)[x+rad*cos(t),y+rad*sin(t)]];
function ring_local(r,w,side,x,y)=let(t=side*90)[r+w*(.5+x*cos(t)-y*sin(t)),w*(.5+y*cos(t)+x*sin(t))];
function ring_corner(x,y,corner,a,n)=corner==0?[[x,y]]:arc_points(x,y,corner,a,a+90,ring_round? n/4:1);
function ring_section()=
let(w=ring_wall,r=ring_id/2+ring_allowance,R=r+w,h=(profile==1||profile==2)?ring_height:w,n=ring_detail,
f=max(ring_round,ring_bevel),cut=max(1,round(n/22)),
path = profile<=1?
 [for(i=ix(n))if(!ring_flat_bottom||(i>=cut&&(cut<=1||i<n-cut+1)))let(t=-90+360*i/n)[r+w/2+w/2*cos(t),(w/2+w/2*sin(t))*h/w]]:
 profile==3?concat([[r,0],[R,0]],arc_points(r+w/2,w/2,w/2,0,180,n/2)):
 profile==4?[for(side=ix(4)) each concat(
 [for(i=ix(n/8))let(j=i/(n/8))ring_local(r,w,side,-.3+.6*j,-.5+ring_valley/100*sin(j*180)^2)],
 [for(i=ix(n/8))let(a=i*720/n)ring_local(r,w,side,.3+.2*sin(a),-.3-.2*cos(a))])]:
 concat(ring_corner(r+f,f,f,180,n),ring_corner(R-f,f,f,270,n),ring_corner(R-f,h-f,f,0,n),ring_corner(r+f,h-f,f,90,n)))
assert(r>=.05&&w>=.05&&h>=.05&&ring_shrink>=0&&ring_shrink<=10&&abs(ring_allowance)<=3&&n>=8&&n<=128&&n%8==0,"Invalid ring dimensions or compensation.")
assert(profile!=2||(2*f<min(w,h)&&ring_round*ring_bevel==0&&ring_round>=0&&ring_bevel>=0),"Reduce corner radius or chamfer.")
assert(profile!=4||(ring_valley>=0&&ring_valley<=45),"Invalid X-ring valley.")
path;

// Profile templates deliberately match the original JS sections before filleting.
function taper(nominal,available,monotone)=let(minimum=max(L*1.05,monotone+.006))
assert(available>minimum,"Insufficient room for tapered hood. Reduce lip width or increase radial width.")
min(available,max(nominal,L*1.35,minimum+.004));
function type2_drop(width,face,rise,angle=undef)=is_undef(angle)?min(width*tan(22),face*.94,rise*.08):
let(d=width*tan(angle))assert(angle>=0&&angle<=89&&d<rise*.85,"Invalid end bevel.")d;
function base_section()=
k==0?
let(hx=sqrt(L*L-.16),hy=legacy_lip_start+L/sin(atan((W-S)/(H-legacy_lip_start-.4))))
assert(H>.4&&L>=.4&&S>0&&S<W&&legacy_lip_start>=0&&legacy_lip_start<H-.4&&hy<H&&hx<W-S,"Invalid legacy cuff dimensions.")
[[0,H],[0,0],[S,0],[S,legacy_lip_start],[W,H-.4],[W,H],[W-hx,H],[S,hy],[S,H]]:
k==1?
let(gap=W-2*S,ref=min(.8,(W-.08)*.5),refgap=W-2*ref,refheel=ref+refgap*.76,refkink=refheel+refgap*.035,refroot=ref+refgap*.10,
heel=S==ref?refheel:S+(W-S)*(refheel-ref)/(W-ref),kink=S==ref?refkink:heel+(W-heel)*(refkink-refheel)/(W-refheel),
anchor=S==ref?refroot:S+(W-S)*(refroot-ref)/(W-ref),top=B+RISE*.78,tip=min(S*.2,RISE*.10),capX=W-L,capRise=top-B,
outerAtBase=kink+(W-kink)*(B-B*.63)/(top-tip-B*.63),
monotone=(L*capRise+(W-L-outerAtBase)*tip)/(capRise-tip),
thick=taper(outerAtBase-anchor,outerAtBase-S-.018,monotone),wedgeX=outerAtBase-thick)
assert(gap>.08&&RISE>max(.1,S*.55)&&capX>wedgeX+.005,"Invalid Type 1 cuff.")
[[0,H],[0,0],[heel,0],[kink,B*.63],[W,top-tip],[W,top],[capX,top],[wedgeX,B],[S,B],[S*.90,H]]:
k==2?
let(gap=W-2*S,slope=min(gap*.18,S*.32),inner=H-RISE*.08,tip=min(S*.60,RISE*.23),leftTip=min(S*.20,RISE*.10),capRise=inner-B,
outerAtBase=slope*(inner-leftTip-B)/(inner-leftTip-B*.20),rightRoot=W-S-slope,
monotone=(L*capRise+(outerAtBase-L)*leftTip)/(capRise-leftTip),
thick=taper(S+slope-outerAtBase,rightRoot-.08-outerAtBase,monotone),leftRoot=outerAtBase+thick)
assert(gap>.08&&RISE>max(.1,S*.55)&&W-L-S>.08,"Invalid Type 2 cuff.")
[[0,inner],[0,inner-leftTip],[slope,B*.20],[slope,0],[W-slope,0],[W-slope,B*.25],[W,H-tip],[W,H],[W-S,H],[rightRoot,B],[leftRoot,B],[L,inner-type2_drop(L,leftTip,capRise)]]:
let(gap=W-2*S,splay=min(gap*.25,S*.45),inner=H-RISE*.025,tip=min(S*.28,RISE*.10),
shoulderZ=B+RISE*.18,outerShoulder=splay*(.30+(.60-.18)/(.60-.12)*(.82-.30)),lowerRoot=S+gap*.41,capRise=inner-shoulderZ,
monotone=(L*capRise+(outerShoulder-L)*tip)/(capRise-tip),
thick=taper(S+gap*.25-outerShoulder,lowerRoot-.018-outerShoulder,monotone),shoulder=outerShoulder+thick)
assert(gap>.08&&RISE>max(.1,S*.55)&&W-2*L>.08,"Invalid U cuff.")
[[0,inner],[0,inner-tip],[splay*.30,B+RISE*.60],[splay*.82,B+RISE*.12],[splay+S*.18,B*.16],[splay+S*.42,0],
 [W-splay-S*.42,0],[W-splay-S*.18,B*.16],[W-splay*.82,B+RISE*.12],[W-splay*.30,B+RISE*.60],[W,H-tip],[W,H],[W-L,H],
 [W-shoulder,shoulderZ],[W-lowerRoot,B],[lowerRoot,B],[shoulder,shoulderZ],[L,inner]];
function root_weight()=F>0?min(1,min(.15,RISE*.08)/F):1;
function base_weights()=
k==0?[for(i=ix(9))0]:
k==1?[.28,.14,.14,2.4,.28,.28,.35,root_weight(),root_weight(),.28]:
k==2?[.45,.20,.14,.20,.20,.14,.20,.45,.45,root_weight(),root_weight(),.45]:
[for(i=ix(18))i>=13&&i<=16?root_weight():1];
function groups()=k==0?[[1,2],[3],[7],[4,5,6],[0,8],[]]:
k==1?[[1,2],[3],[7,8],[4,5,6],[0,9],[]]:
k==2?[[3,4],[2,5],[9,10],[0,1,11],[6,7,8],[]]:[[5,6],[3,4,7,8],[13,14,15,16],[0,1,17],[],[10,11,12]];
function custom_radius(i,g)=let(ids=[15,16,17,18,19,20],values=[for(j=ix(len(ids)))if(manual(ids[j])&&contains(g[j],i))A[ids[j]]])len(values)>0?values[0]:undef;


// Base landmark edits are independent. Compute each fallback from the original
// section, just as the Rings Studio automatic dimension controls do.
function edit01(a)=
let(
 top=sel(2,a[5][1]),face=sel(4,a[5][1]-a[4][1]),
 rootWidth=k==1?sel(6,sideX(a,[2,3,4,5],a[7][1])-a[7][0]):0,
 b=manual(0)?xset(a,2,A[0]):a,
 c=k==1&&manual(1)?zset(b,3,A[1]):b,
 d=any([2,4])?zsets(zset(c,4,top-face),[5,6],top):c,
 e=k==0&&manual(5)?xset(d,6,W-A[5]):d,
 f=manual(13)?zsets(e,k==1?[7,8]:[7],H-A[13]):e,
 g=k==1&&any([6,13,1,2,4])?xset(f,7,sideX(f,[2,3,4,5],f[7][1])-rootWidth):f,
 o=manual(7)?xset(g,k==0?8:9,A[7]):g)
assert(top<=H&&face<top-c[3][1]&&c[3][0]>0&&c[3][0]<W,"Invalid height or transition.")
assert(o[7][1]>0&&o[7][1]<top&&o[6][0]>o[7][0]&&o[7][0]>=(k==1?o[8][0]+.003:.003)&&(k!=0||o[7][1]>o[3][1]),"Groove must stay open.")
o;
function edit23(a)=
let(u=k==3,lb=u?5:3,rb=u?6:4,lt=u?17:11,rt=u?12:8,rf=u?10:6,
 lr=u?16:10,rr=u?13:9,gl=u?15:10,gr=u?14:9,
 top=sel(2,a[0][1]),face=sel(4,a[0][1]-a[1][1]),outsideFace=sel(10,H-a[rf][1]),
 rootWidth=sel(6,a[lr][0]-sideX(a,u?[0,1,2,3,4,5]:[0,1,2,3],a[lr][1])),
 rightRootKey=u?12:8,rightWidth=sel(rightRootKey,sideX(a,u?[6,7,8,9,10,11]:[4,5,6,7],a[rr][1])-a[rr][0]),
 b=manual(0)?xset(xset(a,lb,(W-A[0])/2),rb,(W+A[0])/2):a,
 c=manual(1)?zsets(b,u?[3,8]:[2],A[1]):b,
 d=any([2,4])?zsets(zset(c,1,top-face),[0,lt],top):c,
 e=manual(10)?zset(d,rf,H-outsideFace):d,
 f=u&&manual(11)?xset(e,rt,W-A[11]):(!u&&manual(7)?xset(e,rt,W-A[7]):e),
 z=H-A[13],
 g=manual(13)?zsets(f,[gl,gr],z):f,
 i=manual(13)&&u?zset(zset(g,lr,z+a[16][1]-a[15][1]),rr,z+a[13][1]-a[14][1]):g,
 j=u&&manual(14)?xset(xset(i,15,(W-A[14])/2),14,(W+A[14])/2):i,
 m=!u&&any([13,2,4,21])?zset(j,lt,top-type2_drop(j[lt][0],face,top-j[lr][1],manual(21)?A[21]:undef)):j,
 n=any([6,13,1,2,4])?xset(m,lr,sideX(m,u?[0,1,2,3,4,5]:[0,1,2,3],m[lr][1])+rootWidth):m,
 o=any([rightRootKey,13,10])||(u&&manual(1))?xset(n,rr,sideX(n,u?[6,7,8,9,10,11]:[4,5,6,7],n[rr][1])-rightWidth):n)
assert(top<=H&&face<top-a[2][1]&&outsideFace<H-a[u?9:5][1],"Invalid hood height.")
assert(o[gl][0]<o[gr][0]-.003&&o[lr][0]<o[rr][0]-.003&&o[gl][1]>0&&o[lr][1]<top&&o[rr][1]<H&&o[lt][0]<o[rt][0]-.003,"Groove must stay open.")
o;
// Coordinated radial shear: both faces of each wall move by the same
// displacement at each height. The thickness settings remain independent.
// Spec: [chain, heel, bend, outer tip, inner tip, direction, angle, root]
// Shift: [chain, excluded-vertex, lower, basis, anchor, delta, smooth, breaks, mode]
function shift_hood(a,s)=
let(chain=s[0],floor=a[s[1]][1],kz=a[s[2]][1],tz=a[s[3]][1],anchor=min(tz,a[s[4]][1]),
 tipX=a[s[3]][0],kneeX=a[s[2]][0],smooth=!is_undef(s[7]),basis=smooth?a[s[7]][1]:kz,lower=smooth?kz:floor,
 basisX=kneeX+(tipX-kneeX)*(basis-kz)/(tz-kz),target=tipX+s[5]*(tz-basis)*tan(s[6]),delta=target-basisX,
 anchorX=kneeX+(tipX-kneeX)*(anchor-kz)/(tz-kz))
abs(delta)<1e-10?undef:
assert(basis>lower+(smooth?.025:.004)&&anchor>basis+.004&&tz>basis+.004,"Inclination lacks sufficient transition height.")
assert(target>=0&&target<=W&&abs(target-(smooth?kneeX:a[s[1]][0]))/(basis-lower)<=tan(smooth?65:75),"Inclination bends too sharply at base.")
assert(s[5]*(target-anchorX)>=-1e-8,"Inclination folds inward at free end.")
[chain,-1,lower,basis,anchor,delta,smooth,smooth?concat([lower],[for(i=[1:7])lower+(basis-lower)*i/8],[basis,anchor]):[floor,kz,anchor],0];
function shift_support(a,root,top,chain,angle)=angle==0?undef:
assert(a[top][1]>a[root][1]+.004,"Second wall too short.")
[chain,root,a[root][1],0,0,tan(angle),false,[a[root][1]],1];
// Type 2 uses the physical inclination, independently from its end bevel.
// +9 degrees in the standard dimensions; the actual gap/transition limits
// the Auto value in unusually narrow geometries.
function type2_default_hood_angle(a)=let(kx=a[2][0],kz=a[2][1],tx=a[1][0],tz=a[1][1],root=a[10][1],
old=atan2(kx-tx,tz-kz),
basis=kx+(tx-kx)*(root-kz)/(tz-kz),
rk=a[5],rt=a[6],rr=a[9][1],
rb=rk[0]+(rt[0]-rk[0])*(rr-rk[1])/(rt[1]-rk[1]),
rightShift=manual(9)?rt[0]-(rt[1]-rr)*tan(A[9])-rb:0,
gap=a[9][0]+rightShift-a[10][0],
cap=basis+max(0,min(gap*.96,gap-.012)),
bendMax=kx+(root-kz)*tan(65)*.96)
root<=kz+.025||min(tz,a[11][1])<=root+.004?old:
max(old,min(old+9,atan2(min(cap,bendMax)-tx,tz-root)));
function shifts(a)=let(
 sh1=(manual(3)||k==2)?shift_hood(a,k<=1?[[2,3,4,5,6,7],2,3,4,6,-1,A[3],7]:
 k==2?[[10,11,0,1,2,3],3,2,1,11,1,manual(3)?A[3]:type2_default_hood_angle(a),10]:[[16,17,0,1,2,3],3,2,1,17,1,A[3],undef]):undef,
 sh2=manual(9)?(k<=1?shift_support(a,k==0?7:8,0,k==0?[7,8,0,1]:[8,9,0,1],A[9]):
 shift_hood(a,k==2?[[4,5,6,7,8,9],4,5,6,8,-1,A[9],9]:[[8,9,10,11,12,13],8,9,10,12,-1,A[9],undef])):undef)
[for(s=[sh1,sh2])if(!is_undef(s))s];
function displacement(s,z)=is_undef(s)?0:
s[8]==1?max(0,z-s[2])*s[5]:
let(lo=s[2],basis=s[3],anchor=s[4],d=s[5],smooth=s[6])
z>=anchor||z<=lo?0:z>=basis?d*(anchor-z)/(anchor-basis):
let(t=(z-lo)/(basis-lo),derivative=-d/(anchor-basis))
!smooth?d*t:d*(3*t*t-2*t*t*t)+derivative*(basis-lo)*(t*t*t-t*t);
function vertex_shift(ss,i)=let(m=[for(s=ss)if(i!=s[1]&&contains(s[0],i))s])len(m)>0?m[len(m)-1]:undef;
function edge_in(s,i,j)=len([for(n=ix(len(s[0])-1))if(s[0][n]==i&&s[0][n+1]==j)1])>0;
function edge_shift(ss,i,j)=let(m=[for(s=ss)if(edge_in(s,i,j))s])len(m)>0?m[len(m)-1]:undef;
function edge_samples(a,b,s)=
is_undef(s)||abs(a[1]-b[1])<1e-10?[]:
let(steps=[for(z=s[7])let(t=(z-a[1])/(b[1]-a[1]))if(t>1e-8&&t<1-1e-8)t],seq=b[1]>a[1]?steps:rev(steps))
[for(t=seq)let(z=a[1]+(b[1]-a[1])*t)[[a[0]+(b[0]-a[0])*t+displacement(s,z),z],.2,undef]];
function coherent_data(a,weights,custom)=let(ss=shifts(a))
[for(i=ix(len(a)))let(j=(i+1)%len(a),s=vertex_shift(ss,i),e=edge_shift(ss,i,j))
each concat([[[a[i][0]+displacement(s,a[i][1]),a[i][1]],weights[i],custom[i]]],edge_samples(a[i],a[j],e))];
function raw_data(a,w,r)=[for(i=ix(len(a)))[a[i],w[i],r[i]]];
function dedup(data,i=0,out=[])=
i>=len(data)?out:
let(v=data[i],old=len(out)>0?out[len(out)-1]:undef,same=!is_undef(old)&&!distinct(v[0],old[0]))
dedup(data,i+1,same?concat([for(j=ix(len(out)-1))out[j]],[[old[0],old[1],is_undef(v[2])?old[2]:v[2]]]):concat(out,[v]));
function standard_data()=
let(a=base_section(),supported_ids=supported(k),
edit_size=any([for(i=supported_ids)if(!radius_key(i))i]),
b=edit_size?(k<=1?edit01(a):edit23(a)):a,
weight=base_weights(),g=groups(),custom=[for(i=ix(len(b)))custom_radius(i,g)],
data=coherent_data(b,weight,custom))
assert(!any_false([for(d=data)d[0][0]>=-1e-8&&d[0][0]<=W+1e-8&&d[0][1]>=-1e-8&&d[0][1]<=H+1e-8]),"Advanced dimensions exceed envelope.")
k==0?dedup(data):data;
// Compact L: single free lip and broad low seat; mirror exactly for L inward.
// Compact cup/umbrella: central pad, curved lower deflected skirt.
function compact_data()=
let(isL=k==4||k==5,
sh=sel(1,B*.325),off=sel(22,(W-S)*(.09/.33)),sx=S+off,
face=sel(4,min(H*(.11/.73),RISE*.5)),
oab=sx+(W-sx)*(B-sh)/(H-face-sh),rw=sel(6,oab-W*.5),rx=oab-rw,
inset=sel(23,W*.08),ch=sel(24,H*(.06/.73)),
off6=sel(22,(W-S)*(.07/.53)),sx6=S+off6,
nw=sel(25,S*(.02/.47)),nx=S-nw,nh=sel(26,B+RISE*(.15/.58)),
ro=sel(27,(W-S)*(.11/.53)),rx6=S+ro,rh=sel(28,nh+(H-nh)*(.06/.43)),
th=sel(29,H*(.17/.73)),tt=th+L,tw=sel(30,W*.44),us=sel(31,W*.68),uh=sel(32,H*(.59/.73)),
path=isL?[[0,B],[0,0],[S,0],[sx,sh],[W,H-face],[W,H],[W-L,H],[rx,B]]:
[[0,H],[0,ch],[inset,0],[S,0],[sx6,B],[nx,nh],[rx6,rh],[W,th],[W,tt],[us,uh],[tw,H]],
g=isL?[[1,2],[3],[7],[4,5,6],[0],[]]:[[1,2,3],[4,9],[6],[7,8],[0,10],[5]],
smallroot=min(F,.10,RISE*.1),smallnotch=min(F*.5,.10,RISE*.08),defs=[F*.65,F*.45,smallroot,F*.42,F*.55,smallnotch],ids=[15,16,17,18,19,33],
weights=[for(i=ix(len(path)))let(v=[for(j=ix(len(g)))if(contains(g[j],i))defs[j]])len(v)>0&&F>0?v[0]/F:1],
custom=[for(i=ix(len(path)))let(v=[for(j=ix(len(g)))if(contains(g[j],i)&&manual(ids[j]))A[ids[j]]])len(v)>0?v[0]:undef],
data=raw_data(path,weights,custom))
assert(W>.002&&H>.002&&L>.002&&S>.002&&B>.002&&RISE>.002&&S<W-.02,"Invalid compact cuff dimensions.")
assert(isL?
(sh>.002&&off>.002&&face>.002&&sh<B-.02&&sx<W-.02&&B<H-face-.02&&rw>L+.005&&rx>.02&&rx<W-L-.02):
(inset>.002&&ch>.002&&off6>.002&&nw>.002&&nh>.002&&ro>.002&&rh>.002&&th>.002&&tw>.002&&us>.002&&uh>.002&&inset<S-.02&&ch<H-.02&&sx6<W-.02&&nx>inset+.02&&nh>B+.02&&rh>nh+.02&&rx6>nx+.02&&rx6<W-.02&&th<rh-.02&&tt<uh-.02&&uh<H-.02&&tw<us-.02&&us<W-.02&&uh>rh+.02&&L<H-.02),"Compact dimensions do not fit.")
assert(!any_false([for(v=path)v[0]>=0&&v[0]<=W&&v[1]>=0&&v[1]<=H]),"Compact profile exceeds envelope.")
k==5?[for(v=rev(data))[[W-v[0][0],v[0][1]],v[1],v[2]]]:data;
// Tangent circular fillets, same 38% adjacent-edge limit and 6 subdivided
// samples per arc as Rings Studio; no Minkowski or external libraries.
function rounded_corner(data,i)=
let(m=len(data),a=data[(i+m-1)%m][0],v=data[i][0],c=data[(i+1)%m][0],la=norm(a-v),lc=norm(c-v),
radius=is_undef(data[i][2])?F*data[i][1]:data[i][2])
radius==0||la<1e-10||lc<1e-10?[v]:
let(u=(a-v)/la,t=(c-v)/lc,cr=u[0]*t[1]-u[1]*t[0],theta=acos(clamp(u[0]*t[0]+u[1]*t[1],-1,1)),
half=theta/2,th=tan(half),sweep=-sign(cr)*(180-theta))
abs(cr)<1e-8||theta<1e-5*180/PI||180-theta<1e-5*180/PI?[v]:
let(tangent=min(radius/th,.38*min(la,lc)),rr=tangent*th,length=rr*abs(sweep)*PI/180)
tangent<.003||length<.0035?[v]:
let(bis=norm(u+t),d=rr/sin(half),center=v+(u+t)/bis*d,at=atan2(v[1]+u[1]*tangent-center[1],v[0]+u[0]*tangent-center[0]),
n=max(1,min(6,floor(length/.0035),ceil(abs(sweep)/15))))
[for(j=[0:n])let(t=at+sweep*j/n)[center[0]+rr*cos(t),center[1]+rr*sin(t)]];
function rounded_data(data)=[for(i=ix(len(data)))each rounded_corner(data,i)];
function cuff_section()=
let(data=k>=4?compact_data():standard_data(),radial=rounded_data(data),q=[for(v=radial)[cuff_id/2+v[0],max(0,v[1])]],center=cuff_id/2+cuff_od/2)
assert(cuff_id>=.1&&cuff_id<=500&&cuff_od>cuff_id&&cuff_od<=700&&H>=.1&&H<=350&&L>=.1&&L<=50&&S>=.01&&S<=50&&(k==0||(B>=.05&&B<=350&&F>=0&&F<=50))&&valid_advanced(),"Invalid cuff dimensions or advanced field.")
mirror_actual?[for(v=rev(q))[center-v[0],v[1]]]:q;

function quant(n)=round(n*1000000)/1000000;
function orient(a,b,c)=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
function dot(a,b)=a[0]*b[0]+a[1]*b[1];
function overlap(a,b,c,d)=!any_false([for(i=[0:1])min(a[i],b[i])<=max(c[i],d[i])+1e-8&&min(c[i],d[i])<=max(a[i],b[i])+1e-8]);
function intersect(a,b,c,d)=overlap(a,b,c,d)&&orient(a,b,c)*orient(a,b,d)<=1e-14&&orient(c,d,a)*orient(c,d,b)<=1e-14;
function area_sum(path,i=0,n=0)=i>=len(path)?n:let(a=path[i],b=path[(i+1)%len(path)])area_sum(path,i+1,n+(a[0]*b[1]-a[1]*b[0])/2);
function validated(path)=let(n=len(path),
 valid_edges=[for(i=ix(n))let(a=path[i],b=path[(i+1)%n],c=path[(i+2)%n])a[0]>=.01&&a[0]<=1000&&a[1]>=0&&a[1]<=1000&&norm(a-b)>=.001999999&&!(abs(orient(a,b,c))<1e-10&&dot(a-b,c-b)>0)],
 crossings=[for(i=ix(n))for(j=ix(n))if(j>=i+2&&!(i==0&&j==n-1)&&intersect(path[i],path[(i+1)%n],path[j],path[(j+1)%n]))1])
assert(n>=3&&n<=160&&!any_false(valid_edges),"Invalid or too short polygon edge (minimum 0.002 mm).")
assert(len(crossings)==0&&area_sum(path)>0,"Profile crosses itself or has zero area. Change dimensions.")
path;
raw = is_cuff?cuff_section():ring_section();
scale_factor=is_cuff?1:1/(1-ring_shrink/100);
zmin=min([for(v=raw)v[1]]);
section_points=validated([for(v=raw)[quant(v[0]*scale_factor),quant((v[1]-zmin)*scale_factor)]]);
diameter=2*max([for(v=section_points)v[0]]);
height=max([for(v=section_points)v[1]]);
segments=is_cuff?200:ring_segments;
bed=printer==0?[256,256,256]:printer==1?[340,320,340]:printer==2?[250,210,220]:printer==3?[180,180,180]:[custom_x,custom_y,custom_z];
extents=[diameter*columns+spacing*(columns-1),diameter*rows+spacing*(rows-1),height];
pitch=diameter+spacing;
function lathe_vertices(path,n,columns,rows,pitch)=[for(ixc=ix(columns),iyc=ix(rows),i=ix(n),v=path)let(a=i*360/n)[cos(a)*v[0]+(ixc-(columns-1)/2)*pitch,sin(a)*v[0]+(iyc-(rows-1)/2)*pitch,v[1]]];
function lathe_faces(m,n,columns,rows)=[for(a=ix(columns*rows),i=ix(n),j=ix(m))let(off=a*m*n,k=(i+1)%n,l=(j+1)%m)
each [[off+i*m+j,off+k*m+l,off+k*m+j],[off+i*m+j,off+i*m+l,off+k*m+l]]];


assert(profile>=0&&profile<=11&&floor(profile)==profile,"Unknown profile.")
assert(segments>=24&&segments<=512&&floor(segments)==segments,"Invalid ring quality.")
assert(columns>=1&&columns<=12&&rows>=1&&rows<=12&&floor(columns)==columns&&floor(rows)==rows&&columns*rows<=64&&spacing>=.05&&spacing<=100,"Invalid arrangement (maximum 64 parts).")
assert(printer>=0&&printer<=4&&floor(printer)==printer&&min(bed)>0,"Invalid printer limits.")
assert(!any_false([for(i=[0:2])extents[i]<=bed[i]+1e-6]),str("Model exceeds build plate. Required ",extents," mm, available ",bed," mm."))
if(_qa_echo) echo("RINGS_PATH",segments,[for(v=section_points)[floor(v[0]),round((v[0]-floor(v[0]))*1000000),floor(v[1]),round((v[1]-floor(v[1]))*1000000)]],extents);
else if(columns*rows>1)
 polyhedron(points=lathe_vertices(section_points,segments,columns,rows,pitch),faces=lathe_faces(len(section_points),segments,columns,rows),convexity=10);
else
 for(i=ix(columns),j=ix(rows))
   translate([(i-(columns-1)/2)*pitch,(j-(rows-1)/2)*pitch,0])
     rotate_extrude($fn=segments,convexity=10)
       polygon(points=section_points);
// End: native contour generation; no frozen mesh or included libraries.
