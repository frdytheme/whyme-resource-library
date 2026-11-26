"use client";

import { useState } from "react";
import { GuideImageCarousel } from "@/components/GuideImageCarousel";
import { VideoGuide } from "@/types/resource";

type GuideImage = {
  src: string;
  displaySrc?: string;
  alt: string;
  label: string;
  width: number;
  height: number;
  displayWidth?: number;
  displayHeight?: number;
};

export type GuideImageGroup = {
  id: string;
  label: string;
  images: GuideImage[];
  prerequisite?: { groupId: string; message: string };
  supplementalVideos?: VideoGuide[];
};

type GuideImageTabsProps = {
  groups: GuideImageGroup[];
  videoGuides?: VideoGuide[];
  initialTabId?: string;
  initialImageIndex?: number;
};

type GuideTab =
  | {
      id: string;
      label: string;
      type: "image";
      group: GuideImageGroup;
    }
  | {
      id: string;
      label: string;
      type: "video";
      video: VideoGuide;
    };

export function GuideImageTabs({
  groups,
  videoGuides = [],
  initialTabId,
  initialImageIndex = 0,
}: GuideImageTabsProps) {
  const visibleGroups = groups.filter((group) => group.images.length > 0);
  const visibleVideos = videoGuides
    .map((video) => ({
      ...video,
      url: video.url.trim(),
    }))
    .filter((video) => video.url.length > 0);
  const videoTabs = visibleVideos.map((video, index) => ({
          id: `video-${index}`,
          label: video.afterGroupId || visibleVideos.length > 1 ? video.title : "영상 가이드",
          type: "video" as const,
          video,
        }));
  const tabs: GuideTab[] = [
    ...videoTabs.filter((tab) => !visibleGroups.some((group) => group.id === tab.video.afterGroupId)),
    ...visibleGroups.flatMap((group): GuideTab[] => [{
      id: group.id,
      label: group.label,
      type: "image" as const,
      group,
    }, ...videoTabs.filter((tab) => tab.video.afterGroupId === group.id)]),
  ];
  const initialActiveTabId = tabs.some((tab) => tab.id === initialTabId)
    ? initialTabId
    : tabs[0]?.id;
  const [activeTabId, setActiveTabId] = useState(initialActiveTabId ?? "");

  if (tabs.length === 0) {
    return null;
  }

  const activeTab = tabs.find((tab) => tab.id === activeTabId) ?? tabs[0];

  function activateTab(tabId: string) {
    setActiveTabId(tabId);
  }

  function getTabHref(tabId: string) {
    const params = new URLSearchParams(
      typeof window === "undefined" ? "" : window.location.search,
    );
    params.set("guide", tabId);
    params.delete("image");
    return `?${params.toString()}`;
  }

  if (tabs.length === 1) {
    return activeTab.type === "image" ? (
      <ImageGuidePanel
        group={activeTab.group}
        initialIndex={initialImageIndex}
      />
    ) : (
      <VideoGuidePanel video={activeTab.video} />
    );
  }

  return (
    <section className="mb-0">
      <div className="mb-3 flex flex-wrap gap-2" role="tablist" aria-label="가이드 보기 방식">
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab.id;

          return (
            <a
              key={tab.id}
              href={`?guide=${encodeURIComponent(tab.id)}`}
              role="tab"
              aria-selected={isActive}
              onClick={(event) => {
                event.preventDefault();
                activateTab(tab.id);
                window.history.replaceState(null, "", getTabHref(tab.id));
              }}
              onTouchStart={() => {
                activateTab(tab.id);
              }}
              onPointerDown={(event) => {
                if (event.pointerType === "touch") {
                  activateTab(tab.id);
                }
              }}
              className={`touch-manipulation rounded-lg border px-3 py-2 text-sm font-semibold transition ${
                isActive
                  ? "border-[#FF6B35] bg-[#FF6B35] text-white shadow-sm"
                  : "border-orange-100 bg-white text-stone-700 hover:border-[#FF6B35]"
              }`}
            >
              {tab.label}
            </a>
          );
        })}
      </div>

      {activeTab.type === "image" && activeTab.group.prerequisite ? (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3 border-l-2 border-[#0A7C6E] bg-white px-4 py-3">
          <p className="text-sm leading-6 text-stone-600">
            {activeTab.group.prerequisite.message}
          </p>
          <button
            type="button"
            onClick={() => {
              const target = activeTab.group.prerequisite!.groupId;
              activateTab(target);
              window.history.replaceState(null, "", getTabHref(target));
            }}
            className="inline-flex max-w-full cursor-pointer items-center justify-center rounded-lg border border-[#0A7C6E] bg-[#0A7C6E] px-4 py-2.5 text-center text-sm font-semibold leading-5 text-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-[#075F54] hover:bg-[#075F54] hover:shadow-md active:translate-y-0 active:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A7C6E] motion-reduce:transform-none motion-reduce:transition-none"
          >
            기본 연결 확인하기
          </button>
        </div>
      ) : null}

      {activeTab.type === "image" ? (
        <ImageGuidePanel
          key={activeTab.id}
          group={activeTab.group}
          initialIndex={initialImageIndex}
        />
      ) : (
        <VideoGuidePanel video={activeTab.video} />
      )}
    </section>
  );
}

function ImageGuidePanel({ group, initialIndex }: { group: GuideImageGroup; initialIndex: number }) {
  return (
    <>
      <GuideImageCarousel images={group.images} guideId={group.id} initialIndex={initialIndex} />
      {group.supplementalVideos?.filter((video) => video.url.trim()).map((video) => (
        <div key={video.url} className="mt-5">
          <VideoGuidePanel video={video} />
        </div>
      ))}
    </>
  );
}

function VideoGuidePanel({ video }: { video: VideoGuide }) {
  const embedUrl = getYoutubeEmbedUrl(video.url);

  return (
    <article className="overflow-hidden rounded-lg border border-orange-100 bg-white shadow-sm">
      {embedUrl ? (
        <div className="aspect-video w-full bg-stone-100">
          <iframe
            src={embedUrl}
            title={video.title}
            className="h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; fullscreen; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        </div>
      ) : null}

      <div className="p-4">
        <h2 className="text-base font-semibold text-stone-950">{video.title}</h2>
        {video.description ? (
          <p className="mt-2 text-sm leading-6 text-stone-600">{video.description}</p>
        ) : null}
        <a
          href={video.url}
          target="_blank"
          rel="noreferrer"
          className="mt-4 inline-flex items-center rounded-lg border border-[#FF6B35]/25 bg-[#FFF4EE] px-4 py-2 text-sm font-semibold text-[#FF6B35] transition hover:border-[#FF6B35] hover:bg-white"
        >
          유튜브에서 보기
        </a>
      </div>
    </article>
  );
}

function getYoutubeEmbedUrl(url: string) {
  try {
    const normalizedUrl = url.startsWith("http") ? url : `https://${url}`;
    const parsedUrl = new URL(normalizedUrl);
    const host = parsedUrl.hostname.replace(/^www\./, "");
    const videoId =
      host === "youtu.be"
        ? parsedUrl.pathname.slice(1)
        : parsedUrl.searchParams.get("v");

    if (!videoId) {
      return null;
    }

    return `https://www.youtube.com/embed/${videoId}?fs=1`;
  } catch {
    return null;
  }
}
