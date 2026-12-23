/**
 * Copyright 2026 Taeyoon Lee. All rights reserved.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";

import * as stylex from "@stylexjs/stylex";

import { PageFooter, PageHeader, PageSheet, ProjectItem } from "@/components";
import { Separator, Text, TextInput } from "@/elements";
import { useLiveContent } from "@/hooks";
import { cleanText } from "@/utils";

import { colors } from "../../styles/variable/colors.stylex";
import { spaces } from "../../styles/variable/spaces.stylex";

import type { ChangeEvent } from "react";
import type { ProjectsPageProps } from "./Projects.type";

// 찾아볼 보조 검색어 목록입니다.
// 한글 표기로 검색해도 영문 기술 스택을 안내하도록 매핑합니다.
// 표기가 겹치는 항목은 더 짧은 표기를 먼저 두어 의도한 스택이 우선 매칭되게 합니다.
const SUB_KEYWORDS = Object.entries({
  피그마: "Figma",
  리액트: "React",
  리액트네이티브: "React Native",
  로티: "Lottie",
  타입스크립트: "TypeScript",
  넥스트: "Next.js",
  앰플리튜드: "Amplitude",
  노드: "Node",
  테일윈드: "Tailwind",
  프로토파이: "Protopie",
  포토샵: "Photoshop",
  러스트: "Rust",
  일러스트레이터: "Illustrator",
  인디자인: "InDesign",
  스케치: "Sketch",
  애프터이펙트: "After Effects",
  파이널컷: "Final Cut Pro",
  슈파베이스: "Supabase",
  센트리: "Sentry",
  워드프레스: "WordPress",
  핵클: "Hackle",
  스위프트: "Swift",
  크로미움: "Chromium",
  웹킷: "WebKit",
  코덱스: "Codex",
  클로드: "Claude",
});

// 소속이 없는 프로젝트는 '개인 프로젝트'로 표시합니다.
// 소속 객체를 매번 새로 만들면 모든 프로젝트가 다시 렌더링되므로 같은 객체를 재사용합니다.
const PERSONAL_ORGANIZATION = { name: "개인 프로젝트" };

// 검색어를 URL에 반영하기 전에 입력이 멈추기를 기다리는 시간입니다.
const URL_UPDATE_DELAY_MS = 250;

/**
 * ### ProjectsPage
 *
 * 참여 프로젝트 목록 페이지의 루트 컴포넌트입니다.
 *
 * @param props {@link ProjectsPageProps}
 * @page
 *
 * @deprecated 이 컴포넌트 대신 `Projects.Page`를 사용하세요.
 */
const ProjectsPage = (_props: ProjectsPageProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const searchParams = useSearchParams();
  const liveContent = useLiveContent();
  const [keyword, setKeyword] = useState(searchParams.get("keyword") ?? "");
  const urlKeywordRef = useRef(keyword);
  const urlTimeoutRef = useRef<number>(undefined);
  const cleanKeyword = cleanText(keyword);
  const searchTargets = useMemo(getSearchTargets, [liveContent]);
  const projects = useMemo(getProjects, [cleanKeyword, searchTargets]);
  const subKeyword = useMemo(getSubKeyword, [keyword]);

  // 페이지가 로드되었을 때, 포커스 여부가 전달되면 검색창에 포커스를 줍니다.
  useEffect(initFocus, []);

  // URL에서 검색 파라미터를 수신합니다.
  useEffect(receiveSearchParam, [searchParams]);

  // 페이지를 벗어나면 검색어를 URL에 반영하기 위해 설정한 타이머를 취소합니다.
  useEffect(() => () => window.clearTimeout(urlTimeoutRef.current), []);

  /**
   * 페이지가 로드되었을 때, search param에 focus가 있다면 검색창에 포커스를 줍니다.
   * 이후 해당 search param을 제거합니다.
   */
  function initFocus(): void {
    if (searchParams.has("focus")) {
      // 검색창에 포커스를 줍니다.
      inputRef.current?.focus();

      // focus 파라미터를 제거합니다.
      const params = new URLSearchParams(searchParams);
      params.delete("focus");

      // 변경된 파라미터를 사용해 URL을 업데이트
      replaceSearchParams(params);
    }
  }

  /**
   * URL에서 검색 파라미터를 수신합니다.
   * URL에서 읽은 검색어가 마지막으로 반영한 검색어와 같으면, 그사이 입력한 글자가 지워지지 않도록 무시합니다.
   */
  function receiveSearchParam(): void {
    // 입력한 검색어가 searchParams에 늦게 반영될 수 있어 현재 URL에서 검색어를 직접 읽습니다.
    const keyword = new URLSearchParams(window.location.search).get("keyword") ?? "";
    if (keyword === urlKeywordRef.current) return;

    window.clearTimeout(urlTimeoutRef.current);
    urlKeywordRef.current = keyword;
    setKeyword(keyword);
  }

  /**
   * URL의 검색 파라미터를 바꿉니다.
   * 서버에서 새로 받아올 내용이 없으므로 라우터를 거치지 않고, 방문 기록을 추가하지 않도록 현재 기록의 URL만 바꿉니다.
   *
   * @param params 새로운 검색 파라미터입니다.
   */
  function replaceSearchParams(params: URLSearchParams): void {
    window.history.replaceState(null, "", `?${params.toString()}`);
  }

  /**
   * 프로젝트별로 검색에 사용할 텍스트를 미리 정제해 반환합니다.
   * 검색 대상은 프로젝트 이름, 소속, 역할, 기술 스택입니다.
   *
   * @returns 각 프로젝트와 해당 프로젝트의 검색용 텍스트를 묶은 목록
   */
  function getSearchTargets() {
    return [...liveContent.projects, ...liveContent.sideProjects].map((project) => ({
      project,
      // 정제한 검색어에는 줄바꿈이 없으므로, 항목을 줄바꿈으로 구분하면 서로 다른 항목에 걸쳐 검색되지 않습니다.
      text: [project.title, project.organization?.name ?? "", project.role ?? "", ...(project.techStacks ?? [])]
        .map(cleanText)
        .join("\n"),
    }));
  }

  /**
   * 프로젝트 목록을 반환합니다.
   * 검색 처리 또한 함께 수행합니다.
   *
   * @returns 프로젝트 목록
   */
  function getProjects() {
    return searchTargets.filter(({ text }) => text.includes(cleanKeyword)).map(({ project }) => project);
  }

  /**
   * 검색어를 포함하는 기술 스택이 있는지 확인합니다.
   *
   * @param techStacks 확인할 기술 스택입니다.
   * @returns 검색어를 포함하는 기술 스택이 있는지 여부
   */
  function hasSearchedTechStack(techStacks: string[] | undefined): boolean {
    return !!techStacks?.some((techStack) => cleanText(techStack).includes(cleanKeyword));
  }

  /**
   * 보조 검색 키워드를 반환합니다.
   *
   * @returns 보조 검색 키워드
   */
  function getSubKeyword(): string | undefined {
    // 검색어가 없으면 아무것도 반환하지 않습니다.
    if (!keyword) return;

    // 보조 검색어를 찾습니다.
    const subKeyword = SUB_KEYWORDS.find(([key]) => cleanText(key).includes(cleanKeyword));

    // 보조 검색어가 1개라면 반환합니다.
    return subKeyword?.[1];
  }

  /**
   * 검색어가 변경되었을 때 호출되는 함수입니다.
   * 검색 결과는 바로 바꾸고, URL은 입력이 멈춘 뒤에 바꿉니다.
   *
   * @param event - 검색어 변경 이벤트
   */
  function handleKeywordChange(event: ChangeEvent<HTMLInputElement>): void {
    const keyword = event.target.value;

    // 검색어를 상태에 반영합니다.
    setKeyword(keyword);

    // 검색어를 URL에 반영합니다.
    // 글자마다 반영하면 Safari가 허용하는 횟수를 넘어 오류가 날 수 있으므로, 입력이 멈추면 한 번만 반영합니다.
    window.clearTimeout(urlTimeoutRef.current);
    urlTimeoutRef.current = window.setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      params.set("keyword", keyword);

      urlKeywordRef.current = keyword;
      replaceSearchParams(params);
    }, URL_UPDATE_DELAY_MS);
  }

  /**
   * 검색어 입력창에서 엔터키를 눌렀을 때, 포커스를 해제합니다.
   *
   * @param event - 키보드 이벤트
   */
  function handleKeydown(event: React.KeyboardEvent<HTMLInputElement>): void {
    // 엔터키를 눌렀을 때, 포커스를 해제합니다.
    // 한글 조합 중일때는 생략합니다.
    if (event.key === "Enter" && !event.nativeEvent.isComposing) {
      inputRef.current?.blur();
    }
  }

  return (
    <Suspense fallback={null}>
      <PageSheet>
        <PageHeader
          title="프로젝트"
          below={
            <TextInput
              ref={inputRef}
              value={keyword}
              onChange={handleKeywordChange}
              onKeyDown={handleKeydown}
              aria-label="프로젝트 검색"
              placeholder={`${projects.length}개의 프로젝트`}
              style={styles.searchBar}
            />
          }
        />
        {subKeyword && (
          <Text color={colors.contentGrayA2} style={styles.subKeywordGuide}>
            혹시{" "}
            <Link
              href={{ pathname: "/project", query: { keyword: subKeyword } }}
              scroll={false}
              replace={true}
              {...stylex.props(styles.subKeyword)}
            >
              {subKeyword}
            </Link>
            를 검색하셨나요?
          </Text>
        )}

        {projects.length > 0 ? (
          <ul {...stylex.props(styles.scroll)}>
            {projects.map((project) => (
              <li key={project.title}>
                <ProjectItem
                  title={project.title}
                  role={project.role}
                  organization={project.organization ?? PERSONAL_ORGANIZATION}
                  techStacks={project.techStacks}
                  summary={project.summary}
                  period={project.period}
                  duration={project.duration}
                  thumbnail={project.thumbnail}
                  link={project.link}
                  searchKeyword={keyword && hasSearchedTechStack(project.techStacks) ? keyword : undefined}
                />
              </li>
            ))}
          </ul>
        ) : (
          <div {...stylex.props(styles.scroll, styles.empty)}>
            <Text color={colors.contentGrayA3}>검색 결과가 없습니다.</Text>
          </div>
        )}
        <Separator />
        <PageFooter />
      </PageSheet>
    </Suspense>
  );
};

const MOBILE = "@media (max-width: 640px)";
// const TABLET = "@media (min-width: 640px) and (max-width: 980px)";
const styles = stylex.create({
  searchBar: {
    display: "flex",
    flexDirection: "column",
    marginLeft: spaces.paddingHorizontal,
    marginRight: spaces.paddingHorizontal,
    marginTop: 8,
    marginBottom: 12,
  },
  subKeywordGuide: {
    marginLeft: spaces.paddingHorizontal,
    marginRight: spaces.paddingHorizontal,
    marginTop: 8,
    marginBottom: 12,
  },
  subKeyword: {
    textDecoration: {
      default: "none",
      ":hover": "underline",
    },
    textDecorationColor: colors.contentGrayA2,
    color: colors.contentGrayA1,
  },
  scroll: {
    flexGrow: 1,
  },
  empty: {
    alignItems: "center",
    paddingTop: {
      default: 32,
      [MOBILE]: 16,
    },
    paddingBottom: {
      default: 32,
      [MOBILE]: 16,
    },
    paddingLeft: spaces.paddingHorizontal,
    paddingRight: spaces.paddingHorizontal,
  },
});

export default ProjectsPage;
