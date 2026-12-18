import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const CONTROLS = [
  ["이동", "방향키 / WASD"],
  ["대공 사격", "Z / J"],
  ["지상 폭격", "X / K"],
  ["동시 발사", "Space"],
  ["일시정지", "P / Esc"],
  ["음소거", "M"],
];

const TARGETS = [
  {
    group: "공중 — 사격",
    items: [
      ["오렌지", "30"],
      ["딸기", "50"],
      ["사과", "70"],
      ["바나나", "300"],
      ["코코넛", "파괴 불가"],
    ],
  },
  {
    group: "지상 — 폭격",
    items: [
      ["피라미드", "100"],
      ["전차", "200"],
      ["돔 포대", "300"],
      ["요새", "1,000"],
      ["숨겨진 탑", "2,000"],
    ],
  },
  {
    group: "수박 보스 — 폭격",
    items: [
      ["포대", "1,000"],
      ["중앙 코어", "4,000 × AREA"],
    ],
  },
];

const ITEMS = [
  ["P", "총알 2 → 4 → 8 → 16발", "bg-[#e8403a]"],
  ["B", "폭격 범위·속도 증가", "bg-[#f08a1d]"],
  ["S", "이동 속도 증가", "bg-[#2f8fe8]"],
  ["D", "보호막 (1회 방어)", "bg-[#22a86b]"],
];

export function ControlsCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>조작법</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <dl className="space-y-2">
          {CONTROLS.map(([action, keys]) => (
            <div key={action} className="flex items-center justify-between">
              <dt className="text-muted-foreground">{action}</dt>
              <dd>
                <Badge variant="outline">{keys}</Badge>
              </dd>
            </div>
          ))}
        </dl>
        <p className="text-xs leading-relaxed text-muted-foreground">
          기체 앞의 조준기를 지상 표적에 맞추고 폭격하세요. 아무것도 없는
          땅에서 조준기가 붉게 깜빡이면 숨겨진 탑이 있다는 신호입니다.
        </p>
        <div>
          <h3 className="mb-2 text-xs font-medium text-amber-300">아이템</h3>
          <ul className="space-y-1.5">
            {ITEMS.map(([letter, effect, color]) => (
              <li key={letter} className="flex items-center gap-2">
                <span
                  className={`grid size-5 place-items-center rounded font-mono text-xs font-bold text-white ${color}`}
                >
                  {letter}
                </span>
                {effect}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            과일 7대를 격추하거나 요새·숨겨진 탑을 파괴하면 나옵니다. 격추되면
            강화가 한 단계씩 내려갑니다.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

export function TargetsCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>표적과 점수</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {TARGETS.map(({ group, items }) => (
          <div key={group}>
            <h3 className="mb-1 text-xs font-medium text-amber-300">{group}</h3>
            <dl>
              {items.map(([name, score]) => (
                <div key={name} className="flex justify-between py-0.5">
                  <dt>{name}</dt>
                  <dd className="font-mono text-muted-foreground">{score}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
        <p className="text-xs text-muted-foreground">
          20,000점, 그리고 50,000점마다 기체 1대 추가
        </p>
      </CardContent>
    </Card>
  );
}
