import { useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Button, useToast } from "@toss/tds-mobile";
import { generateHapticFeedback } from "@apps-in-toss/web-framework";
import { logClick } from "@/lib/analytics";
import { safeShare } from "@/lib/native";

const SHARE_MESSAGE = "연차 며칠로 최대 며칠을 쉴 수 있는지 계산해 봤어요";
const SHARE_FAIL_TOAST = "공유를 열지 못했어요. 잠시 후 다시 시도해주세요";

function fireSuccessHaptic() {
  try {
    Promise.resolve(generateHapticFeedback({ type: "success" })).catch(() => {});
  } catch {
    /* WebView 밖에서는 무시 */
  }
}

/** 결과 화면 하단 액션 — 다시 입력 · 공유하기. 공유 실패해도 버튼은 다시 누를 수 있다. */
export function ResultActions() {
  const navigate = useNavigate();
  const { openToast } = useToast();
  const sharing = useRef(false);

  const handleShare = async () => {
    fireSuccessHaptic();
    if (sharing.current) return; // 열리는 중 연타는 무시(버튼은 비활성화하지 않는다)
    sharing.current = true;
    try {
      logClick("share_tap");
      const ok = await safeShare({ message: SHARE_MESSAGE, path: "/" });
      if (!ok) openToast(SHARE_FAIL_TOAST);
    } finally {
      sharing.current = false;
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "row", gap: 8 }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <Button variant="weak" size="large" display="block" onClick={() => navigate("/")}>
          다시 입력
        </Button>
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <Button variant="fill" size="large" display="block" onClick={handleShare}>
          공유하기
        </Button>
      </div>
    </div>
  );
}
