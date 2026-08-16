import './globals.css';

export const metadata = {
  title: 'ATOM Tracker — Invoices & Expenses',
  description: 'A simple free tracker for freelance invoices and expenses',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
