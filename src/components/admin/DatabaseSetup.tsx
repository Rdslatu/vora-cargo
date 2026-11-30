import { Database } from "lucide-react";

function describe(error: string) {
  if (/does not exist/i.test(error))
    return "The MySQL server is reachable, but the database or one of its tables hasn't been created yet (run `npx prisma db push` after every schema change).";
  if (/Access denied|Authentication failed/i.test(error))
    return "MySQL rejected the username or password in DATABASE_URL.";
  if (/Can't reach database server|ECONNREFUSED/i.test(error))
    return "No MySQL server is listening at the host/port in DATABASE_URL.";
  if (/Query Engine|binary/i.test(error))
    return "Prisma Client isn't generated for this machine. Run `npx prisma generate`.";
  return "The app couldn't query the database.";
}

export function DatabaseSetup({ error }: { error: string }) {
  // Keep only the useful last line of Prisma's long error message.
  const lastLine = error.trim().split("\n").filter(Boolean).pop() ?? error;

  return (
    <div className="a-card plain" style={{ maxWidth: 720, margin: "40px auto" }}>
      <div className="card-head">
        <h2 style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Database size={16} /> Database setup needed
        </h2>
        <span className="a-badge CLOSED">Not connected</span>
      </div>
      <div className="card-body" style={{ display: "grid", gap: 14 }}>
        <p>{describe(error)}</p>
        <pre
          style={{
            margin: 0,
            padding: 12,
            background: "#f7f7f7",
            borderRadius: 8,
            fontSize: 12,
            whiteSpace: "pre-wrap",
            color: "#8e1f0b",
          }}
        >
          {lastLine}
        </pre>
        <div>
          <h3 style={{ marginBottom: 6 }}>Fix</h3>
          <ol style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 6 }}>
            <li>
              Check <code>DATABASE_URL</code> in <code>.env</code> — format{" "}
              <code>mysql://USER:PASSWORD@HOST:3306/vora_cargo</code>.
            </li>
            <li>
              In the project folder run <code>npx prisma db push</code> — this creates the database and the{" "}
              <code>quote_requests</code> table.
            </li>
            <li>
              Optionally run <code>npm run db:seed</code> for sample data, then reload this page.
            </li>
          </ol>
        </div>
        <a className="a-btn primary" href="/admin" style={{ justifySelf: "start" }}>
          Reload
        </a>
      </div>
    </div>
  );
}
