"""Собрать мини-видео о сборке модуля ПВР из кадров Three.js и сохранить постер."""
from pathlib import Path

import imageio_ffmpeg
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
FRAMES = ROOT / "tools" / "models" / "raw" / "module-assembly-frames"
OUT = ROOT / "assets" / "video" / "module-assembly.mp4"
POSTER = ROOT / "assets" / "video" / "module-assembly-poster.webp"


def main():
    files = sorted(FRAMES.glob("frame_*.png"))
    assert len(files) == 322, f"ожидается 322 кадра, найдено {len(files)}"
    OUT.parent.mkdir(parents=True, exist_ok=True)
    writer = imageio_ffmpeg.write_frames(
        str(OUT), (1280, 720), fps=24, codec="libx264", pix_fmt_in="rgb24",
        pix_fmt_out="yuv420p", quality=8, macro_block_size=1,
        output_params=["-movflags", "+faststart", "-preset", "medium", "-crf", "20"],
        ffmpeg_log_level="error",
    )
    writer.send(None)
    for file in files:
        writer.send(Image.open(file).convert("RGB").tobytes())
    writer.close()
    # Постер — финальный собранный модуль; он же показывается до запуска видео.
    Image.open(files[-1]).convert("RGB").save(POSTER, "WEBP", quality=90, method=6)
    print(f"{OUT.name}: {OUT.stat().st_size} bytes, {len(files)} frames, 1280×720, 24 fps")
    print(f"{POSTER.name}: {POSTER.stat().st_size} bytes")


if __name__ == "__main__":
    main()
