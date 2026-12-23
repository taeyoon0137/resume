/**
 * Copyright 2026 Taeyoon Lee. All rights reserved.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { parse } from "node:path";

import { regularDownloadLinks, simpleDownloadLinks, specificDownloadLinks } from "./src/configs/download.ts";
import { OPEN_GRAPH_BOT_PATTERN } from "./src/constants/openGraph.ts";

const __dirname = new URL(".", import.meta.url).pathname;
const noIndexValue = "noindex, nofollow, noarchive";

// User-Agent로 링크 프리뷰 봇의 요청인지 확인합니다.
// 헤더 조건은 대소문자를 구분하므로 패턴의 각 소문자에 해당하는 대문자도 함께 넣습니다.
const botCondition = {
  type: "header",
  key: "user-agent",
  value: `.*(?:${OPEN_GRAPH_BOT_PATTERN.source.replace(/[a-z]/g, (letter) => `[${letter}${letter.toUpperCase()}]`)}).*`,
};

// 다운로드 URL에 regular=1이 있으면 버전 표기를 뺀 파일명을 요청한 것으로 봅니다.
const regularCondition = { type: "query", key: "regular", value: "1" };

// 함수를 거치지 않고 정적 파일로 응답할 다운로드 경로입니다. 링크 프리뷰 봇의 요청만 라우트 핸들러로 보냅니다.
// `/download/portfolio`는 다운로드를 시작하는 페이지이므로 제외합니다.
const downloads = [
  ...Object.entries(regularDownloadLinks)
    .filter(([source]) => source !== simpleDownloadLinks.portfolio.destination)
    .map(([source, { filePath, fileName }]) => ({
      source,
      filePath,
      fileName: removeVersion(fileName),
      missing: [botCondition],
    })),
  ...Object.entries(specificDownloadLinks).flatMap(([source, { filePath, fileName }]) => [
    { source, filePath, fileName, missing: [botCondition, regularCondition] },
    { source, filePath, fileName: removeVersion(fileName), has: [regularCondition], missing: [botCondition] },
  ]),
];

// Content-Security-Policy 후보 정책입니다.
// 인라인 스크립트(테마 초기화, 구조화 데이터)와 GA gtag, StyleX 스타일 주입 때문에
// script/style에는 'unsafe-inline'이 필요합니다. 우선 Report-Only로 적용해
// 실제 차단 없이 위반을 수집하며 정책을 검증합니다.
// 허용 출처: GA(googletagmanager.com, *.google-analytics.com), Amplitude(*.amplitude.com),
// Pretendard 폰트/CSS(cdn.jsdelivr.net). 이미지·OG·썸네일은 모두 자체 호스팅입니다.
const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com",
  "style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net",
  "font-src 'self' https://cdn.jsdelivr.net data:",
  "img-src 'self' data: blob: https://www.googletagmanager.com https://*.google-analytics.com",
  "connect-src 'self' https://www.googletagmanager.com https://*.google-analytics.com https://*.amplitude.com",
  "frame-src 'self'",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
].join("; ");
/**
 * ### Next.js 설정
 *
 * Next.js 설정을 지정합니다.
 *
 * @type {import('next').NextConfig}
 */
const nextConfig = {
  // Next.js 개발 서버가 AGENTS.md에 안내 문구를 자동으로 추가하지 않도록 합니다.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
    // 화면을 이동할 때 새 제목이 도착하기 전까지 문서 제목이 비지 않도록 합니다.
    // 제목이 비면 스크린 리더와 방문 분석이 잘못된 제목을 읽습니다. (vercel/next.js#102582)
    optimisticRouting: false,
  },
  env: {
    // 빌드 시점 날짜를 서버와 클라이언트 번들에 동일하게 주입합니다.
    // 재직 기간 등 날짜 의존 값의 hydration 기준값으로 사용됩니다.
    NEXT_PUBLIC_BUILD_DATE: new Date().toISOString(),
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Content-Security-Policy-Report-Only", value: contentSecurityPolicy },
        ],
      },
      ...downloads.map(({ source, fileName, has, missing }) => ({
        source,
        has,
        missing,
        headers: [
          { key: "Cache-Control", value: "public, max-age=3600, s-maxage=86400, must-revalidate" },
          { key: "Content-Disposition", value: createContentDisposition(fileName) },
          { key: "Vary", value: "User-Agent" },
          { key: "X-Robots-Tag", value: noIndexValue },
        ],
      })),
      { source: "/files/:path*", headers: [{ key: "X-Robots-Tag", value: noIndexValue }] },
    ];
  },
  async redirects() {
    // 간단 다운로드 링크에 별도의 오픈그래프가 없으면 대상 URL로 바로 리다이렉트합니다.
    // `/portfolio`는 다운로드를 시작하는 페이지이므로 링크 프리뷰 봇의 요청만 리다이렉트합니다.
    return Object.entries(simpleDownloadLinks)
      .filter(([, { openGraph }]) => !openGraph)
      .map(([path, { destination }]) => ({
        source: `/${path}`,
        has: path === "portfolio" ? [botCondition] : undefined,
        destination,
        permanent: false,
      }));
  },
  async rewrites() {
    return downloads.map(({ source, filePath, has, missing }) => ({ source, has, missing, destination: filePath }));
  },
  outputFileTracingRoot: __dirname,
  webpack(config) {
    config.module.rules.push({
      test: /\.svg$/,
      use: ["./scripts/svg_loader.mjs"],
    });

    return config;
  },
};

export default nextConfig;

/**
 * ### 버전 제거
 *
 * 확장자 앞의 버전 표기를 다운로드 파일명에서 제거합니다.
 *
 * @param {string} fileName 버전 표기가 붙은 파일명입니다.
 * @returns {string} 버전 표기가 제거된 파일명입니다.
 */
function removeVersion(fileName) {
  const { ext, name } = parse(fileName);

  return `${name.replace(/_[^_]+$/, "")}${ext}`;
}

/**
 * ### Content-Disposition 생성
 *
 * ASCII fallback과 UTF-8 파일명을 포함한 attachment 헤더 값을 생성합니다.
 *
 * @param {string} fileName 다운로드 파일명입니다.
 * @returns {string} Content-Disposition 헤더 값입니다.
 */
function createContentDisposition(fileName) {
  const fallbackFileName = fileName.replaceAll("–", "-").replaceAll(/[^ -~]/g, "_");

  return `attachment; filename="${fallbackFileName}"; filename*=UTF-8''${encodeURIComponent(fileName)}`;
}
