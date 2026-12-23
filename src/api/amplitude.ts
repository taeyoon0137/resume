/**
 * Copyright 2026 Taeyoon Lee. All rights reserved.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type * as AmplitudeSdk from "@amplitude/analytics-browser";

/**
 * ### Amplitude API 키
 *
 * 환경별 Amplitude 프로젝트의 API 키입니다.
 * 개발 환경과 프로덕션 환경의 키를 환경 변수로 분리해 주입합니다.
 * 키가 없는 환경에서는 초기화를 건너뜁니다.
 */
const AMPLITUDE_API_KEY = process.env.NEXT_PUBLIC_AMPLITUDE_API_KEY;

/**
 * ### Amplitude SDK
 *
 * 초기화된 SDK를 반환하는 Promise입니다.
 * 개발 환경의 StrictMode 등으로 effect가 중복 실행되어도
 * SDK가 두 번 초기화되지 않도록 합니다.
 * SDK를 불러오지 못하면 sdk를 비워 두고 다음 이벤트를 보낼 때 다시 불러옵니다.
 */
let sdk: Promise<typeof AmplitudeSdk | undefined> | undefined;

/**
 * ### Amplitude 초기화
 *
 * Amplitude 브라우저 SDK를 불러와 초기화합니다.
 * SDK는 첫 화면에 필요하지 않으므로 초기화할 때 따로 불러옵니다.
 * 페이지 뷰, 세션, 유입 경로 등을 자동으로 수집합니다.
 * 클라이언트에서 마운트 이후 한 번만 호출합니다.
 */
export function initAmplitude(): void {
  if (sdk || !AMPLITUDE_API_KEY) return;

  sdk = loadAmplitude(AMPLITUDE_API_KEY).catch(() => {
    sdk = undefined;
    return undefined;
  });
}

/**
 * ### Amplitude 불러오기
 *
 * SDK를 불러와 초기화합니다.
 *
 * @param apiKey Amplitude 프로젝트의 API 키입니다.
 * @returns 초기화된 SDK
 */
async function loadAmplitude(apiKey: string): Promise<typeof AmplitudeSdk> {
  const amplitude = await import("@amplitude/analytics-browser");

  amplitude.init(apiKey, {
    autocapture: {
      attribution: true,
      fileDownloads: true,
      formInteractions: true,
      pageViews: true,
      sessions: true,
      // 요소 클릭 단위 수집은 이벤트 양이 많아 사용하지 않습니다.
      elementInteractions: false,
    },
  });

  return amplitude;
}

/**
 * ### Amplitude 이벤트 전송
 *
 * Amplitude로 단일 이벤트를 전송합니다.
 * 초기화 전에 전송한 이벤트는 SDK 큐에 쌓인 채 소비되지 않으므로,
 * 초기화가 끝난 뒤 전송합니다. SDK를 불러오지 못했다면 다시 불러옵니다.
 *
 * @param event 전송할 이벤트 이름입니다.
 * @param properties 이벤트 프로퍼티입니다.
 */
export function trackAmplitudeEvent(event: string, properties?: Record<string, unknown>): void {
  initAmplitude();
  sdk?.then((amplitude) => amplitude?.track(event, properties));
}

/**
 * ### Amplitude 이벤트 즉시 전송
 *
 * SDK 큐에 쌓인 이벤트를 자동 전송 주기를 기다리지 않고 즉시 전송합니다.
 * 리다이렉트처럼 페이지 이탈이 예정된 상황에서 호출합니다.
 *
 * @returns 전송을 시작하면 이행되는 Promise
 */
export async function flushAmplitudeEvents(): Promise<void> {
  const amplitude = await sdk;

  amplitude?.flush();
}
