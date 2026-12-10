import { GoogleTagManager } from '@next/third-parties/google';
import { personalData } from "@/utils/data/personal-data";
import { Inter } from 'next/font/google';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import Footer from './components/footer';
import Navbar from './components/navbar';
import { PortfolioProvider } from '@/providers/PortfolioProvider';
import './css/card.scss';
import './css/globals.scss';
const inter = Inter({ subsets: ['latin'] });
import {Suspense} from "react"

export const metadata = {
  title: `${personalData.name}: Portfolio - Systems Engineer`,
  description: `Welcome to ${personalData.name}'s portfolio. I am a Systems Engineer @TCS specializing in backend development, AI & RAG solutions, and building scalable web applications.`,
  keywords:"chintamani pala, systems engineer, tcs, backend developer, software engineer, full stack developer, web developer, giet university, react, fastapi"
};

export default function RootLayout({ children }) {
  return (
    
    <html lang="en">
      <body className={inter.className}>
        <ToastContainer />
        <main className="min-h-screen relative mx-auto px-6 sm:px-12 lg:max-w-[70rem] xl:max-w-[76rem] 2xl:max-w-[92rem] text-white">
          <Navbar name={personalData.name} />
          <PortfolioProvider>{children}</PortfolioProvider>
        </main>
        <Footer name={personalData.name} />
      </body>
      <GoogleTagManager gtmId={process.env.NEXT_PUBLIC_GTM} />
    </html>
  )
};
