export const metadata = {
  title: 'Video Generator',
  description: 'Create simple animated videos in your browser'
};

import './globals.css';

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
