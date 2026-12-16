import { useMutation } from "convex/react";
import { useState } from "react";

import { api } from "../../../convex/_generated/api";
import { parseRoster, rosterProblems } from "../../../shared/roster";
import type { RosterProblem } from "../../../shared/roster";
import { Notice, Section } from "../../components/layout";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import {
  Field,
  FieldDescription,
  FieldLabel,
  Form,
} from "../../components/ui/field";
import { Textarea } from "../../components/ui/input";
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

  function submit() {
    void run(async () => {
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
    });
  }

  return (
    <Section title="匯入名單">
      <Form
        className="flex flex-col items-start gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <Field>
          <FieldLabel>
            每行一個人：「真實姓名」或「真實姓名, 顯示名稱」
          </FieldLabel>
          <Textarea
            onValueChange={setText}
            placeholder={"王大明\n李小美, 小美"}
            rows={5}
            value={text}
          />
          <FieldDescription>主辦人也要玩的話，記得加上自己</FieldDescription>
        </Field>
        {rows.length > 0 ? (
          <ul aria-label="預覽" className="flex flex-wrap gap-x-3 gap-y-1">
            {rows.map((row, index) => {
              const problem = problems.get(index);
              return (
                // The same name may stand on two lines.
                // oxlint-disable-next-line react/no-array-index-key, react-doctor/no-array-index-as-key
                <li key={index}>
                  <Badge
                    className="shrink wrap-anywhere whitespace-normal"
                    variant={problem ? "destructive" : "default"}
                  >
                    {row.name || "（空白）"}
                    {row.displayName === undefined
                      ? ""
                      : `（顯示為「${row.displayName}」）`}
                    {problem ? `：${PROBLEMS[problem]}` : ""}
                  </Badge>
                </li>
              );
            })}
          </ul>
        ) : null}
        {hasDuplicate ? (
          <Notice status="warning" title="有同名的人">
            請改成王大明A、王大明B，或你們習慣的叫法，並告訴本人用哪個名字登入。
          </Notice>
        ) : null}
        <Button
          disabled={rows.length === 0 || problems.size > 0}
          isPending={isBusy}
          type="submit"
        >
          匯入 {rows.length} 人
        </Button>
      </Form>
    </Section>
  );
}
