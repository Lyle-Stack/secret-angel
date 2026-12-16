import { Button, Label, TextArea, TextField } from "@heroui/react";
import { useMutation } from "convex/react";
import { useState } from "react";

import { api } from "../../../convex/_generated/api";
import { parseRoster, rosterProblems } from "../../../shared/roster";
import type { RosterProblem } from "../../../shared/roster";
import { Notice, Section } from "../../components/layout";
import { useRun } from "../../lib/use-run";
import { useAdminPage } from "./shell";

const PROBLEMS: Record<RosterProblem, string> = {
  comma: "一行只能有一個人",
  duplicate: "名字重複",
  invalid: "名字是空的，或超過 20 個字",
  "over-limit": "超過 30 人",
  reserved: "這是後台的登入名稱，不能使用",
};

export function ImportSection({ onImported }: { onImported: () => void }) {
  const { data, key } = useAdminPage();
  const importRows = useMutation(api.admin.players.importRows);
  const { isBusy, run } = useRun();
  const [text, setText] = useState("");
  /** What only the server knows, about the text it was asked with. */
  const [refused, setRefused] = useState<{
    problems: ReadonlyMap<number, RosterProblem>;
    text: string;
  } | null>(null);

  const rows = parseRoster(text);
  const present = data.players.map(({ displayName, name }) =>
    displayName === null ? { name } : { displayName, name }
  );
  const problems = new Map([
    ...(refused?.text === text ? refused.problems : []),
    ...rosterProblems(rows, present),
  ]);
  const hasDuplicate = [...problems.values()].includes("duplicate");

  return (
    <Section title="匯入名單">
      <TextField fullWidth onChange={setText} value={text} variant="secondary">
        <Label>每行一個人：「真實姓名」或「真實姓名, 顯示名稱」</Label>
        <TextArea placeholder={"王大明\n李小美, 小美"} rows={6} />
      </TextField>
      <p className="text-sm text-muted">主辦人也要玩的話，記得加上自己。</p>
      {rows.length > 0 ? (
        <ol className="flex flex-wrap gap-2 text-sm">
          {rows.map((row, index) => {
            const problem = problems.get(index);
            return (
              <li
                className={`rounded-lg px-2 py-1 ${problem ? "bg-danger/10 text-danger" : "bg-default"}`}
                // The same name may stand on two lines.
                // oxlint-disable-next-line react/no-array-index-key
                key={index}
              >
                {row.name || "（空白）"}
                {row.displayName === undefined
                  ? ""
                  : `（顯示為「${row.displayName}」）`}
                {problem ? `：${PROBLEMS[problem]}` : ""}
              </li>
            );
          })}
        </ol>
      ) : null}
      {hasDuplicate ? (
        <Notice status="warning" title="有同名的人">
          請改成王大明A、王大明B，或你們習慣的叫法，並告訴本人用哪個名字登入。
        </Notice>
      ) : null}
      <Button
        isDisabled={rows.length === 0 || problems.size > 0}
        isPending={isBusy}
        onPress={() =>
          run(async () => {
            const result = await importRows({ ...key, rows });
            if (result.problems.length > 0) {
              setRefused({
                problems: new Map(
                  result.problems.map(({ index, problem }) => [index, problem])
                ),
                text,
              });
              return;
            }
            setText("");
            onImported();
          })
        }
      >
        匯入 {rows.length} 人
      </Button>
    </Section>
  );
}
