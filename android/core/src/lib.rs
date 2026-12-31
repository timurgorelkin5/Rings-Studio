#[path = "../../../src-tauri/src/export.rs"]
mod export;
#[path = "../../../src-tauri/src/geometry.rs"]
mod geometry;

use std::ffi::{c_char, CStr, CString};
use std::io::BufWriter;

// The Java side owns the descriptor. Duplicate before writing so errors
// and early returns cannot invalidate the caller's ParcelFileDescriptor.
fn process(input: &[u8], fd: i32, stl: bool) -> Result<(), String> {
    let job: geometry::Job = serde_json::from_slice(input).map_err(|_| "Неверные параметры")?;
    let mesh = job.mesh()?;
    if fd >= 0 {
        let handle = unsafe { std::os::fd::BorrowedFd::borrow_raw(fd) };
        let owned = handle.try_clone_to_owned().map_err(|e| e.to_string())?;
        let mut out = BufWriter::with_capacity(65536, std::fs::File::from(owned));
        export::write_mesh(&mut out, &job, &mesh, stl).map_err(|e| e.to_string())?;
    }
    Ok(())
}
#[no_mangle]
pub unsafe extern "C" fn rings_process(data: *const c_char, fd: i32, stl: i32) -> *mut c_char {
    let result = process(CStr::from_ptr(data).to_bytes(), fd, stl != 0);
    CString::new(result.err().unwrap_or_default().replace('\0', " "))
        .unwrap()
        .into_raw()
}
#[no_mangle]
pub unsafe extern "C" fn rings_free(data: *mut c_char) {
    drop(CString::from_raw(data));
}
