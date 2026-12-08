"use client";

import { useState } from "react";
import { selectClass, FormError, Notice } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";
import type { PolicyLinks } from "@/lib/courses/content";
import { policyForTopic, topicKey } from "@/lib/courses/topics";
import { setPolicyTopic } from "../topic-actions";

const COLUMNS: ListColumn[] = [
  { key: "topic", label: "The courses talk about" },
  { key: "policy", label: "Policy of this service" },
];

/** One row for each topic of the NQSphere courses: the policy this service sees there. */
export function PolicyTopicsPanel({
  serviceId,
  topics,
  chosen,
  policies,
}: {
  serviceId: string;
  topics: string[];
  chosen: Record<string, string>;
  policies: PolicyLinks;
}) {
  const { pending, error, run } = useAction();
  const [notice, setNotice] = useState<string | null>(null);

  const rows: ListRow[] = topics.map((topic) => {
    const picked = policies[chosen[topicKey(topic)]] ? chosen[topicKey(topic)] : "";
    const found = policyForTopic(topic, {}, policies);
    const seen = policies[picked || found] ?? "";
    return {
      id: topicKey(topic),
      cells: {
        topic: { value: topic },
        policy: {
          value: seen || "None",
          show: (
            <select
              aria-label={`Policy for ${topic}`}
              className={selectClass}
              disabled={pending}
              value={picked}
              onChange={(e) => run(() => setPolicyTopic(serviceId, topic, e.target.value), setNotice)}
            >
              <option value="">{found ? `By its title: ${policies[found]}` : "None found: choose one"}</option>
              {Object.entries(policies).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          ),
        },
      },
    };
  });

  return (
    <div>
      <Notice message={notice} onClose={() => setNotice(null)} />
      <FormError message={error} />
      <DataList id="policy-topics" columns={COLUMNS} rows={rows} noun={["topic", "topics"]} empty="" search={false} />
    </div>
  );
}
