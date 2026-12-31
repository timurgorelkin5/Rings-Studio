#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
mod export;
mod geometry;
use geometry::*;
#[tauri::command]
fn generate(job: Job) -> Result<Mesh, String> {
    job.mesh()
}
#[tauri::command]
async fn save(job: Job, format: String, content: String) -> Result<Option<String>, String> {
    if !matches!(format.as_str(), "stl" | "obj" | "json" | "scad") {
        return Err("Формат".into());
    }
    let mesh = job.mesh()?;
    let Some(file) = rfd::AsyncFileDialog::new()
        .add_filter(format.to_uppercase(), &[&format])
        .set_file_name(format!("Rings-Studio.{format}"))
        .save_file()
        .await
    else {
        return Ok(None);
    };
    let path = file.path();
    let mut out = std::io::BufWriter::new(std::fs::File::create(path).map_err(|e| e.to_string())?);
    use std::io::Write;
    if format == "json" || format == "scad" {
        out.write_all(content.as_bytes()).and_then(|_| out.flush())
    } else {
        export::write_mesh(&mut out, &job, &mesh, format == "stl")
    }
    .map_err(|e| e.to_string())?;
    Ok(Some(path.display().to_string()))
}
fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![generate, save])
        .run(tauri::generate_context!())
        .expect("Studio");
}
