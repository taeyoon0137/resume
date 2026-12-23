"use client";

/**
 * Copyright 2026 Taeyoon Lee. All Rights Reserved.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { useLayoutEffect, useMemo, useRef } from "react";

import * as stylex from "@stylexjs/stylex";

import { Particle } from "./classes";

import type { ParticleField, RGB } from "./classes";
import type { GradientProps, CanvasConfig } from "./Gradient.type";

const SPEED_CYCLE_MS = 7000;
const MIN_SPEED_RATIO = 1 / 3;
const MAX_SPEED_RATIO = 1;

// 블러를 적용한 그라데이션은 색상이 천천히 바뀌므로, 60Hz 화면에서는 매 프레임 그리지 않고 1초에 15~20번만 그립니다.
const DRAW_INTERVAL_MS = 1000 / 15;

// 주사율이 높은 화면에서도 한 번에 움직이는 거리가 커지지 않도록, 건너뛸 프레임의 수를 제한합니다.
const MAX_FRAMES_PER_DRAW = 4;

// 화면 주사율을 계산하기 위해 프레임 간격을 측정할 때 사용하는 프레임 수입니다.
const FRAME_SAMPLE_COUNT = 21;

// 블러의 표준편차가 1.5픽셀이 되도록 그라데이션을 축소해서 그린 뒤 화면 크기로 확대합니다.
// 블러를 적용하면 보이지 않는 세부 표현을 생략하므로, 원래 크기로 그린 뒤 블러를 적용한 결과와 눈으로 구분하기 어렵습니다.
const BLUR_SIGMA = 1.5;
const BLUR_RADIUS = 4;
const BLUR_WEIGHTS = getBlurWeights();

// 그라데이션을 캔버스에 옮길 때 적용할 확대 배율입니다. 인쇄하거나 PDF로 저장했을 때 픽셀이 드러나지 않도록 합니다.
const CANVAS_SCALE = 8;

/**
 * ### Gradient
 *
 * 추상적인 그래픽을 생성하여 렌더링합니다.
 *
 * @param props {@link GradientProps}
 * @component
 */
const Gradient = ({ colors, blur, style, ...props }: GradientProps) => {
  const colorMap = useMemo(getColorMap, [colors]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const canvasConfig = useRef<CanvasConfig>({
    canvasWidth: 0,
    canvasHeight: 0,
    particles: [],
    minRadius: 0,
    maxRadius: 0,
    animationFrameId: 0,
    timeoutId: 0,
    animationStartTime: null,
    frameTimes: [],
    frameDuration: 0,
    lastDrawTime: 0,
    ctx: null,
    source: null,
    field: null,
  });

  // 빈 캔버스가 보이지 않도록 브라우저가 화면을 그리기 전에 첫 프레임을 그립니다.
  useLayoutEffect(initializeCanvas, []);

  /**
   * 그라데이션 색상을 가져옵니다.
   * 색상을 [r, g, b] 형태로 반환합니다.
   *
   * @returns 그라데이션 색상
   */
  function getColorMap(): RGB[] {
    // #RRGGBB를 두 자리씩 나누어 [r, g, b] 형태로 반환합니다.
    return colors.map((color) => [1, 3, 5].map((start) => Number.parseInt(color.slice(start, start + 2), 16)) as RGB);
  }

  /**
   * 애니메이션을 통해 그라데이션을 그립니다.
   * 이를 위한 초기 설정을 진행합니다.
   *
   * @see https://www.youtube.com/watch?v=D6EiRSRhsbQ
   */
  function initializeCanvas(): () => void {
    window.addEventListener("resize", resizeCanvas);
    resizeCanvas();

    function handleVisibility(): void {
      // 숨겨진 탭에서 예약된 프레임이 남아 있으면 애니메이션이 겹쳐서 실행되므로 먼저 취소합니다.
      stopAnimation();
      if (!document.hidden) startAnimation();
    }
    document.addEventListener("visibilitychange", handleVisibility);

    startAnimation();

    return () => {
      window.removeEventListener("resize", resizeCanvas);
      document.removeEventListener("visibilitychange", handleVisibility);
      stopAnimation();
    };
  }

  /**
   * 애니메이션을 시작합니다.
   */
  function startAnimation(): void {
    canvasConfig.current.frameTimes = [];
    canvasConfig.current.animationFrameId = window.requestAnimationFrame(measureFrameDuration);
  }

  /**
   * 애니메이션을 멈춥니다.
   */
  function stopAnimation(): void {
    window.clearTimeout(canvasConfig.current.timeoutId);
    window.cancelAnimationFrame(canvasConfig.current.animationFrameId);
  }

  /**
   * 캔버스 크기가 조정되었을 때, 이를 반영합니다.
   */
  function resizeCanvas(): void {
    if (!canvasRef.current) return;

    const { clientWidth, clientHeight } = canvasRef.current;

    // 모바일에서 주소창이 접힐 때처럼 캔버스 크기가 그대로라면 다시 만들지 않습니다.
    if (clientWidth === canvasConfig.current.canvasWidth && clientHeight === canvasConfig.current.canvasHeight) return;

    canvasConfig.current.canvasWidth = clientWidth;
    canvasConfig.current.canvasHeight = clientHeight;

    const field = createField(clientWidth, clientHeight, BLUR_SIGMA / blur);
    const source = document.createElement("canvas");
    source.width = field.width;
    source.height = field.height;
    canvasRef.current.width = field.width * CANVAS_SCALE;
    canvasRef.current.height = field.height * CANVAS_SCALE;

    canvasConfig.current.ctx = canvasRef.current.getContext("2d");
    canvasConfig.current.source = source.getContext("2d");
    canvasConfig.current.field = field;

    canvasConfig.current.minRadius = Math.min(clientWidth, clientHeight) * 0.6;
    canvasConfig.current.maxRadius = Math.min(clientWidth, clientHeight) * 1.25;

    createParticles();
    drawParticles();
  }

  /**
   * 그라디언트를 만들 파티클을 생성합니다.
   */
  function createParticles() {
    // 파티클 설정을 초기화합니다.
    canvasConfig.current.particles = [];

    // 파티클을 생성합니다.
    for (let i = 0; i < colorMap.length * 5; i++) {
      // 파티클을 생성합니다.
      const item = new Particle(
        Math.random() * canvasConfig.current.canvasWidth,
        Math.random() * canvasConfig.current.canvasHeight,
        Math.random() * (canvasConfig.current.maxRadius - canvasConfig.current.minRadius) +
          canvasConfig.current.minRadius,
        colorMap[i % colorMap.length] as RGB,
      );

      // 파티클을 배열에 저장합니다.
      canvasConfig.current.particles.push(item);
    }
  }

  /**
   * 현재 프레임에 적용할 파티클 속도 계수를 계산합니다.
   *
   * @param timestamp requestAnimationFrame이 전달한 현재 시각입니다.
   * @returns 현재 프레임의 속도 계수입니다.
   */
  function getSpeedRatio(timestamp: number): number {
    if (canvasConfig.current.animationStartTime === null) {
      canvasConfig.current.animationStartTime = timestamp;
    }

    const elapsedTime = timestamp - canvasConfig.current.animationStartTime;
    const cycleProgress = (elapsedTime % SPEED_CYCLE_MS) / SPEED_CYCLE_MS;
    const sineValue = Math.sin(cycleProgress * Math.PI * 2 + Math.PI / 2);

    return MIN_SPEED_RATIO + ((sineValue + 1) / 2) * (MAX_SPEED_RATIO - MIN_SPEED_RATIO);
  }

  /**
   * 프레임 간격을 측정한 뒤 애니메이션을 시작합니다.
   * 일부 프레임이 늦어져도 측정값에 미치는 영향이 적도록 중앙값을 사용합니다.
   *
   * @param timestamp requestAnimationFrame이 전달한 현재 시각입니다.
   */
  function measureFrameDuration(timestamp: number): void {
    const { frameTimes } = canvasConfig.current;
    frameTimes.push(timestamp);

    if (frameTimes.length <= FRAME_SAMPLE_COUNT) {
      canvasConfig.current.animationFrameId = window.requestAnimationFrame(measureFrameDuration);
      return;
    }

    const durations = frameTimes.slice(1).map((time, index) => time - (frameTimes[index] as number));
    // 브라우저가 시각을 큰 단위로 반올림해 프레임 간격의 중앙값이 0이면 화면 주사율을 60Hz로 가정합니다.
    canvasConfig.current.frameDuration =
      durations.sort((a, b) => a - b)[Math.floor(FRAME_SAMPLE_COUNT / 2)] || 1000 / 60;
    canvasConfig.current.lastDrawTime = timestamp;
    scheduleAnimation();
  }

  /**
   * 다음 프레임을 그릴 시점을 예약합니다.
   * 그때까지 브라우저가 쉴 수 있도록 중간 프레임은 요청하지 않습니다.
   */
  function scheduleAnimation(): void {
    const { frameDuration } = canvasConfig.current;
    const interval = Math.min(DRAW_INTERVAL_MS, frameDuration * MAX_FRAMES_PER_DRAW);

    canvasConfig.current.timeoutId = window.setTimeout(() => {
      canvasConfig.current.animationFrameId = window.requestAnimationFrame(animateParticles);
    }, interval - frameDuration);
  }

  /**
   * 파티클을 애니메이션합니다.
   * 프레임을 건너뛴 경우, 그동안 파티클이 이동할 거리까지 한 번에 반영합니다.
   *
   * @param timestamp requestAnimationFrame이 전달한 현재 시각입니다.
   */
  function animateParticles(timestamp: number): void {
    const { canvasWidth, canvasHeight, particles, frameDuration, lastDrawTime } = canvasConfig.current;

    // 화면이 잠시 멈춘 경우에도 이동 거리를 계산할 때는 경과 시간을 DRAW_INTERVAL_MS * 2로 제한합니다.
    const elapsedTime = Math.min(timestamp - lastDrawTime, DRAW_INTERVAL_MS * 2);
    const frameCount = Math.round(elapsedTime / frameDuration);
    const speedRatio = getSpeedRatio(timestamp);

    for (const particle of particles) {
      for (let frame = 0; frame < frameCount; frame++) particle.move(canvasWidth, canvasHeight, speedRatio);
    }

    canvasConfig.current.lastDrawTime = timestamp;
    drawParticles();
    scheduleAnimation();
  }

  /**
   * 파티클을 그리고 흐리게 만든 뒤, 캔버스에 옮깁니다.
   */
  function drawParticles(): void {
    const { ctx, source, field, particles } = canvasConfig.current;
    if (!ctx || !source || !field) return;

    field.pixels.fill(0);

    for (const particle of particles) {
      particle.draw(field);
    }

    blurField(field);

    source.putImageData(createImageData(source, field), 0, 0);

    // 이전 프레임의 반투명한 이미지와 겹치지 않도록 새 프레임으로 교체합니다.
    ctx.globalCompositeOperation = "copy";
    ctx.drawImage(source.canvas, 0, 0, ctx.canvas.width, ctx.canvas.height);
  }

  return <canvas ref={canvasRef} {...stylex.props(style)} {...props} />;
};

/**
 * ### 블러 가중치 반환
 *
 * 모두 더하면 1이 되는 가우시안 블러의 가중치를 반환합니다.
 *
 * @returns 가운데 픽셀과 양옆 픽셀의 가중치
 */
function getBlurWeights(): number[] {
  const weights = Array.from({ length: BLUR_RADIUS * 2 + 1 }, (_, index) =>
    Math.exp(-((index - BLUR_RADIUS) ** 2) / (2 * BLUR_SIGMA ** 2)),
  );
  const total = weights.reduce((sum, weight) => sum + weight, 0);

  return weights.map((weight) => weight / total);
}

/**
 * ### 파티클을 그릴 영역 생성
 *
 * 캔버스 크기를 지정한 배율로 줄여 파티클을 그릴 영역을 만듭니다.
 *
 * @param canvasWidth 화면에 보이는 캔버스의 너비입니다.
 * @param canvasHeight 화면에 보이는 캔버스의 높이입니다.
 * @param scale 파티클을 그릴 영역에 적용할 축소 배율입니다.
 * @returns 파티클을 그릴 영역
 */
function createField(canvasWidth: number, canvasHeight: number, scale: number): ParticleField {
  const width = Math.max(1, Math.ceil(canvasWidth * scale));
  const height = Math.max(1, Math.ceil(canvasHeight * scale));

  return {
    pixels: new Float32Array(width * height * 4),
    width,
    height,
    cellWidth: canvasWidth / width,
    cellHeight: canvasHeight / height,
  };
}

/**
 * ### ImageData 생성
 *
 * 파티클을 그린 영역의 픽셀 데이터를 캔버스에 옮길 수 있도록 ImageData로 변환합니다.
 *
 * @param ctx 결과를 옮길 캔버스의 컨텍스트입니다.
 * @param field 파티클을 그린 영역입니다.
 * @returns 캔버스에 옮길 픽셀 정보
 */
function createImageData(ctx: CanvasRenderingContext2D, { pixels, width, height }: ParticleField): ImageData {
  const imageData = ctx.createImageData(width, height);

  for (let index = 0; index < pixels.length; index += 4) {
    const alpha = pixels[index + 3] || 1;

    imageData.data[index] = (pixels[index] as number) / alpha;
    imageData.data[index + 1] = (pixels[index + 1] as number) / alpha;
    imageData.data[index + 2] = (pixels[index + 2] as number) / alpha;
    imageData.data[index + 3] = (pixels[index + 3] as number) * 255;
  }

  return imageData;
}

/**
 * ### 블러 적용
 *
 * 파티클을 그린 영역을 가로와 세로로 한 번씩 흐리게 만듭니다.
 *
 * @param field 흐리게 만들 영역입니다.
 */
function blurField({ pixels, width, height }: ParticleField): void {
  const line = new Float32Array(Math.max(width, height) + BLUR_RADIUS * 2);

  for (let row = 0; row < height; row++) blurLine(pixels, row * width * 4, 4, width, line);
  for (let column = 0; column < width; column++) blurLine(pixels, column * 4, width * 4, height, line);
}

/**
 * ### 한 줄 블러 적용
 *
 * 한 줄의 픽셀에 가우시안 가중치를 적용해 흐리게 만듭니다.
 * CSS backdrop-filter처럼 가장자리 바깥은 안쪽 픽셀을 거울에 비춘 순서로 채웁니다.
 *
 * @param pixels 흐리게 만들 픽셀 배열입니다.
 * @param start 줄이 시작하는 위치입니다.
 * @param step 다음 픽셀까지의 간격입니다.
 * @param length 줄에 있는 픽셀의 수입니다.
 * @param line 원본을 잠시 담아둘 배열입니다.
 */
function blurLine(pixels: Float32Array, start: number, step: number, length: number, line: Float32Array): void {
  for (let channel = start; channel < start + 4; channel++) {
    for (let i = 0; i < length + BLUR_RADIUS * 2; i++) {
      line[i] = pixels[channel + getMirroredIndex(i - BLUR_RADIUS, length) * step] as number;
    }

    for (let i = 0; i < length; i++) {
      let sum = 0;
      for (let j = 0; j < BLUR_WEIGHTS.length; j++) sum += (line[i + j] as number) * (BLUR_WEIGHTS[j] as number);

      pixels[channel + i * step] = sum;
    }
  }
}

/**
 * ### 대칭 인덱스 반환
 *
 * 인덱스가 범위를 벗어나면 가장자리를 기준으로 대칭이 되는 범위 안의 인덱스를 구합니다.
 *
 * @param index 픽셀의 인덱스입니다.
 * @param length 한 줄의 픽셀 수입니다.
 * @returns 범위 안의 픽셀 인덱스
 */
function getMirroredIndex(index: number, length: number): number {
  const wrapped = ((index % (length * 2)) + length * 2) % (length * 2);

  return wrapped < length ? wrapped : length * 2 - 1 - wrapped;
}

export default Gradient;
