/**
 * Copyright 2026 Taeyoon Lee. All rights reserved.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

/**
 * ### RGB 색상
 *
 * 빨강, 초록, 파랑을 차례로 담은 색상입니다.
 */
export type RGB = [red: number, green: number, blue: number];

/**
 * ### 입자를 그릴 영역
 *
 * 입자를 그릴 축소된 픽셀 배열과 각 픽셀이 화면에서 차지하는 크기를 정의합니다.
 */
export interface ParticleField {
  /**
   * ### 픽셀 배열
   *
   * 픽셀마다 빨강, 초록, 파랑, 불투명도를 차례로 담습니다.
   * 빨강, 초록, 파랑은 각각 0~255 범위의 값에 불투명도를 곱해 저장하고, 불투명도는 0~1 범위의 값으로 저장합니다.
   */
  pixels: Float32Array;

  /**
   * ### 가로 픽셀 수
   */
  width: number;

  /**
   * ### 세로 픽셀 수
   */
  height: number;

  /**
   * ### 픽셀의 너비
   *
   * 픽셀 하나가 화면에서 차지하는 너비(px)입니다.
   */
  cellWidth: number;

  /**
   * ### 픽셀의 높이
   *
   * 픽셀 하나가 화면에서 차지하는 높이(px)입니다.
   */
  cellHeight: number;
}

/**
 * ### Particle 인터페이스
 *
 * 그라디언트를 만들 각 입자의 인터페이스를 정의합니다.
 */
export interface IParticle {
  /**
   * ### x좌표
   *
   * 현재의 x좌표를 정의합니다.
   *
   * @private
   */
  x: number;

  /**
   * ### y좌표
   *
   * 현재의 y좌표를 정의합니다.
   *
   * @private
   */
  y: number;

  /**
   * ### 반지름
   *
   * 입자의 반지름을 정의합니다.
   *
   * @private
   */
  radius: number;

  /**
   * ### RGB 값
   *
   * 입자의 색상을 정의합니다.
   *
   * @private
   */
  rgb: RGB;

  /**
   * ### x축 속도
   *
   * x축으로의 속도를 정의합니다.
   *
   * @private
   */
  vx: number;

  /**
   * ### y축 속도
   *
   * y축으로의 속도를 정의합니다.
   *
   * @private
   */
  vy: number;

  /**
   * ### 사인 값
   *
   * 입자의 애니메이션 움직임을 제어할 사인 값을 정의합니다.
   *
   * @private
   */
  sinValue: number;

  /**
   * ### 입자 이동
   *
   * 입자를 움직입니다.
   *
   * @param canvasWidth - 캔버스 너비
   * @param canvasHeight - 캔버스 높이
   * @param speedRatio - 현재 프레임에 적용할 속도 계수
   */
  move(canvasWidth: number, canvasHeight: number, speedRatio: number): void;

  /**
   * ### 입자 그리기
   *
   * 입자를 그립니다.
   *
   * @param field - 입자를 그릴 영역
   */
  draw(field: ParticleField): void;
}
