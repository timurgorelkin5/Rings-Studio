import type { Job, Mesh } from "../geometry/model";
const fail = (why: string): never => { throw Error(why); };
const side=(a:number[],b:number[],c:number[]) => (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const hit=(a:number[],b:number[],c:number[],d:number[]) => [0,1].every(k=>Math.min(a[k],b[k])<=Math.max(c[k],d[k])+1e-8 && Math.min(c[k],d[k])<=Math.max(a[k],b[k])+1e-8) && side(a,b,c)*side(a,b,d)<=1e-14 && side(c,d,a)*side(c,d,b)<=1e-14;
const cross=(a:number[],b:number[],c:number[])=>{
  const u=b.map((v,k)=>v-a[k]),v=c.map((v,k)=>v-a[k]);
  return [u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
};
const minMax=(x:number,min:number,max:number)=>Number.isFinite(x)&&x>=min&&x<=max;
export function browserMesh(job:Job): Mesh {
  const {path:p,segments:n,nx,ny,gap}=job,m=p.length;
  if (!Number.isInteger(n)||!minMax(n,24,512)||m<3||m>160||
      !Number.isInteger(nx)||!minMax(nx,1,12)||!Number.isInteger(ny)||!minMax(ny,1,12)||
      nx*ny>64||!minMax(gap,0.05,100)||p.some(([r,z])=>!minMax(r,0.01,1000)||!minMax(z,0,1000)))
    fail("Проверьте размеры и массив (до 64 шт.)");
  for(let i=0;i<m;i++){
    const a=p[i],b=p[(i+1)%m],c=p[(i+2)%m];
    if(Math.hypot(a[0]-b[0],a[1]-b[1])<.002||
      (Math.abs(side(a,b,c))<1e-10&&(a[0]-b[0])*(c[0]-b[0])+(a[1]-b[1])*(c[1]-b[1])>0))
      fail("Вырожденная кромка");
    for(let j=i+2;j<m;j++) if((i!==0||j!==m-1)&&hit(a,b,p[j],p[(j+1)%m]))fail("Самопересечение профиля");
  }
  const vertices:number[][]=[],faces:number[][]=[];
  for(let i=0;i<n;i++){
    const a=2*Math.PI*i/n,k=(i+1)%n;
    for(let j=0;j<m;j++){
      const [r,z]=p[j],l=(j+1)%m;
      vertices.push([Math.fround(Math.cos(a)*r),Math.fround(Math.sin(a)*r),Math.fround(z)]);
      faces.push([i*m+j,k*m+j,k*m+l],[i*m+j,k*m+l,i*m+l]);
    }
  }
  let volume=0;
  const edges=new Map<number,number>();
  for(const [i,j,k] of faces){
    const a=vertices[i],normal=cross(a,vertices[j],vertices[k]);
    if(Math.hypot(...normal)<1e-9)fail("Нулевые грани");
    volume+=(a[0]*normal[0]+a[1]*normal[1]+a[2]*normal[2])/6;
    for(const [x,y] of [[i,j],[j,k],[k,i]]){
      const key=Math.min(x,y)*vertices.length+Math.max(x,y),flag=x<y?1:2,old=edges.get(key)??0;
      if(old&flag)fail("Двойное ребро");
      edges.set(key,old|flag);
    }
  }
  if(!(volume>0)||Array.from(edges.values()).some(v=>v!==3))fail("Нарушена ориентация или герметичность");
  return {vertices,faces,volume};
}
export function browserExport(job:Job,format:string): Blob {
  const m=browserMesh(job),{nx,ny,gap,path}=job;
  const pitch=2*Math.max(...path.map(([r])=>r))+gap;
  const stl=format==="stl",parts:BlobPart[]=[];
  if(!stl&&format!=="obj")fail("Неизвестный формат");
  if(stl){
    const h=new Uint8Array(84);
    new DataView(h.buffer).setUint32(80,m.faces.length*nx*ny,true);
    parts.push(h);
  }
  for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
    const ox=(x-(nx-1)/2)*pitch,oy=(y-(ny-1)/2)*pitch;
    const vs=m.vertices.map(([a,b,z])=>[Math.fround(a+ox),Math.fround(b+oy),z]);
    if(stl){
      const b=new Uint8Array(50*m.faces.length),d=new DataView(b.buffer);
      let at=0;
      for(const [i,j,k] of m.faces){
        const normal=cross(vs[i],vs[j],vs[k]),length=Math.hypot(...normal);
        if(!(length>0))fail("Нулевая грань STL");
        for(const v of [...normal.map(v=>v/length),...vs[i],...vs[j],...vs[k]]){d.setFloat32(at,v,true);at+=4;}
        d.setUint16(at,0,true);at+=2;
      }
      parts.push(b);
    }else{
      const base=1+(y*nx+x)*vs.length;
      const lines=vs.map(([a,b,z])=>"v "+a+" "+b+" "+z);
      for(const [i,j,k] of m.faces)lines.push("f "+(base+i)+" "+(base+j)+" "+(base+k));
      parts.push(lines.join("\n")+"\n");
    }
  }
  return new Blob(parts,{type:stl?"model/stl":"text/plain"});
}
