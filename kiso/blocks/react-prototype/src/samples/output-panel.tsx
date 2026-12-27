import {
  ErrorDetail,
  OutputMessages,
  OutputPanel,
  ResultGrid,
} from "@momoi-labs/kiso-react";

export function QueryOutput() {
  return (
    <OutputPanel
      title="Output"
      meta="4 ms"
      defaultValue="messages"
      tabs={[
        {
          value: "messages",
          label: "Messages",
          content: (
            <>
              <OutputMessages
                messages={[{ kind: "ok", text: "2 rows returned." }]}
              />
              <ErrorDetail
                code="42P01"
                message={'relation "orders_archive" does not exist'}
                hint="Check the schema name."
                line={4}
              />
            </>
          ),
        },
        {
          value: "result",
          label: "Result",
          count: 2,
          content: (
            <ResultGrid
              label="Orders by status"
              columns={[
                { name: "status", type: "text" },
                { name: "orders", type: "int8", align: "end" },
              ]}
              rows={[
                ["paid", 128],
                ["refunded", 6],
              ]}
              durationLabel="4 ms"
            />
          ),
        },
      ]}
    />
  );
}
