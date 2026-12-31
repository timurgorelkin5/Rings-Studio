use serde::{Deserialize, Serialize};
use std::collections::HashMap;
pub type Point = [f64; 2];
pub type V = [f32; 3];
#[derive(Deserialize)]
pub struct Job {
    pub path: Vec<Point>,
    pub nx: usize,
    pub ny: usize,
    pub gap: f64,
    pub segments: usize,
}
#[derive(Serialize)]
pub struct Mesh {
    pub vertices: Vec<V>,
    pub faces: Vec<[usize; 3]>,
    pub volume: f64,
}

fn side(a: Point, b: Point, c: Point) -> f64 {
    (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
}
fn hit(a: Point, b: Point, c: Point, d: Point) -> bool {
    (0..2)
        .all(|k| a[k].min(b[k]) <= c[k].max(d[k]) + 1e-8 && c[k].min(d[k]) <= a[k].max(b[k]) + 1e-8)
        && side(a, b, c) * side(a, b, d) <= 1e-14
        && side(c, d, a) * side(c, d, b) <= 1e-14
}
pub fn cross(a: V, b: V, c: V) -> V {
    let u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    let v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    [0, 1, 2].map(|i| u[(i + 1) % 3] * v[(i + 2) % 3] - u[(i + 2) % 3] * v[(i + 1) % 3])
}
pub fn length(n: V) -> f32 {
    n.iter().map(|x| x * x).sum::<f32>().sqrt()
}
impl Job {
    pub fn pitch(&self) -> f64 {
        self.path.iter().map(|a| 2. * a[0]).fold(0., f64::max) + self.gap
    }
    pub fn mesh(&self) -> Result<Mesh, String> {
        let p = &self.path;
        let m = p.len();
        let sectors = self.segments;
        if !(24..=512).contains(&sectors) {
            return Err("24–512 сегментов".into());
        }
        if !(3..=160).contains(&m)
            || !(1..=12).contains(&self.nx)
            || !(1..=12).contains(&self.ny)
            || self.nx * self.ny > 64
            || !(0.05..=100.).contains(&self.gap)
            || p.iter()
                .any(|a| !(0.01..=1000.).contains(&a[0]) || !(0.0..=1000.).contains(&a[1]))
        {
            return Err("Проверьте размеры и массив (до 64 шт.)".into());
        }
        for i in 0..m {
            let a = p[i];
            let b = p[(i + 1) % m];
            let c = p[(i + 2) % m];
            if (a[0] - b[0]).hypot(a[1] - b[1]) < 0.002
                || (side(a, b, c).abs() < 1e-10
                    && (a[0] - b[0]) * (c[0] - b[0]) + (a[1] - b[1]) * (c[1] - b[1]) > 0.)
            {
                return Err("Вырожденная кромка".into());
            }
            for j in i + 2..m {
                if (i != 0 || j != m - 1) && hit(a, b, p[j], p[(j + 1) % m]) {
                    return Err("Самопересечение профиля".into());
                }
            }
        }
        let mut vertices = Vec::with_capacity(m * sectors);
        let mut faces = Vec::with_capacity(m * sectors * 2);
        for i in 0..sectors {
            let (s, c) = (std::f64::consts::TAU * i as f64 / sectors as f64).sin_cos();
            for (j, &[r, z]) in p.iter().enumerate() {
                vertices.push([(r * c) as f32, (r * s) as f32, z as f32]);
                let k = (i + 1) % sectors;
                let l = (j + 1) % m;
                faces.extend([
                    [i * m + j, k * m + j, k * m + l],
                    [i * m + j, k * m + l, i * m + l],
                ]);
            }
        }
        let mut edges = HashMap::with_capacity(m * sectors * 3);
        let mut volume = 0.;
        for &[i, j, k] in &faces {
            let a = vertices[i];
            let n = cross(a, vertices[j], vertices[k]);
            if length(n) < 1e-9 {
                return Err("Нулевая нормаль".into());
            }
            volume += (0..3).map(|t| a[t] as f64 * n[t] as f64).sum::<f64>() / 6.;
            for (x, y) in [(i, j), (j, k), (k, i)] {
                let e = edges.entry((x.min(y), x.max(y))).or_insert(0u8);
                let flag = if x < y { 1 } else { 2 };
                if *e & flag != 0 {
                    return Err("Повтор ребра".into());
                }
                *e |= flag;
            }
        }
        if volume <= 0. || edges.values().any(|&v| v != 3) {
            return Err("Нарушена ориентация или герметичность".into());
        }
        Ok(Mesh {
            vertices,
            faces,
            volume,
        })
    }
}
#[test]
fn tube() {
    let mut j = Job {
        path: vec![[5., 0.], [7., 0.], [7., 4.], [5., 4.]],
        nx: 1,
        ny: 1,
        gap: 2.,
        segments: 192,
    };
    let m = j.mesh().unwrap();
    assert!((m.volume - 96. * std::f64::consts::PI).abs() < 0.06);
    assert_eq!(m.faces.len(), 8 * 192);
    j.path.swap(1, 2);
    assert!(j.mesh().is_err());
    j.path.swap(1, 2);
    j.gap = -1.;
    assert!(j.mesh().is_err());
    j.gap = 1.;
    j.path.reverse();
    assert!(j.mesh().is_err());
    j.path.reverse();
    j.segments = 23;
    assert!(j.mesh().is_err());
    j.segments = 512;
    assert_eq!(j.mesh().unwrap().faces.len(), 4096);
}
