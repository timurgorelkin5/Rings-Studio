dia_int = 31.4;
dia_ext = 37.9;
height = 4.2;
wall = 0.8;
wall_ring = 1;
lip_start = 2;

/* [Hidden] */
width = (dia_ext-dia_int)/2;
hx = sqrt(wall*wall - 0.4*0.4);
angle = atan((width-wall_ring)/(height-lip_start-0.4));
hy = lip_start + wall / sin(angle);
// Keep the editable SCAD subject to the same basic limits as the native mesh.
assert(dia_int >= 0.1 && dia_ext <= 2000 && width > wall_ring && wall_ring > 0,
       "Check inner and outer diameters and wall_ring.");
assert(height > 0.4 && height <= 1000 && lip_start >= 0 && lip_start < height-0.4,
       "The lip must start below the top of the cuff.");
assert(wall >= 0.4 && hx < width-wall_ring && hy < height,
       "Not enough space for this lip thickness and base height.");
points = [
 [0,height], [0,0], [-wall_ring,0], if (lip_start > 0) [-wall_ring,lip_start],
 [-width,height-0.4], [-width,height],
 if (hx > 0) [-width+hx,height], [-wall_ring,hy], [-wall_ring,height]
];
// The desktop generator checks edges after rounding radial and Z coordinates
// to one millionth of a mm. A shorter edge is not a printable mesh feature.
function meshpoint(p) = [round((dia_int/2-p[0])*1000000)/1000000, round(p[1]*1000000)/1000000];
min_edge = min([for (i=[0:len(points)-1])
    norm(meshpoint(points[(i+1)%len(points)])-meshpoint(points[i]))]);
assert(min_edge >= 0.002, "Profile contains an edge shorter than 0.002 mm.");
echo("value ",hx,angle,hy);
color("red")
    rotate_extrude($fn = 200)
        translate([-dia_int/2, 0])
            polygon(points);
