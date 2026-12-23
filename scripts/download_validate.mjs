/**
 * Copyright 2026 Taeyoon Lee. All rights reserved.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { existsSync } from "node:fs";
import { resolve } from "node:path";

import { regularDownloadLinks, specificDownloadLinks } from "../src/configs/download.ts";
import { OPEN_GRAPH_BOT_PATTERN } from "../src/constants/openGraph.ts";

const downloadFilePaths = [
  ...new Set(
    [...Object.values(regularDownloadLinks), ...Object.values(specificDownloadLinks)].map((link) => link.filePath),
  ),
];
const invalidDownloadFilePaths = downloadFilePaths.filter((filePath) => !filePath.startsWith("/files/"));
const missingDownloadFilePaths = downloadFilePaths.filter((filePath) => !existsSync(resolve("public", `.${filePath}`)));

if (invalidDownloadFilePaths.length > 0) {
  throw new Error(`다운로드 원본 경로는 /files/로 시작해야 합니다: ${invalidDownloadFilePaths.join(", ")}`);
}

if (missingDownloadFilePaths.length > 0) {
  throw new Error(`다운로드 원본 파일을 찾을 수 없습니다: ${missingDownloadFilePaths.join(", ")}`);
}

// 앱 안에서 링크를 연 사람과 그 앱의 링크 프리뷰 봇이 보내는 User-Agent의 일부입니다.
const inAppBrowsers = [
  "KAKAOTALK/26.8.1 (INAPP)",
  "Safari Line/26.19.0",
  "NAVER(inapp; search; 2100; 12.24.65; 15)",
  "DaumApps/8.4.2 DaumDevice/mobile",
  "Mobile/15E148 WhatsApp/2.24.10.78",
];
const previewBots = ["kakaotalk-scrap/1.0", "line-poker/1.0", "Yeti/1.1", "Daum/4.1", "WhatsApp/2.23.20.0"];
const misjudgedUserAgents = [
  ...inAppBrowsers.filter((userAgent) => OPEN_GRAPH_BOT_PATTERN.test(userAgent)),
  ...previewBots.filter((userAgent) => !OPEN_GRAPH_BOT_PATTERN.test(userAgent)),
];

if (misjudgedUserAgents.length > 0) {
  throw new Error(`링크 프리뷰 봇 패턴이 사람과 봇을 잘못 구분합니다: ${misjudgedUserAgents.join(", ")}`);
}
