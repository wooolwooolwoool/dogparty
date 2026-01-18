import os
from PIL import Image

# ===== 設定 =====
INPUT_DIR = "input_images"
OUTPUT_DIR = "output_images"
TARGET_WIDTH = 300
TARGET_HEIGHT = 150
BACKGROUND_COLOR = (255, 255, 255)  # 白
# =================

os.makedirs(OUTPUT_DIR, exist_ok=True)

for filename in os.listdir(INPUT_DIR):
    if not filename.lower().endswith(".jpg"):
        continue

    input_path = os.path.join(INPUT_DIR, filename)
    output_path = os.path.join(OUTPUT_DIR, filename)

    with Image.open(input_path) as img:
        img = img.convert("RGB")
        orig_w, orig_h = img.size

        # スケール計算（長辺に合わせる）
        scale = min(TARGET_WIDTH / orig_w, TARGET_HEIGHT / orig_h)
        new_w = int(orig_w * scale)
        new_h = int(orig_h * scale)

        resized = img.resize((new_w, new_h), Image.LANCZOS)

        # 背景キャンバス作成
        canvas = Image.new(
            "RGB",
            (TARGET_WIDTH, TARGET_HEIGHT),
            BACKGROUND_COLOR
        )

        # 中央配置
        offset_x = (TARGET_WIDTH - new_w) // 2
        offset_y = (TARGET_HEIGHT - new_h) // 2
        canvas.paste(resized, (offset_x, offset_y))

        canvas.save(output_path, quality=95)

print("リサイズ完了")
