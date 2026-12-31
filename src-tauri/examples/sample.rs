#[path = "../src/export.rs"]
mod export;
#[path = "../src/geometry.rs"]
mod geometry;

use std::io::BufWriter;

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let job: geometry::Job = serde_json::from_reader(std::io::stdin())?;
    let mesh = job.mesh()?;
    for ext in ["stl", "obj"] {
        let path = format!("Quad-Ring.{ext}");
        let mut output = BufWriter::new(
            std::fs::OpenOptions::new()
                .create_new(true)
                .write(true)
                .open(path)?,
        );
        export::write_mesh(&mut output, &job, &mesh, ext == "stl")?;
    }
    println!("{} triangles, {:.3} mm3", mesh.faces.len(), mesh.volume);
    Ok(())
}
