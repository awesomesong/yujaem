#!/usr/bin/env python3
"""움직이는 표지 생성: docs/design/assets/wiggle/prompts.json → Gemini(Nano Banana) → 프레임 스프라이트.

python3 scripts/gen_wiggle.py               # todo가 아닌 분야 중 프롬프트가 바뀐 것만
python3 scripts/gen_wiggle.py cooking book  # 고른 분야만
python3 scripts/gen_wiggle.py --force       # 바뀌지 않아도 다시

분야에 "motion"이 있으면 동작 방식: 첫 프레임 사진 한 장을 만들고, 그 한 장을 steps마다 편집해
프레임을 만든다(카메라·배경은 그대로, 바뀌는 것만 바뀐다). steps 대신 "swing"이면 편집 없이 첫 사진의
매달린 물건을 축을 중심으로 기울여 흔들리는 프레임을 계산한다(작은 흔들림은 편집이 그려 주지 않는다). 없으면 위글그램 방식: 2×2 격자 한 장을 잘라 정렬한다.

- 키: 환경 변수 또는 .env.local의 GEMINI_API_KEY (값은 출력하지 않는다)
- 원본과 미리보기 GIF는 test-results/wiggle/ (git에 올리지 않음). 검수할 때 GIF를 본다
- 스프라이트는 두 벌: docs/design/assets/wiggle/<분야>.<해시>.webp(프레임 540×810)과 큰 그림(800×1200).
  경로·프레임 수·재생 방향은 manifest.json
- 근거: research/gemini-image-api/report.md, 결정: docs/decisions/0004-motion-photo-cover-art.md
- 필요: Pillow, numpy
"""

from __future__ import annotations

import base64
import hashlib
import io
import json
import os
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
WIGGLE = ROOT / "docs/design/assets/wiggle"
PROMPTS = WIGGLE / "prompts.json"
MANIFEST = WIGGLE / "manifest.json"
DESIGN = ROOT / "docs/design/DESIGN.md"
PREVIEW = ROOT / "test-results/wiggle"

MODEL = "gemini-nano-banana-3"
API = "https://generativelanguage.googleapis.com/v1beta/interactions"
API_REVISION = "2026-05-20"
# 프레임 크기(2:3)와 webp 품질. 작은 그림은 피드 카드(폭 약 180~260px)의 2배 화면까지,
# 큰 그림은 레티나 화면과 상세 포스터(최대 380px)까지
SIZES = {"small": (540, 810, 85), "large": (800, 1200, 88)}
STEP_MS = {"pingpong": 110, "forward": 165}  # 미리보기 GIF 한 장면(src/lib/wiggle.ts와 같게)


def api_key() -> str:
    key = os.environ.get("GEMINI_API_KEY")
    if not key:
        env = ROOT / ".env.local"
        for line in env.read_text().splitlines() if env.exists() else []:
            if line.startswith("GEMINI_API_KEY="):
                key = line.split("=", 1)[1].strip().strip('"')
    if not key:
        sys.exit("GEMINI_API_KEY가 없어요(.env.local)")
    return key


def category_hex(slug: str) -> str:
    m = re.search(rf'cat-{slug}: "(#[0-9A-Fa-f]{{6}})"', DESIGN.read_text())
    if not m:
        sys.exit(f"DESIGN.md에 cat-{slug} 색이 없어요")
    return m.group(1)


def color_of(slug: str, c: dict) -> str:
    return f'{c["colorName"]} ({category_hex(slug)})'


def grid_prompt(spec: dict, slug: str) -> str:
    """위글그램 방식: 2×2 격자 한 장."""
    c = spec["categories"][slug]
    return " ".join(
        [
            spec["style"].replace("{color}", color_of(slug, c)),
            f'Hero: {c["hero"]}.',
            f'Frozen moment: {c["action"]}.',
            f'Props: {", ".join(c["props"])}.',
            spec["avoid"],
        ]
    )


def motion_prompts(spec: dict, slug: str) -> tuple[str, list[str]]:
    """동작 방식: 첫 프레임 사진 프롬프트 + 그 사진을 고치는 편집 프롬프트(프레임마다)."""
    c = spec["categories"][slug]
    avoid = c.get("avoid", spec["avoid"])  # 분야가 따로 적으면 그것(공부의 손글씨 필기처럼)
    base = " ".join(
        [
            spec["motionStyle"].replace("{color}", color_of(slug, c)),
            f'Hero: {c["hero"]}.',
            f'Scene: {c["motion"]["base"]}.',
            f'Props: {", ".join(c["props"])}.',
            avoid,
        ]
    )
    edits = [f'{spec["motionEdit"].replace("{change}", step)} {avoid}' for step in c["motion"].get("steps", [])]
    return base, edits


def find_image(node):
    """응답 JSON 어디에 있든 image/* base64 블록을 찾는다(마지막 것)."""
    found = None
    if isinstance(node, dict):
        mime = node.get("mime_type") or node.get("mimeType") or ""
        if isinstance(node.get("data"), str) and mime.startswith("image/"):
            found = node["data"]
        for v in node.values():
            found = find_image(v) or found
    elif isinstance(node, list):
        for v in node:
            found = find_image(v) or found
    return found


def generate(prompt: str, key: str, reference: Image.Image | None = None) -> Image.Image:
    """2:3·2K 한 장. reference가 있으면 그 사진을 고친다(이미지 편집)."""
    parts = [{"type": "text", "text": prompt}]
    if reference is not None:
        buf = io.BytesIO()
        reference.save(buf, "PNG")
        parts.append({"type": "image", "mime_type": "image/png", "data": base64.b64encode(buf.getvalue()).decode()})
    body = {
        "model": MODEL,
        "input": parts,
        "response_format": {"type": "image", "mime_type": "image/png", "aspect_ratio": "2:3", "image_size": "2K"},
    }
    req = urllib.request.Request(
        API,
        data=json.dumps(body).encode(),
        headers={"x-goog-api-key": key, "Content-Type": "application/json", "Api-Revision": API_REVISION},
    )
    try:
        with urllib.request.urlopen(req, timeout=300) as res:
            payload = json.load(res)
    except urllib.error.HTTPError as e:
        sys.exit(f"Gemini 오류 {e.code}: {e.read().decode()[:500]}")
    data = find_image(payload)
    if not data:
        keys = list(payload) if isinstance(payload, dict) else type(payload).__name__
        sys.exit(f"응답에 이미지가 없어요. 응답 최상위 키: {keys}")
    return Image.open(io.BytesIO(base64.b64decode(data))).convert("RGB")


def split_grid(grid: Image.Image) -> list[Image.Image]:
    """2×2 격자 → 왼쪽 위, 오른쪽 위, 왼쪽 아래, 오른쪽 아래."""
    w, h = grid.size
    cells = [(0, 0), (1, 0), (0, 1), (1, 1)]
    return [grid.crop((x * w // 2, y * h // 2, (x + 1) * w // 2, (y + 1) * h // 2)) for x, y in cells]


def shift_to(ref: np.ndarray, img: np.ndarray) -> tuple[int, int]:
    """위상 상관으로 img를 ref에 맞출 (dx, dy). 주인공이 있는 오른쪽 아래 2/3만 본다."""
    h, w = ref.shape
    r, i = ref[h // 3 :, w // 3 :], img[h // 3 :, w // 3 :]
    f = np.fft.fft2(r) * np.conj(np.fft.fft2(i))
    corr = np.abs(np.fft.ifft2(f / (np.abs(f) + 1e-9)))
    dy, dx = np.unravel_index(np.argmax(corr), corr.shape)
    ch, cw = corr.shape
    return (dx - cw if dx > cw // 2 else dx), (dy - ch if dy > ch // 2 else dy)


def align(frames: list[Image.Image], still: bool = False) -> list[Image.Image]:
    """프레임을 같은 크기 2:3으로 맞춘다. 위글그램은 주인공이 같은 자리에 오게 옮기고 가장자리를 함께 자른다.
    still(동작 방식)이면 옮기지 않는다: 편집이 같은 사진에서 나와 배경이 이미 맞고, 움직이는 주인공에 맞추면 안 된다."""
    size = frames[0].size
    frames = [f if f.size == size else f.resize(size, Image.LANCZOS) for f in frames]
    if still:
        shifts = [(0, 0)] * len(frames)
        pad = 0
    else:
        grays = [np.asarray(f.convert("L"), dtype=np.float32) for f in frames]
        shifts = [(0, 0)] + [shift_to(grays[0], g) for g in grays[1:]]
        pad = max(8, *(max(abs(dx), abs(dy)) for dx, dy in shifts))
    w, h = size
    out = [f.crop((pad - dx, pad - dy, w - pad - dx, h - pad - dy)) for f, (dx, dy) in zip(frames, shifts)]
    cw, ch = out[0].size
    tw = min(cw, ch * 2 // 3)
    th = tw * 3 // 2
    return [o.crop(((cw - tw) // 2, (ch - th) // 2, (cw + tw) // 2, (ch + th) // 2)) for o in out]


def swing_frames(base: Image.Image, swing: dict) -> list[Image.Image]:
    """매달린 물건을 pivot을 축으로 degrees만큼씩 기울인다(+는 아래쪽이 왼쪽으로). 좌표는 모두 그림 크기에 대한 비율.
    ramp 위(봉)는 그대로, ramp 사이(고리)에서 각도가 0에서 다 찬 값으로 늘어난다. 배경이 한 색 벽이라 함께 기울어도 티가 안 난다.
    기울일 때 그림 밖에서 끌어온 오른쪽·아래 가장자리는 모든 프레임에서 똑같이 잘라 낸다."""
    src = np.asarray(base, dtype=np.float32)
    h, w = src.shape[:2]
    px, py = swing["pivot"][0] * w, swing["pivot"][1] * h
    top, full = (v * h for v in swing["ramp"])
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
    ramp = np.clip((ys - top) / (full - top), 0, 1)
    ramp = ramp * ramp * (3 - 2 * ramp)
    out, right, bottom = [], 0, 0
    for degrees in swing["degrees"]:
        a = np.deg2rad(degrees) * ramp
        dx, dy = xs - px, ys - py
        sx = px + dx * np.cos(a) + dy * np.sin(a)
        sy = py - dx * np.sin(a) + dy * np.cos(a)
        right, bottom = max(right, float(sx.max()) - (w - 1)), max(bottom, float(sy.max()) - (h - 1))
        sx, sy = np.clip(sx, 0, w - 1), np.clip(sy, 0, h - 1)
        x0, y0 = np.minimum(sx.astype(int), w - 2), np.minimum(sy.astype(int), h - 2)
        fx, fy = (sx - x0)[..., None], (sy - y0)[..., None]
        upper = src[y0, x0] * (1 - fx) + src[y0, x0 + 1] * fx
        lower = src[y0 + 1, x0] * (1 - fx) + src[y0 + 1, x0 + 1] * fx
        out.append(Image.fromarray(np.rint(upper * (1 - fy) + lower * fy).astype(np.uint8)))
    tw = min(w - int(np.ceil(right)), (h - int(np.ceil(bottom))) * 2 // 3)
    th = tw * 3 // 2
    y = h - int(np.ceil(bottom)) - th
    return [f.crop((0, y, tw, y + th)) for f in out]


def sprite_bytes(frames: list[Image.Image], fw: int, fh: int, quality: int) -> tuple[bytes, int, int]:
    sprite = Image.new("RGB", (fw * len(frames), fh))
    for i, f in enumerate(frames):
        sprite.paste(f.resize((fw, fh), Image.LANCZOS), (i * fw, 0))
    buf = io.BytesIO()
    sprite.save(buf, "WEBP", quality=quality, method=6)
    return buf.getvalue(), sprite.width, sprite.height


def save_preview(slug: str, frames: list[Image.Image], sequence: str) -> Path:
    n = len(frames)
    order = list(range(n)) if sequence == "forward" else [*range(n), *range(n - 2, 0, -1)]
    seq = [frames[i].resize((360, 540), Image.LANCZOS) for i in order]
    path = PREVIEW / f"{slug}.gif"
    seq[0].save(path, save_all=True, append_images=seq[1:], duration=STEP_MS[sequence], loop=0)
    return path


def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    force = "--force" in sys.argv
    spec = json.loads(PROMPTS.read_text())
    manifest = json.loads(MANIFEST.read_text())
    slugs = args or [s for s, c in spec["categories"].items() if not c.get("todo")]
    key = api_key()
    PREVIEW.mkdir(parents=True, exist_ok=True)

    for slug in slugs:
        c = spec["categories"].get(slug)
        if not c or c.get("todo"):
            print(f"{slug}: 건너뜀(장면 없음)")
            continue
        motion = c.get("motion")
        if motion:
            base_prompt, edit_prompts = motion_prompts(spec, slug)
            chain = motion.get("chain", False)
            prompt = "\n".join([base_prompt, *edit_prompts, *(["chain"] if chain else [])])
            if "swing" in motion:
                prompt += "\n" + json.dumps(motion["swing"], sort_keys=True)
        else:
            prompt = grid_prompt(spec, slug)
        prompt_hash = hashlib.sha256(f"{MODEL}|{prompt}".encode()).hexdigest()[:12]
        if not force and manifest.get(slug, {}).get("promptHash") == prompt_hash:
            print(f"{slug}: 프롬프트가 그대로라 건너뜀")
            continue

        if motion:
            # 편집은 첫 사진에서 시작한다(앞 편집을 이어 고치면 조금씩 달라진다).
            # chain이면 바로 앞 프레임을 고친다: 그리기·필기처럼 그린 것이 쌓여야 하는 동작
            print(f"{slug}: 1번 프레임 생성 중…", flush=True)
            base = generate(base_prompt, key)
            raw = [base]
            for i, p in enumerate(edit_prompts, start=2):
                print(f"{slug}: {i}번 프레임 편집 중…", flush=True)
                raw.append(generate(p, key, reference=raw[-1] if chain else base))
            for i, f in enumerate(raw, start=1):
                f.save(PREVIEW / f"{slug}-motion-{i}.png")
            frames = swing_frames(base, motion["swing"]) if "swing" in motion else align(raw, still=True)
            sequence = motion.get("sequence", "pingpong")
        else:
            print(f"{slug}: 생성 중…", flush=True)
            grid = generate(prompt, key)
            grid.save(PREVIEW / f"{slug}-grid.png")
            frames = align(split_grid(grid))
            sequence = "pingpong"

        write_sprites(slug, frames, sequence, prompt_hash, manifest)


def write_sprites(slug: str, frames: list[Image.Image], sequence: str, prompt_hash: str, manifest: dict) -> None:
    """프레임 → 스프라이트 두 벌 + manifest + 미리보기 GIF. 검수 뒤 프레임 순서를 손볼 때도 이것만 다시 부른다."""
    for old in WIGGLE.glob(f"{slug}.*.webp"):
        old.unlink()
    entry = {"frames": len(frames), "sequence": sequence, "promptHash": prompt_hash}
    for name, (fw, fh, quality) in SIZES.items():
        data, w, h = sprite_bytes(frames, fw, fh, quality)
        file = f"{slug}.{hashlib.sha256(data).hexdigest()[:8]}.webp"
        (WIGGLE / file).write_bytes(data)
        info = {"file": file, "width": w, "height": h}
        if name == "small":
            entry.update(info)
        else:
            entry["large"] = info
        print(f"{slug}: {name} {file} ({len(data) // 1024}KB)")
    manifest[slug] = entry
    MANIFEST.write_text(json.dumps(dict(sorted(manifest.items())), ensure_ascii=False, indent=2) + "\n")
    print(f"{slug}: 미리보기 {save_preview(slug, frames, sequence).relative_to(ROOT)}")


if __name__ == "__main__":
    main()
