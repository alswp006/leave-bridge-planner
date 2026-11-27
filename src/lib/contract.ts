/**
 * 패킷 간 인터페이스 계약 — 자동 생성. **수정하지 마라.**
 *
 * 기반 패킷은 여기 선언된 모양 그대로 구현하고, 화면 패킷은 여기 적힌 이름·인자·반환
 * 타입을 그대로 가정해도 된다. 추측이 어긋나 병합에서 무너지는 것을 막기 위한 파일이다.
 */

/** YYYY-MM-DD 문자열. 패킷 설명에 타입 이름만 있고 형태가 명시되지 않아 가장 단순한 형태로 둠. 0001 구현 시 브랜드 타입 등으로 바꾸면 이 계약도 함께 갱신. (구현: 패킷 0001) */
export type ISODate = string;

/** 0004·0015 예시(leaveDays, dailyWage, deadline 키와 dailyWage null 허용)에서 추론. 필드 추가 여부는 전체 패킷 본문 확인 후 확정. (구현: 패킷 0001) */
export type PlannerInput = { leaveDays: number; dailyWage: number | null; deadline: ISODate };
