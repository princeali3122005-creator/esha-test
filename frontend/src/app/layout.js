import { AuthProvider } from './context/AuthContext';
import Header from './components/Header';
import './globals.css';

export const metadata = {
  title: "AuraVideo AI - Next-Gen Prompt & Image to Video Generator",
  description: "Create premium production-ready videos from simple prompts and images in seconds using state-of-the-art AI video models.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </head>
      <body>
        <AuthProvider>
          <Header />
          <main style={{ minHeight: '100vh' }}>
            {children}
          </main>
        </AuthProvider>
      </body>
    </html>
  );
}
