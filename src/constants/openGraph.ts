/**
 * Copyright 2026 Taeyoon Lee. All rights reserved.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

/**
 * ### 링크 프리뷰 봇 패턴
 *
 * 검색엔진과 링크 프리뷰 봇의 User-Agent를 찾는 패턴입니다.
 * 카카오톡, 라인, 네이버, 다음 앱에서 링크를 연 사람의 User-Agent에도 앱 이름이 들어갑니다.
 * 사람에게 파일 대신 프리뷰 문서를 보내지 않도록 앱 이름이 아닌 봇 이름으로 찾습니다.
 * `next.config.mjs`가 이 파일을 직접 불러오므로 다른 모듈을 가져오지 않습니다.
 */
export const OPEN_GRAPH_BOT_PATTERN =
  /ads-naver|applebot|baiduspider|bingbot|bot|crawl|daum\/|daumoa|discordbot|duckduckbot|facebookexternalhit|facebot|google-inspectiontool|googlebot|googleother|kakaotalk-scrap|line-poker|linkedinbot|preview|slackbot|slurp|spider|telegrambot|twitterbot|^whatsapp\/|yeti|yandexbot/i;
