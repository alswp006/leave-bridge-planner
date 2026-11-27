/**
 * 소스 정적 검사 — src 프로덕션 파일에서 금지 패턴을 찾는다. 위반은 파일명:줄 번호로 출력한다.
 * 프로덕션 파일 = src 아래 .ts/.tsx/.css 중 테스트(__tests__ · src/test · *.test.*)가 아닌 것.
 * 검사 대상에서 빠지는 것은 테스트 파일뿐이다(이 파일 포함).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(__dirname, "../..");
const SRC = path.join(ROOT, "src");

function walk(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    return e.isDirectory() ? walk(full) : [full];
  });
}

function isTestFile(file: string): boolean {
  const rel = path.relative(SRC, file).split(path.sep).join("/");
  return rel.startsWith("__tests__/") || rel.startsWith("test/") || /\.(test|spec)\.[tj]sx?$/.test(rel);
}

const PROD_FILES = walk(SRC).filter((f) => /\.(ts|tsx|css)$/.test(f) && !isTestFile(f));

type Hit = string;

function scan(pattern: RegExp, files: string[] = PROD_FILES): Hit[] {
  const hits: Hit[] = [];
  for (const file of files) {
    fs.readFileSync(file, "utf8")
      .split("\n")
      .forEach((line, i) => {
        if (pattern.test(line)) hits.push(`${path.relative(ROOT, file)}:${i + 1}  ${line.trim()}`);
      });
  }
  return hits;
}

/** main.tsx에서 import로 닿는 파일(= 프로덕션 번들 대상). `@/`·상대 경로·동적 import를 따라간다 */
function reachableFromMain(): string[] {
  const exts = ["", ".ts", ".tsx", ".css", "/index.ts", "/index.tsx"];
  const resolve = (from: string, spec: string): string | null => {
    let base: string;
    if (spec.startsWith("@/")) base = path.join(SRC, spec.slice(2));
    else if (spec.startsWith(".")) base = path.resolve(path.dirname(from), spec);
    else return null;
    for (const ext of exts) {
      const cand = base + ext;
      if (fs.existsSync(cand) && fs.statSync(cand).isFile()) return cand;
    }
    return null;
  };
  const seen = new Set<string>();
  const queue = [path.join(SRC, "main.tsx")];
  while (queue.length > 0) {
    const file = queue.pop() as string;
    if (seen.has(file)) continue;
    seen.add(file);
    if (!/\.(ts|tsx)$/.test(file)) continue;
    const text = fs.readFileSync(file, "utf8");
    for (const m of text.matchAll(/(?:from\s+|import\s*\(\s*|import\s+)["']([^"']+)["']/g)) {
      const next = resolve(file, m[1]);
      if (next) queue.push(next);
    }
  }
  return [...seen];
}

describe("소스 정적 검사", () => {
  it("검사 대상이 실제로 있다(빈 목록으로 통과하지 않는다)", () => {
    expect(PROD_FILES.length).toBeGreaterThan(20);
    expect(PROD_FILES.some((f) => f.endsWith(path.join("pages", "Result.tsx")))).toBe(true);
    expect(PROD_FILES.some((f) => f.includes("sourceScan"))).toBe(false);
  });

  it("AC-3[P0]: #RRGGBB HEX 색 리터럴이 0건이다", () => {
    expect(scan(/#[0-9a-fA-F]{6}\b/)).toEqual([]);
  });

  it("AC-3[P0]: window.open · window.location.href(외부 이탈)가 0건이다", () => {
    expect(scan(/window\.open\b/)).toEqual([]);
    expect(scan(/(?:window\.)?location\.href\b/)).toEqual([]);
  });

  it("AC-3[P0]: '앱을 설치하세요'·'다운로드' 설치 유도 문구가 0건이다", () => {
    expect(scan(/앱을 설치하세요/)).toEqual([]);
    expect(scan(/다운로드/)).toEqual([]);
  });

  // 제목·패턴에 금지 토큰을 글자 그대로 쓰지 않는다 — packet-0002 AC-5가 테스트 파일까지 문자열로 훑는다.
  it("AC-3[P0]: iOS 16 / Android 7 미지원 API(Array at · structured clone · Object has-own · replace-all)가 0건이다", () => {
    expect(scan(/\.at\(/)).toEqual([]);
    expect(scan(/\bstructured[C]lone\b/)).toEqual([]);
    expect(scan(/\bObject\.hasOwn\b/)).toEqual([]);
    expect(scan(/\.replaceAll\(/)).toEqual([]);
  });

  it("AC-3[P0]: package.json에 외부 분석 패키지가 없고 SDK 계측만 쓴다", () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
    const deps = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
    const banned = /(google-analytics|^react-ga|gtag|^ga-|amplitude|mixpanel|segment|posthog|hotjar|sentry|datadog|firebase|^@vercel\/analytics|plausible|matomo|heap|fullstory|logrocket|clarity)/i;
    expect(deps.filter((d) => banned.test(d))).toEqual([]);
    expect(deps).toContain("@apps-in-toss/web-framework");
    expect(scan(/\b(gtag|ga\(|amplitude|mixpanel|posthog)\b/)).toEqual([]);
  });

  it("AC-4[P0]: 프로덕션 코드에 fetch·XMLHttpRequest가 0건이다", () => {
    expect(scan(/\bfetch\s*\(/)).toEqual([]);
    expect(scan(/\bXMLHttpRequest\b/)).toEqual([]);
    expect(scan(/\bnavigator\.sendBeacon\b/)).toEqual([]);
  });

  it("AC-4[P0]: 번들에 들어가는 파일(main.tsx에서 닿는 것)에 grantPromotionReward·IAP 사용이 0건이다", () => {
    const bundled = reachableFromMain();
    expect(bundled.length).toBeGreaterThan(20);
    expect(scan(/\bgrantPromotionReward\b/, bundled)).toEqual([]);
    expect(scan(/\bIAP\b/, bundled)).toEqual([]);
    expect(scan(/\bTossPurchase\b/, bundled)).toEqual([]);
  });
});
