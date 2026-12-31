use crate::geometry::*;
use std::io::{self, Write};
pub fn write_mesh(w: &mut impl Write, job: &Job, m: &Mesh, stl: bool) -> io::Result<()> {
    if stl {
        w.write_all(&[0; 80])?;
        w.write_all(&((m.faces.len() * job.nx * job.ny) as u32).to_le_bytes())?;
    }
    for y in 0..job.ny {
        for x in 0..job.nx {
            let offset = |i: usize, n: usize| (i as f64 - (n - 1) as f64 / 2.) * job.pitch();
            let v: Vec<V> = m
                .vertices
                .iter()
                .map(|&[a, b, z]| {
                    [
                        (a as f64 + offset(x, job.nx)) as f32,
                        (b as f64 + offset(y, job.ny)) as f32,
                        z,
                    ]
                })
                .collect();
            if !stl {
                for [a, b, z] in &v {
                    writeln!(w, "v {a} {b} {z}")?
                }
            }
            for &[i, j, k] in &m.faces {
                if stl {
                    let n = cross(v[i], v[j], v[k]);
                    let d = length(n);
                    if d <= 0. {
                        return Err(io::Error::other("Потеря точности STL"));
                    }
                    for vector in [n.map(|a| a / d), v[i], v[j], v[k]] {
                        for f in vector {
                            w.write_all(&f.to_le_bytes())?
                        }
                    }
                    w.write_all(&[0, 0])?;
                } else {
                    let base = 1 + (y * job.nx + x) * v.len();
                    writeln!(w, "f {} {} {}", base + i, base + j, base + k)?
                }
            }
        }
    }
    w.flush()
}
#[test]
fn obj_array() {
    let j = Job {
        path: vec![[1., 0.], [2., 0.], [2., 1.], [1., 1.]],
        nx: 2,
        ny: 2,
        gap: 1.,
        segments: 24,
    };
    let mesh = j.mesh().unwrap();
    let mut bytes = Vec::new();
    write_mesh(&mut bytes, &j, &mesh, false).unwrap();
    let text = String::from_utf8(bytes).unwrap();
    assert_eq!(text.lines().filter(|l| l.starts_with("v ")).count(), 384);
    assert_eq!(text.lines().filter(|l| l.starts_with("f ")).count(), 768);
    assert!(text.contains("f 384 "));
}
#[test]
fn binary() {
    let j = Job {
        path: vec![[2., 0.], [3., 0.], [3., 1.], [2., 1.]],
        nx: 2,
        ny: 1,
        gap: 1.,
        segments: 192,
    };
    let m = j.mesh().unwrap();
    let mut b = vec![];
    write_mesh(&mut b, &j, &m, true).unwrap();
    assert_eq!(b.len(), 84 + 100 * m.faces.len());
    assert_eq!(
        u32::from_le_bytes(b[80..84].try_into().unwrap()) as usize,
        m.faces.len() * 2
    );
}
