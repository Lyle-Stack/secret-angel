import { Card } from "@heroui/react";

/** The front door. Everyone arrives by a link, so there is nothing to do here. */
export function App() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md items-center p-4">
      <Card className="w-full">
        <Card.Header>
          <Card.Title>神秘小天使</Card.Title>
          <Card.Description>請使用主辦人給你的連結</Card.Description>
        </Card.Header>
      </Card>
    </main>
  );
}
