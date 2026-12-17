fn write_icon(path: &str, bytes: &[u8]) {
    if std::fs::read(path).ok().as_deref() != Some(bytes) {
        std::fs::write(path, bytes).unwrap();
    }
}

fn main() {
    std::fs::create_dir_all("icons").unwrap();
    // Windows ICO with a 32px bottom-up BGRA bitmap and opaque mask.
    let mut ico: Vec<u8> = vec![
        0,0,1,0,1,0, 32,32,0,0,1,0,32,0, 168,16,0,0, 22,0,0,0,
        40,0,0,0, 32,0,0,0, 64,0,0,0, 1,0,32,0
    ];
    ico.resize(62, 0);
    for y in 0..32 {
        for x in 0..32 {
            let bar = (21..26).contains(&y) && (5..27).contains(&x);
            let stem = (6..21).contains(&y) && (13..19).contains(&x);
            ico.extend(if bar || stem { [255; 4] } else { [184, 90, 43, 255] });
        }
    }
    ico.resize(4286, 0);
    write_icon("icons/icon.ico", &ico);

    // Tauri uses a top-down RGBA PNG on other targets.
    let mut rgba = Vec::new();
    for row in ico[62..4158].chunks_exact(128).rev() {
        for pixel in row.chunks_exact(4) {
            rgba.extend([pixel[2], pixel[1], pixel[0], pixel[3]]);
        }
    }
    let mut image = Vec::new();
    {
        let mut encoder = png::Encoder::new(&mut image, 32, 32);
        encoder.set_color(png::ColorType::Rgba);
        encoder.write_header().unwrap().write_image_data(&rgba).unwrap();
    }
    write_icon("icons/icon.png", &image);
    tauri_build::build()
}
