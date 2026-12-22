/**
 * Copyright 2026 Taeyoon Lee. All Rights Reserved.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { NextResponse, type NextRequest } from "next/server";

import { regularDownloadLinks, specificDownloadLinks } from "@/configs";
import { isOpenGraphBot } from "@/utils";

import { createOpenGraphResponse } from "@/utils/openGraphResponse";

interface DownloadRouteProps {
  params: Promise<{ path: string[] }>;
}

/**
 * ### 다운로드 링크 프리뷰
 *
 * 설정에 등록된 다운로드 링크의 오픈그래프를 링크 프리뷰 봇에 제공합니다.
 * 그 외의 요청에는 `next.config.mjs`의 rewrites에 따라 정적 파일로 응답하므로 이 핸들러를 거치지 않습니다.
 *
 * @param request 요청 객체입니다.
 * @param props 다운로드 라우트 프로퍼티입니다.
 * @returns 오픈그래프를 담은 응답 또는 다운로드 링크를 찾을 수 없다는 응답입니다.
 */
export async function GET(request: NextRequest, props: DownloadRouteProps): Promise<Response> {
  const { path } = await props.params;
  const downloadPath = `/download/${path.join("/")}`;
  const downloadLink =
    getLinkValue(regularDownloadLinks, downloadPath) ?? getLinkValue(specificDownloadLinks, downloadPath);

  if (!downloadLink || !isOpenGraphBot(request.headers.get("user-agent"))) {
    return new NextResponse(null, { status: 404 });
  }

  return createOpenGraphResponse(request.nextUrl.pathname, downloadLink.openGraph);
}

/**
 * ### 링크 값 반환
 *
 * 다운로드 링크 목록에 요청 경로가 존재하면 연결된 파일명을 반환합니다.
 *
 * @param links 다운로드 링크 목록입니다.
 * @param path 요청 경로입니다.
 * @returns 연결된 파일명입니다.
 */
function getLinkValue<T>(links: Record<string, T>, path: string): T | undefined {
  return Object.hasOwn(links, path) ? links[path] : undefined;
}
