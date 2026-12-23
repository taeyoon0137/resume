/**
 * Copyright 2026 Taeyoon Lee. All rights reserved.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IParticle, ParticleField, RGB } from "./Particle.type";

const MAX_PARTICLE_SPEED = 2;
const RADIUS_WAVE_SPEED = 0.01;
const SOLID_RATIO = 0.01;

/**
 * ### Particle
 *
 * 그라디언트를 만들 각 입자의 클래스를 정의합니다.
 */
class Particle implements IParticle {
  constructor(x: number, y: number, radius: number, rgb: RGB) {
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.rgb = rgb;

    this.vx = Math.random() * MAX_PARTICLE_SPEED;
    this.vy = Math.random() * MAX_PARTICLE_SPEED;
    this.sinValue = Math.random();
  }

  x;
  y;
  radius;
  rgb;
  vx;
  vy;
  sinValue;

  move(canvasWidth: number, canvasHeight: number, speedRatio: number): void {
    // 사인 값 증가
    this.sinValue += RADIUS_WAVE_SPEED * speedRatio;

    // 사인 값 기반 반지름 이동
    this.radius += Math.sin(this.sinValue) * speedRatio;

    // 입자 이동
    this.x += this.vx * speedRatio;
    this.y += this.vy * speedRatio;

    // 캔버스 경계 처리
    // 입자가 경계에 충돌하면 이동 속도를 반전합니다.
    if (this.x < 0) {
      this.vx *= -1;
      this.x += 10;
    } else if (this.x > canvasWidth) {
      this.vx *= -1;
      this.x -= 10;
    }

    if (this.y < 0) {
      this.vy *= -1;
      this.y += 10;
    } else if (this.y > canvasHeight) {
      this.vy *= -1;
      this.y -= 10;
    }
  }

  draw({ pixels, width, height, cellWidth, cellHeight }: ParticleField): void {
    for (let row = 0, index = 0; row < height; row++) {
      for (let column = 0; column < width; column++, index += 4) {
        const distanceX = (column + 0.5) * cellWidth - this.x;
        const distanceY = (row + 0.5) * cellHeight - this.y;
        const distance = Math.sqrt(distanceX * distanceX + distanceY * distanceY) / this.radius;

        // 입자의 가운데는 불투명하고, 멀어질수록 투명해집니다.
        const alpha = Math.min(1, (1 - distance) / (1 - SOLID_RATIO));

        if (alpha > 0) blendSaturation(pixels, index, this.rgb, alpha);
      }
    }
  }
}

/**
 * ### 채도 혼합
 *
 * 기존 픽셀의 색상과 명도는 유지하고 새로 겹치는 색의 채도만 적용합니다.
 * 캔버스의 globalCompositeOperation을 "saturation"으로 설정했을 때와 같은 결과입니다.
 *
 * @see https://www.w3.org/TR/compositing-1/#blendingsaturation
 *
 * @param pixels 색을 겹칠 픽셀 배열입니다.
 * @param index 색을 겹칠 픽셀의 위치입니다.
 * @param rgb 새로운 색입니다.
 * @param alpha 새로운 색의 불투명도입니다.
 */
function blendSaturation(pixels: Float32Array, index: number, rgb: RGB, alpha: number): void {
  const backdropAlpha = pixels[index + 3] as number;
  const red = (pixels[index] as number) / (backdropAlpha || 1);
  const green = (pixels[index + 1] as number) / (backdropAlpha || 1);
  const blue = (pixels[index + 2] as number) / (backdropAlpha || 1);

  // 채도를 새로운 색에 맞추되, 명도는 그대로 둡니다.
  const luminosity = 0.3 * red + 0.59 * green + 0.11 * blue;
  const min = Math.min(red, green, blue);
  const max = Math.max(red, green, blue);
  const saturation = Math.max(rgb[0], rgb[1], rgb[2]) - Math.min(rgb[0], rgb[1], rgb[2]);
  let scale = max > min ? saturation / (max - min) : 0;

  // 색이 표현 범위를 벗어나면 명도를 유지할 수 있을 만큼만 채도를 줄입니다.
  if (luminosity + (min - luminosity) * scale < 0) scale = luminosity / (luminosity - min);
  if (luminosity + (max - luminosity) * scale > 255) scale = (255 - luminosity) / (max - luminosity);

  pixels[index] = blendChannel(pixels[index] as number, luminosity + (red - luminosity) * scale, rgb[0]);
  pixels[index + 1] = blendChannel(pixels[index + 1] as number, luminosity + (green - luminosity) * scale, rgb[1]);
  pixels[index + 2] = blendChannel(pixels[index + 2] as number, luminosity + (blue - luminosity) * scale, rgb[2]);
  pixels[index + 3] = backdropAlpha + alpha * (1 - backdropAlpha);

  function blendChannel(backdrop: number, blended: number, source: number): number {
    return backdrop * (1 - alpha) + (blended * backdropAlpha + source * (1 - backdropAlpha)) * alpha;
  }
}

export default Particle;
