import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { GuideImageGroup, GuideImageTabs } from "@/components/GuideImageTabs";
import {
  ResourceReturnIconButton,
  ResourceReturnTextLink,
} from "@/components/ResourceReturnControls";
import { packages } from "@/data/packages";
import { visibleResources } from "@/data/visibleResources";
import { Resource, ResourcePackage } from "@/types/resource";

type ResourceDetailPageProps = {
  params: Promise<{
    id: string;
  }>;
  searchParams?: Promise<{
    from?: string;
    guide?: string;
    image?: string;
    package?: string;
  }>;
};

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

const categoryLabels: Record<Resource["category"], string> = {
  platform_safety: "플랫폼 안전 설정",
  checklist_contract: "체크리스트·협약서",
  healthy_media_culture: "건강한 미디어 문화",
};

const categoryBadgeStyles: Record<Resource["category"], string> = {
  platform_safety: "bg-[#FF6B35]/10 text-[#FF6B35]",
  checklist_contract: "bg-[#0A7C6E]/10 text-[#0A7C6E]",
  healthy_media_culture: "bg-[#F59E0B]/15 text-[#B86600]",
};

const guideGroupLabels: Record<string, string> = {
  default: "이미지 가이드",
  pc: "PC 버전",
  mobile: "이미지 가이드(Phone)",
};

export function generateStaticParams() {
  return visibleResources.map((resource) => ({
    id: resource.id,
  }));
}

export async function generateMetadata({ params }: ResourceDetailPageProps): Promise<Metadata> {
  const { id } = await params;
  const resource = visibleResources.find((item) => item.id === id);

  if (!resource) {
    return {
      title: "자료를 찾을 수 없습니다",
    };
  }

  return {
    title: resource.title,
    description: resource.description,
  };
}

export default async function ResourceDetailPage({ params, searchParams }: ResourceDetailPageProps) {
  const { id } = await params;
  const resolvedSearchParams = await searchParams;
  const resource = visibleResources.find((item) => item.id === id);

  if (!resource) {
    notFound();
  }

  const guideImageGroups = getGuideImageGroups(resource);
  const downloadUrl = getAvailableDownloadUrl(resource);
  const activePackage = getActivePackage(resolvedSearchParams?.package, resource.id);
  const activePackageResources = activePackage ? getPackageResources(activePackage) : [];

  return (
    <main className="min-h-screen bg-[#FAFAFA] text-stone-950">
      <section className="border-b border-orange-100 bg-white">
        <div className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-6 lg:px-8">
          <Suspense
            fallback={
              <Link href="/resources" className="text-sm font-medium text-[#0A7C6E] hover:text-[#075F54]">
                전체 자료로 돌아가기
              </Link>
            }
          >
            <ResourceReturnTextLink />
          </Suspense>
          <div className="flex items-start justify-between gap-5">
            <div className="mt-6 max-w-3xl">
              <span
                className={`rounded-md px-2.5 py-1 text-xs font-medium ${categoryBadgeStyles[resource.category]}`}
              >
                {categoryLabels[resource.category]}
              </span>
              <h1 className="balanced-korean mt-4 text-3xl font-semibold leading-tight text-stone-950 sm:text-4xl">
                {resource.title}
              </h1>
              <p className="balanced-korean mt-4 text-base leading-7 text-stone-600">
                {resource.description}
              </p>
            </div>
            <Suspense
              fallback={
                <Link
                  href="/resources"
                  aria-label="뒤로 가기"
                  title="뒤로 가기"
                  className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-orange-100 bg-[#FAFAFA] text-stone-700 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-[#FF6B35] hover:bg-[#FFF4EE] hover:text-[#FF6B35] hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[#FF6B35]/35 focus:ring-offset-2"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    className="h-5 w-5"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                  >
                    <path d="m15 18-6-6 6-6" />
                  </svg>
                </Link>
              }
            >
              <ResourceReturnIconButton />
            </Suspense>
          </div>
        </div>
      </section>

      <section className="mx-auto grid w-full max-w-6xl gap-5 px-5 pb-16 pt-8 sm:px-6 sm:pb-20 lg:grid-cols-[minmax(0,760px)_320px] lg:items-start lg:justify-center lg:px-8">
        <div className="min-w-0">
          <GuideImageTabs
            groups={guideImageGroups}
            videoGuides={resource.videoGuides}
            initialTabId={resolvedSearchParams?.guide}
            initialImageIndex={Number(resolvedSearchParams?.image ?? 0)}
          />

          {resource.contentSections && resource.contentSections.length > 0 ? (
            <article className="mt-5 rounded-lg border border-orange-100 bg-white p-5 shadow-sm sm:p-6">
              <div className="grid gap-6">
                {resource.contentSections.map((section, index) => (
                  <section
                    key={section.title}
                    className={index === 0 ? "" : "border-t border-stone-200/70 pt-6"}
                  >
                    <h2 className="text-lg font-semibold text-stone-950">{section.title}</h2>
                    {section.comparison ? (
                      <table className="mt-4 w-full table-fixed border-collapse text-left text-sm leading-6">
                        <caption className="sr-only">{section.title}</caption>
                        <thead>
                          <tr className="border-y border-stone-200 bg-stone-50">
                            <th scope="col" className="w-[22%] break-words px-2 py-3 font-medium text-stone-500 sm:px-3">구분</th>
                            {section.comparison.columns.map((column) => (
                              <th key={column} scope="col" className="break-words px-2 py-3 font-semibold text-[#0A7C6E] sm:px-3">
                                {column}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {section.comparison.rows.map((row) => (
                            <tr key={row.label} className="border-b border-stone-200 align-top">
                              <th scope="row" className="break-words bg-stone-50/60 px-2 py-3 font-medium text-stone-700 sm:px-3">{row.label}</th>
                              {row.values.map((value, cellIndex) => (
                                <td key={cellIndex} className="break-words px-2 py-3 text-stone-600 sm:px-3">{renderStrongText(value)}</td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    ) : null}
                    <div className="mt-3 grid gap-3">
                      {section.body.map((paragraph) => (
                        <p
                          key={paragraph}
                          className="balanced-korean text-sm leading-7 text-stone-600 sm:text-base"
                        >
                          {renderStrongText(paragraph)}
                        </p>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            </article>
          ) : null}
        </div>

        <aside className="rounded-lg border border-orange-100 bg-white p-5 shadow-sm lg:sticky lg:top-6 lg:mt-[52px]">
          <dl>
            <div>
              <dt className="text-xs font-medium text-stone-500">권장 연령</dt>
              <dd className="mt-1 text-sm font-semibold text-stone-950">
                {resource.recommendedAge.join(" · ")}
              </dd>
            </div>
          </dl>

          {downloadUrl ? (
            <div className="mt-5 border-t border-orange-100 pt-5">
              <a
                href={downloadUrl}
                download
                className="inline-flex w-full items-center justify-center rounded-lg border border-[#FF6B35]/25 bg-[#FFF4EE] px-4 py-3 text-sm font-semibold text-[#FF6B35] transition hover:border-[#FF6B35] hover:bg-white"
              >
                인쇄용 PDF 다운로드
              </a>
            </div>
          ) : null}

          <div className="mt-5 border-t border-orange-100 pt-5">
            <h2 className="text-sm font-semibold text-stone-950">태그</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {resource.tags.map((tag) => (
                <span key={tag} className="rounded-md border border-[#F59E0B]/35 px-2.5 py-1 text-xs text-stone-600">
                  {tag}
                </span>
              ))}
            </div>
          </div>

          {activePackage ? (
            <div className="mt-5 border-t border-orange-100 pt-5">
              <p className="text-xs font-medium text-[#0A7C6E]">상황별 추천 모음</p>
              <h2 className="mt-1 text-sm font-semibold leading-6 text-stone-950">
                {activePackage.title}
              </h2>
              <div className="mt-3 grid gap-2">
                {activePackageResources.map((packageResource, index) => {
                  const isCurrent = packageResource.id === resource.id;

                  return (
                    <Link
                      key={packageResource.id}
                      href={`/resources/${packageResource.id}?from=packages&package=${activePackage.id}`}
                      aria-current={isCurrent ? "page" : undefined}
                      className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-sm transition ${
                        isCurrent
                          ? "border-[#FF6B35]/35 bg-[#FFF4EE] text-[#B84219]"
                          : "border-orange-100 bg-white text-stone-700 hover:border-[#FF6B35]/35 hover:bg-[#FFF4EE]"
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-xs font-semibold ${
                          isCurrent ? "bg-[#FF6B35] text-white" : "bg-[#FAFAFA] text-stone-500"
                        }`}
                      >
                        {index + 1}
                      </span>
                      <span className="leading-5">{packageResource.title}</span>
                    </Link>
                  );
                })}
              </div>
              <Link
                href={`/packages?package=${activePackage.id}`}
                className="mt-3 inline-flex text-sm font-semibold text-[#0A7C6E] hover:text-[#075F54]"
              >
                이 추천 모음으로 돌아가기
              </Link>
            </div>
          ) : null}

        </aside>
      </section>
    </main>
  );
}

function getActivePackage(packageId: string | undefined, resourceId: string) {
  if (!packageId) {
    return null;
  }

  const activePackage = packages.find((resourcePackage) => resourcePackage.id === packageId);

  if (!activePackage || !activePackage.resourceIds.includes(resourceId)) {
    return null;
  }

  return activePackage;
}

function getPackageResources(resourcePackage: ResourcePackage) {
  return resourcePackage.resourceIds
    .map((resourceId) => visibleResources.find((item) => item.id === resourceId))
    .filter((item): item is Resource => Boolean(item));
}

function getAvailableDownloadUrl(resource: Resource) {
  if (!resource.downloadUrl) {
    return null;
  }

  const downloadPath = path.join(
    process.cwd(),
    "public",
    ...resource.downloadUrl.replace(/^\//, "").split("/"),
  );

  return fs.existsSync(downloadPath) ? resource.downloadUrl : null;
}

function renderStrongText(text: string) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={`${part}-${index}`} className="font-semibold text-stone-950">
          {part.slice(2, -2)}
        </strong>
      );
    }

    return part;
  });
}

function getGuideImageGroups(resource: Resource): GuideImageGroup[] {
  if (resource.imageGuideGroups && resource.imageGuideGroups.length > 0) {
    return resource.imageGuideGroups
      .map((group) => {
        const groupDir = path.join(
          process.cwd(),
          "public",
          "images",
          "guides",
          group.directory,
        );

        return {
          id: group.id,
          label: group.label,
          prerequisite: group.prerequisite,
          supplementalVideos: group.supplementalVideos,
          images: getGuideImages(resource, group.id, groupDir, group.directory),
        };
      })
      .filter((group) => group.images.length > 0);
  }

  const dir = path.join(process.cwd(), "public", "images", "guides", resource.id);

  if (!fs.existsSync(dir)) {
    return [];
  }

  const groupIds = ["default", "pc", "mobile"];
  const hasMobileGroup = getGuideImages(
    resource,
    "mobile",
    path.join(dir, "mobile"),
  ).length > 0;

  return groupIds
    .map((groupId) => {
      const groupDir = groupId === "default" ? dir : path.join(dir, groupId);
      const directory = groupId === "default" ? resource.id : `${resource.id}/${groupId}`;
      const images = getGuideImages(resource, groupId, groupDir, directory);
      const label =
        groupId === "default" && hasMobileGroup
          ? "이미지 가이드(PC)"
          : guideGroupLabels[groupId] ?? groupId;

      return {
        id: groupId,
        label,
        images,
      };
    })
    .filter((group) => group.images.length > 0);
}

function getGuideImages(
  resource: Resource,
  groupId: string,
  dir: string,
  directory = resource.id,
): GuideImage[] {
  if (!fs.existsSync(dir)) {
    return [];
  }

  const files = fs
    .readdirSync(dir)
    .filter((file) => file.endsWith(".webp"))
    .sort((a, b) => a.localeCompare(b, "en", { numeric: true }));

  return files
    .filter((file) => file === "cover.webp" || /^step-\d+\.webp$/.test(file))
    .map((file) => {
      const isCover = file === "cover.webp";
      const stepMatch = file.match(/^step-(\d+)\.webp$/);
      const stepNumber = stepMatch ? Number(stepMatch[1]) : null;
      const prefix = `/images/guides/${directory}`;
      const displayFile = file.replace(/\.webp$/, ".jpg");
      const displayPath = path.join(
        process.cwd(),
        "public",
        "images",
        "guide-display",
        directory,
        displayFile,
      );
      const originalSize = getWebpSize(path.join(dir, file));
      const displaySize = getDisplaySize(originalSize.width, originalSize.height);

      return {
        src: `${prefix}/${file}`,
        displaySrc: fs.existsSync(displayPath)
          ? `/images/guide-display/${directory}/${displayFile}`
          : undefined,
        alt: isCover
          ? `${resource.title} 대표 이미지`
          : `${resource.title} ${guideGroupLabels[groupId] ?? ""} 단계 ${stepNumber ?? ""}`,
        label: isCover ? "대표 이미지" : `단계 ${stepNumber}`,
        width: originalSize.width,
        height: originalSize.height,
        displayWidth: displaySize.width,
        displayHeight: displaySize.height,
      };
    });
}

function getWebpSize(filePath: string) {
  const buffer = fs.readFileSync(filePath);
  const riffHeader = buffer.toString("ascii", 0, 4);
  const webpHeader = buffer.toString("ascii", 8, 12);

  if (riffHeader !== "RIFF" || webpHeader !== "WEBP") {
    return { width: 1600, height: 1000 };
  }

  const chunkType = buffer.toString("ascii", 12, 16);

  if (chunkType === "VP8X") {
    return {
      width: 1 + buffer.readUIntLE(24, 3),
      height: 1 + buffer.readUIntLE(27, 3),
    };
  }

  if (chunkType === "VP8 ") {
    return {
      width: buffer.readUInt16LE(26) & 0x3fff,
      height: buffer.readUInt16LE(28) & 0x3fff,
    };
  }

  if (chunkType === "VP8L") {
    const bits = buffer.readUInt32LE(21);
    return {
      width: (bits & 0x3fff) + 1,
      height: ((bits >> 14) & 0x3fff) + 1,
    };
  }

  return { width: 1600, height: 1000 };
}

function getDisplaySize(width: number, height: number) {
  const ratio = Math.min(960 / width, 1400 / height, 1);

  return {
    width: Math.round(width * ratio),
    height: Math.round(height * ratio),
  };
}
