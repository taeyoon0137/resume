/**
 * Copyright 2026 Taeyoon Lee. All Rights Reserved.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { Particle, ParticleField } from "./classes";
import type { Props } from "@/types";

/**
 * ### Gradient 프로퍼티
 *
 * Gradient 컴포넌트의 프로퍼티를 정의합니다.
 */
export interface GradientProps extends Props<HTMLCanvasElement> {
  /**
   * ### 그라디언트 색상
   *
   * 그라데이션에 사용할 색상을 #RRGGBB 형식으로 정의합니다.
   */
  colors: string[];

  /**
   * ### 블러
   *
   * 그라데이션에 적용할 블러의 강도를 정의합니다.
   * CSS blur()와 마찬가지로 px 단위로 지정합니다.
   */
  blur: number;
}

/**
 * ### 캔버스 설정
 *
 * 캔버스의 설정을 정의합니다.
 * ref를 통해 공유하되, 리렌더를 발생시키지 않도록 합니다.
 */
export interface CanvasConfig {
  /**
   * ### 캔버스 너비
   *
   * 렌더링 될 캔버스의 너비를 정의합니다.
   */
  canvasWidth: number;

  /**
   * ### 캔버스 높이
   *
   * 렌더링 될 캔버스의 높이를 정의합니다.
   */
  canvasHeight: number;

  /**
   * ### 입자 배열
   *
   * 렌더링 되고 있는 입자의 배열을 기록합니다.
   */
  particles: Particle[];

  /**
   * ### 최소 반지름
   *
   * 입자의 최소 반지름을 정의합니다.
   */
  minRadius: number;

  /**
   * ### 최대 반지름
   *
   * 입자의 최대 반지름을 정의합니다.
   */
  maxRadius: number;

  /**
   * ### 애니메이션 프레임 ID
   *
   * 현재 실행 중인 requestAnimationFrame의 ID를 기록합니다.
   * 클린업 시 이 ID를 사용하여 프레임 루프를 정지합니다.
   */
  animationFrameId: number;

  /**
   * ### 타이머 ID
   *
   * 다음 프레임을 그리기 위해 설정한 setTimeout의 ID를 기록합니다.
   */
  timeoutId: number;

  /**
   * ### 애니메이션 시작 시각
   *
   * 속도 변조 주기의 기준이 되는 requestAnimationFrame 타임스탬프입니다.
   */
  animationStartTime: number | null;

  /**
   * ### 프레임 시각
   *
   * 화면 주사율을 계산하기 위해 프레임마다 기록한 시각입니다.
   */
  frameTimes: number[];

  /**
   * ### 프레임 시간
   *
   * 한 프레임이 화면에 표시되는 시간(ms)입니다.
   */
  frameDuration: number;

  /**
   * ### 마지막으로 그린 시각
   *
   * 마지막 프레임을 그릴 때 requestAnimationFrame이 전달한 타임스탬프입니다.
   */
  lastDrawTime: number;

  /**
   * ### 캔버스 2D 컨텍스트
   *
   * 매 프레임 getContext("2d") 호출을 피하기 위해 캐시합니다.
   */
  ctx: CanvasRenderingContext2D | null;

  /**
   * ### 원본 캔버스 2D 컨텍스트
   *
   * 그라데이션을 화면 크기로 확대하기 전에 그려 두는 작은 캔버스의 2D 컨텍스트입니다.
   */
  source: CanvasRenderingContext2D | null;

  /**
   * ### 입자를 그릴 영역
   *
   * 그라데이션을 캔버스에 옮기기 전에 입자를 그릴 영역입니다.
   */
  field: ParticleField | null;
}
