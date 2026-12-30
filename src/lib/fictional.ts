import { seeded } from "./fortune/daily";
import { REGIONS, computeChart, type BirthInput } from "./saju/calc";
import type { Profile } from "./store";

const NICK = ["가상 새벽", "가상 구름", "가상 바다", "가상 노을", "가상 이끼", "가상 조약돌", "가상 안개", "가상 솔방울"];

/** 테스트·화면 검수용 무작위 가상 인물. 같은 번호면 늘 같은 사람이 나온다 (실존 인물 정보 아님) */
export function fictionalPerson(seed: number, fix: Partial<BirthInput> = {}): Profile & { gender: "female" | "male" } {
  const rng = seeded(`fictional|${seed}`);
  const int = (a: number, b: number) => a + Math.floor(rng() * (b - a + 1));
  const known = rng() < 0.8;
  const lunar = rng() < 0.2;
  const birth: BirthInput = {
    calendar: lunar ? "lunar" : "solar",
    leapMonth: false,
    year: int(1930, 2020),
    month: int(1, 12),
    day: int(1, lunar ? 29 : 28),
    hour: known ? int(0, 23) : null,
    minute: known ? int(0, 59) : null,
    timeMode: known ? "exact" : "unknown",
    regionId: REGIONS[int(0, REGIONS.length - 2)].id, // 마지막 '목록에 없는 해외'는 시차가 따로 필요해 제외
    ...fix,
  };
  if (!computeChart(birth)) throw new Error(`가상 인물 ${seed}의 날짜가 올바르지 않습니다`);
  return { name: NICK[int(0, NICK.length - 1)], gender: rng() < 0.5 ? "female" : "male", birth, createdAt: seed };
}
