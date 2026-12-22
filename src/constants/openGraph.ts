/**
 * Copyright 2026 Taeyoon Lee. All Rights Reserved.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

/**
 * ### 링크 프리뷰 봇 패턴
 *
 * 검색엔진과 링크 프리뷰 봇의 User-Agent를 찾는 패턴입니다.
 * `next.config.mjs`가 이 파일을 직접 불러오므로 다른 모듈을 가져오지 않습니다.
 */
export const OPEN_GRAPH_BOT_PATTERN =
  /applebot|baiduspider|bingbot|bot|crawl|daum|discordbot|duckduckbot|facebookexternalhit|facebot|google-inspectiontool|googlebot|googleother|kakaotalk|line|linkedinbot|naver|preview|slackbot|slurp|spider|telegrambot|twitterbot|whatsapp|yeti|yandexbot/i;
