/**
 * Copyright 2026 Taeyoon Lee. All rights reserved.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { existsSync } from "node:fs";
import { resolve } from "node:path";

import { regularDownloadLinks, specificDownloadLinks } from "../src/configs/download.ts";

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
