import type { Child } from 'hono/jsx';

export interface LayoutProps {
  title: string;
  description?: string;
  children: Child;
}

export function Layout({ title, description, children }: LayoutProps) {
  return (
    <html lang="it">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>{title}</title>
        {description ? <meta name="description" content={description} /> : null}
      </head>
      <body>
        <header>
          <nav aria-label="Principale">
            <a href="/">davidemilan.com</a>
          </nav>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
