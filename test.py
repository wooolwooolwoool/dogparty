import numpy as np
from PIL import Image, ImageDraw

# シンプルなイラスト風の犬をコードで描画します（軽量化のため）
def create_dog_frame(tail_position):
    # キャンバス作成 (200x200の軽量サイズ)
    img = Image.new('RGB', (200, 200), (255, 255, 255))
    draw = ImageDraw.Draw(img)

    # 体
    draw.ellipse([60, 80, 140, 160], fill=(240, 180, 100), outline=(50, 50, 50), width=2)
    # 頭
    draw.ellipse([70, 50, 130, 110], fill=(240, 180, 100), outline=(50, 50, 50), width=2)
    # 耳
    draw.polygon([(75, 55), (60, 30), (90, 55)], fill=(240, 180, 100), outline=(50, 50, 50))
    draw.polygon([(125, 55), (140, 30), (110, 55)], fill=(240, 180, 100), outline=(50, 50, 50))
    # 目
    draw.ellipse([85, 75, 90, 80], fill=(50, 50, 50))
    draw.ellipse([110, 75, 115, 80], fill=(50, 50, 50))
    # 鼻
    draw.ellipse([97, 85, 103, 91], fill=(50, 50, 50))

    # しっぽ (位置を可変にする)
    if tail_position == 'left':
        draw.line([70, 140, 30, 120], fill=(240, 180, 100), width=8)
    elif tail_position == 'right':
        draw.line([130, 140, 170, 120], fill=(240, 180, 100), width=8)
    else: # center
        draw.line([100, 140, 100, 110], fill=(240, 180, 100), width=8)

    return img

# 3枚のフレームを作成
frame1 = create_dog_frame('left')
frame2 = create_dog_frame('center')
frame3 = create_dog_frame('right')

# GIFとして保存
frame1.save(
    'dog_wagging.gif',
    save_all=True,
    append_images=[frame2, frame3, frame2],
    duration=150, # 150ミリ秒間隔
    loop=0 # 無限ループ
)