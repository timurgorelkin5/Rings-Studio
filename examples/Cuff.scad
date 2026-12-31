dia_int = 31.4;
dia_ext = 37.9;
height = 4.2;
wall = 0.8;
wall_ring = 1;

/* [Hidden] */
width = (dia_ext-dia_int)/2;
hx = sqrt(wall*wall - 0.4*0.4);
angle = atan((width-wall_ring)/(height-0.4));
hy = wall / sin(angle);
points = [
 [0,height], [0,0], [-wall_ring,0], [-width,height-0.4], [-width,height],
 [-width+hx,height], [-wall_ring,hy], [-wall_ring,height]
];
echo("value ",hx,angle,hy);
color("red")
    rotate_extrude($fn = 200)
        translate([-dia_int/2, 0])
            polygon(points);
